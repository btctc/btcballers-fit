import { expect, test } from "@playwright/test";
import { asInstalledApp, fresh } from "./helpers";

// Two athletes on one device. Each has their own progress and neither can see the other's.
const now = Date.now();
const record = { box: 1, total: 3, correct: 2, lastAt: now, dueAt: now + 86_400_000 };
const firstAthlete = {
  "btc-mastery-v1": { v: 1, migrated: true, concepts: { drop: record, ice: record } },
  "btc-playbook-quiz-v1": { stars: { rookie: 3 }, xp: 140, bestStreak: 5, terms: {} },
  "btc-shots-v1": { v: 2, goal: 250, checkins: {}, entries: [{ id: "seed1", day: "2026-01-05", cat: "mid", n: 60, at: 1 }] },
};
const chip = (page: import("@playwright/test").Page) => page.locator("header").getByRole("link", { name: /^My Player:/ });
const keys = (page: import("@playwright/test").Page) => page.evaluate(() => Object.keys(window.localStorage).sort());

test.describe("My Player", () => {
  test("a new device has one player, and the top bar says who is training", async ({ page }) => {
    await fresh(page, "/playbook");
    await expect(chip(page)).toContainText("Player 1");
    await chip(page).click();
    await expect(page).toHaveURL(/\/player$/);
    await expect(page.getByRole("heading", { level: 1, name: "Who is training?" })).toBeVisible();
    await expect(page.getByText("Use a nickname, not your full name.")).toBeVisible();
  });

  test("a nickname and number can be set, and stick", async ({ page }) => {
    await fresh(page, "/player");
    await page.getByRole("button", { name: "Change nickname or number" }).click();
    await page.getByLabel("Nickname").fill("  Fuego <b>  ");
    await page.getByLabel("Jersey number").fill("10");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(chip(page)).toContainText("Fuego b");
    await expect(chip(page)).toContainText("10");
    await page.reload();
    await expect(chip(page)).toContainText("Fuego b");
  });

  test("a second athlete starts from zero and cannot see or change the first one's progress", async ({ page }) => {
    await fresh(page, "/player", firstAthlete);
    const before = await page.evaluate(() => ({ m: window.localStorage.getItem("btc-mastery-v1"), q: window.localStorage.getItem("btc-playbook-quiz-v1"), s: window.localStorage.getItem("btc-shots-v1") }));

    await page.getByRole("button", { name: "Add a player" }).click();
    await page.getByLabel("New player's nickname").fill("Mia");
    await page.getByLabel("New player's jersey number").fill("3");
    await page.getByRole("button", { name: "Add and start" }).click();
    await expect(page).toHaveURL(/\/playbook$/);
    await expect(chip(page)).toContainText("Mia");
    await expect(page.getByText("New here? Start with Quick.")).toBeVisible(); // nothing of the first athlete's

    // the new athlete logs makes
    await page.goto("/shots");
    await expect(page.getByText(/No makes tracked yet/)).toBeVisible();
    await page.getByRole("button", { name: "Add 25 Free throws" }).click();
    await expect(page.getByText("125 to go")).toBeVisible();
    await page.goto("/study/drop");
    await expect(page.getByText("You have not been asked this one yet.")).toBeVisible(); // the first athlete's answers are not here
    await page.goto("/progress");
    await expect(page.getByText("Nothing to show yet.")).toBeVisible();

    // the first athlete's records were not touched, byte for byte
    const after = await page.evaluate(() => ({ m: window.localStorage.getItem("btc-mastery-v1"), q: window.localStorage.getItem("btc-playbook-quiz-v1"), s: window.localStorage.getItem("btc-shots-v1") }));
    expect(after).toEqual(before);
    const mine = (await keys(page)).filter((k) => k.startsWith("btc-p-"));
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((k) => /^btc-p-[a-z0-9]{4,16}:btc-/.test(k))).toBe(true);

    // back to the first athlete: everything is as they left it
    await page.goto("/player");
    await page.getByRole("button", { name: "Switch to Player 1" }).click();
    await expect(page).toHaveURL(/\/playbook$/);
    await expect(chip(page)).toContainText("Player 1");
    await page.goto("/shots");
    await expect(page.getByText(/No makes tracked yet/)).toHaveCount(0);
    await page.goto("/study/drop");
    await expect(page.getByText(/2 of 3 right\./)).toBeVisible();
  });

  test("each athlete's backup file holds only their own progress", async ({ page }) => {
    await fresh(page, "/player", firstAthlete);
    await page.getByRole("button", { name: "Add a player" }).click();
    await page.getByLabel("New player's nickname").fill("Mia");
    await page.getByRole("button", { name: "Add and start" }).click();
    await page.goto("/shots");
    await page.getByRole("button", { name: "Add 10 Mid-range" }).click();
    await page.goto("/progress");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup file" }).click()]);
    const b = JSON.parse((await import("node:fs")).readFileSync((await download.path())!, "utf8"));
    expect(b.athlete.name).toBe("Mia");
    expect(b.athlete.id).not.toBe("main");
    expect(Object.keys(b.mastery.concepts)).toEqual([]);
    expect(b.shots.entries.map((e: { n: number }) => e.n)).toEqual([10]);
  });

  test("the player card can be designed, and the design sticks", async ({ page }) => {
    await fresh(page, "/player");
    const card = page.getByTestId("player-card");
    await expect(card).toContainText("Tryout"); // nothing cleared yet
    await expect(card).toHaveCSS("background-color", "rgb(255, 255, 255)"); // a white card
    await page.getByRole("button", { name: "Design my player" }).click();
    // the card stays on screen while the choices below it are scrolled to
    await page.getByLabel("Jersey color").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 400));
    const box = await card.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(40);
    expect(box!.y + box!.height).toBeLessThan(page.viewportSize()!.height * 0.5);
    await page.getByRole("button", { name: "Afro" }).click();
    await page.getByRole("button", { name: "Tone 5" }).click();
    await page.getByRole("button", { name: "Headband" }).click();
    await page.getByLabel("Jersey color").fill("#1d4ed8"); // any color at all
    // brown curly hair and black curly hair are each two taps (Coach T)
    await page.getByRole("button", { name: "Curls" }).click();
    await page.getByRole("button", { name: "Brown hair", exact: true }).click();
    expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-profiles-v1")!).profiles[0].look)).toMatchObject({ hair: "curls", hairColor: "#6B4226" });
    await page.getByRole("button", { name: "Black hair", exact: true }).click();
    expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-profiles-v1")!).profiles[0].look)).toMatchObject({ hair: "curls", hairColor: "#1B1410" });
    await page.getByRole("button", { name: "Afro" }).click();
    await page.reload();
    const look = await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-profiles-v1")!).profiles[0].look);
    expect(look).toMatchObject({ hair: "afro", skin: 4, band: true, c1: "#1D4ED8" });
    await expect(card.locator("svg path[fill='#1D4ED8']").first()).toBeVisible();
    // the top bar wears the same look: their avatar, and the number tab in their jersey color
    const tab = page.getByTestId("player-chip");
    await expect(tab.locator("svg")).toBeVisible();
    await expect(tab.locator("span.mono")).toHaveCSS("background-color", "rgb(29, 78, 216)");
  });

  test("badges and the card title come from the athlete's own record", async ({ page }) => {
    await fresh(page, "/player", {
      ...firstAthlete,
      "btc-playbook-quiz-v1": { stars: { rookie: 3, "sixth-man": 2 }, xp: 140, bestStreak: 5, terms: {} },
      "btc-shots-v1": { v: 2, goal: 250, checkins: {}, entries: [{ id: "s1", day: "2026-01-05", cat: "ft", n: 500, at: 1 }, { id: "s2", day: "2026-01-05", cat: "rim", n: 6000, at: 2 }] },
    });
    await expect(page.getByTestId("player-card")).toContainText("Sixth Man");
    // the earned ones ride along on My Player, and the whole collection is in My progress
    await expect(page.getByTestId("badge-strip")).toContainText(/of \d\d/);
    await page.getByRole("link", { name: "See every badge" }).click();
    await expect(page).toHaveURL(/\/progress#badges$/);
    const badge = (name: string) => page.locator("li", { has: page.getByText(name, { exact: true }) });
    await expect(badge("Charity Stripe")).toHaveAttribute("data-earned", "yes");
    await expect(badge("Made the Team")).toHaveAttribute("data-earned", "yes");
    await expect(badge("Earned the Line")).toHaveAttribute("data-earned", "no"); // 6,000 layups do not unlock threes
    await expect(badge("Earned the Line")).toContainText("500 / 5,000");
    await expect(page.getByTestId("next-badge")).toBeVisible();
    await expect(badge("Charity Stripe")).toContainText("New"); // just earned, so it says so once
    await page.reload();
    await expect(badge("Charity Stripe")).toHaveAttribute("data-earned", "yes");
    await expect(badge("Charity Stripe")).not.toContainText("New");
    await expect(badge("Knows the Language")).toHaveAttribute("data-earned", "no");
    // the day it was earned comes from the record. The 500 free throws were made on Jan 5.
    await expect(badge("Charity Stripe")).toContainText("Bronze · Earned Jan 5, 2026");
    // an earned badge points at the next one up its ladder, and how far it is
    await expect(badge("Charity Stripe").getByTestId("next-rung")).toHaveText("Next: 2,500 Free Throws. 2,000 to go.");
    // only the highest badge earned on a ladder points up. 6,500 makes: 5,000 Makes does, First Bucket does not.
    await expect(badge("5,000 Makes").getByTestId("next-rung")).toHaveText("Next: 10,000 Makes. 3,500 to go.");
    await expect(badge("First Bucket").getByTestId("next-rung")).toHaveCount(0);
    // IQ Game levels are saved with no day, so that badge says Earned and never makes one up
    await expect(badge("Made the Team")).toContainText("Bronze · Earned");
    await expect(badge("Made the Team")).not.toContainText(/Earned [A-Z][a-z]{2} \d/);
    // filters: by family, and by earned or not
    const filters = page.getByTestId("badge-filters");
    const showing = page.getByTestId("badges-showing");
    await expect(showing).toHaveText("Showing all 49 badges.");
    await filters.getByRole("button", { name: "Knowledge", exact: true }).click();
    await expect(showing).toHaveText("Showing 6 of 49 badges.");
    await expect(badge("Charity Stripe")).toHaveCount(0);
    await filters.getByRole("button", { name: "Earned", exact: true }).click();
    await expect(badge("Made the Team")).toBeVisible();
    await expect(badge("Knows the Language")).toHaveCount(0);
    await filters.getByRole("button", { name: "All", exact: true }).first().click();
    await filters.getByRole("button", { name: "Not yet", exact: true }).click();
    await expect(badge("Charity Stripe")).toHaveCount(0);
    await expect(badge("Earned the Line")).toBeVisible();
    await filters.getByRole("button", { name: "Reads", exact: true }).click();
    await filters.getByRole("button", { name: "Earned", exact: true }).click();
    await expect(showing).toHaveText("Nothing earned here yet. Keep working.");
    // the filters are not saved: the collection opens whole again
    await page.reload();
    await expect(page.getByTestId("badges-showing")).toHaveText("Showing all 49 badges.");
  });

  test("a team logo can be added from the device, is never sent anywhere, and can be removed", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") sent.push(`${r.method()} ${r.url()}`);
    });
    await fresh(page, "/player");
    await page.getByRole("button", { name: "Design my player" }).click();
    // a file that is not a picture, and an SVG, are turned away
    await page.getByLabel("Choose a logo picture").setInputFiles({ name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>') });
    await expect(page.getByText("Use a PNG or JPG picture.")).toBeVisible();
    await page.getByLabel("Choose a logo picture").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from("this is not a picture") });
    await expect(page.getByText("That file could not be read as a picture.")).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem("btc-logo-v1"))).toBeNull();
    // a real picture
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAYAAADED76LAAAAE0lEQVR4nGP4PlnqPz7MMDIUAAAVQajBEwkjiAAAAABJRU5ErkJggg==", "base64");
    await page.getByLabel("Choose a logo picture").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: png });
    await expect(page.getByText("Logo added. It stays on this device.")).toBeVisible();
    await expect(page.getByTestId("player-card").getByAltText("Team logo")).toBeVisible();
    // Coach T, 2026-11-30: the logo is big on the card and rides in the top bar next to the player
    const size = await page.getByTestId("player-card").getByAltText("Team logo").boundingBox();
    const card = await page.getByTestId("player-card").boundingBox();
    expect(size!.width).toBeGreaterThanOrEqual(40);
    // the whole logo is inside the card, with room around it
    expect(size!.x + size!.width).toBeLessThanOrEqual(card!.x + card!.width - 8);
    expect(size!.y).toBeGreaterThanOrEqual(card!.y + 8);
    expect(size!.y + size!.height).toBeLessThanOrEqual(card!.y + card!.height - 4);
    await expect(page.getByTestId("chip-logo")).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem("btc-logo-v1"))).toMatch(/^data:image\/png;base64,/);
    expect(sent, "a logo must never be sent anywhere").toEqual([]);
    await page.getByRole("button", { name: "Remove logo" }).click();
    await expect(page.getByTestId("player-card").getByAltText("Team logo")).toHaveCount(0);
  });

  test("sharing the app sends the install page and nothing about the athlete", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await fresh(page, "/player", firstAthlete);
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined })); // no share sheet in the test browser
    await page.reload();
    // it sits at the bottom of every training page, next to Install and the website link
    await page.goto("/shots");
    await expect(page.locator("footer").getByText("Your friend gets the install steps and starts their own player. Yours stays on your device.")).toBeVisible();
    await page.locator("footer").getByRole("button", { name: "Share the app" }).click();
    await expect(page.getByText("Link copied. Paste it in a text or message. Tell them to install it first.")).toBeVisible();
    // Coach T, 2026-12-01: the link opens the install steps, so a friend installs before making a player
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://btcballers.training/install");
  });

  test("Today is the athlete's own: their nickname in the heading, and the shot tracker box pulses in their jersey color until the makes are in", async ({ page }) => {
    await fresh(page, "/playbook");
    // no nickname yet: the plain heading, and a white pulse, never the starting orange
    await expect(page.getByRole("heading", { name: "Today's training.", exact: true })).toBeVisible();
    const box = page.getByTestId("makes-today");
    await expect(box).toHaveAttribute("data-pulsing", "yes");
    expect(await box.evaluate((el) => el.style.getPropertyValue("--pulse"))).toBe("#FFFFFF");
    // make a player with a green jersey
    await page.goto("/player?setup=1");
    await page.getByLabel("Nickname").fill("Fuego");
    await page.getByLabel("Jersey color").fill("#22c55e");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.goto("/playbook");
    await expect(page.getByRole("heading", { name: "Today's training for Fuego.", exact: true })).toBeVisible();
    await expect(box).toHaveAttribute("data-pulsing", "yes");
    expect((await box.evaluate((el) => el.style.getPropertyValue("--pulse"))).toUpperCase()).toBe("#22C55E");
    // the day's makes are in: it stops
    const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
    await page.evaluate((day) => {
      const key = Object.keys(window.localStorage).find((k) => k.includes("btc-shots-v1")) ?? "btc-shots-v1";
      window.localStorage.setItem(key, JSON.stringify({ v: 2, goal: 150, checkins: {}, entries: [{ id: "t1", day, cat: "ft", n: 150, at: 1 }] }));
    }, today);
    await page.reload();
    await expect(box).toHaveAttribute("data-pulsing", "no");
    await expect(box).toContainText("150 of 150 makes today");
  });

  test("My progress talks to the athlete by nickname, and keeps the plain headings until there is one", async ({ page }) => {
    const old = { "btc-playbook-quiz-v1": { stars: {}, xp: 50, bestStreak: 2, terms: { Drop: 2, Ice: 1 } } };
    await fresh(page, "/progress", old);
    await expect(page.getByRole("heading", { name: "My IQ progress.", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What to train today", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Badges", exact: true })).toBeVisible();
    await page.goto("/player?setup=1");
    await page.getByLabel("Nickname").fill("Fuego");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.goto("/progress");
    await expect(page.getByRole("heading", { name: "Fuego's IQ progress.", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Hey Fuego, here is what to train today.", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fuego's badges", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What you know", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("a read badge earned long ago is still there when the reads are gone from the history, and Start over clears it", async ({ page }) => {
    const one = { v: 2, id: "r1", game: "iq", play: "iq", read: "Drop", concepts: ["Drop"], conceptIds: ["drop"], correct: true, score: 1, kind: "assessment", timedOut: false, ms: null, mode: "study", at: 1767300000000 };
    await fresh(page, "/progress", { "btc-reads-v1": [one], "btc-read-tally-v1": { v: 1, film: 25, court: 40, marks: { "film:25": "2026-01-10" } } });
    const film = page.locator('[data-testid="trophy-case"] li', { hasText: "Film Study" });
    await expect(film).toHaveAttribute("data-earned", "yes");
    await expect(film).toContainText("Jan 10, 2026");
    const floor = page.locator('[data-testid="trophy-case"] li', { hasText: "Sees the Floor" });
    await expect(floor).toHaveAttribute("data-earned", "no");
    await expect(floor).toContainText("40");
    // the athlete's own choice to start over takes the counts with it
    await page.getByRole("button", { name: "Start over on this device" }).click();
    await page.getByRole("button", { name: "Yes, erase" }).click();
    await expect(film).toHaveAttribute("data-earned", "no");
    expect(await page.evaluate(() => Object.keys(window.localStorage).some((k) => k.includes("btc-read-tally-v1")))).toBe(false);
  });

  test("an earned badge carries the athlete's jersey number, and a locked one does not", async ({ page }) => {
    await fresh(page, "/progress");
    await page.goto("/player?setup=1");
    await page.getByLabel("Nickname").fill("Fuego");
    await page.getByLabel("Jersey number").fill("7");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.evaluate(() => {
      const key = Object.keys(window.localStorage).find((k) => k.includes("btc-shots-v1")) ?? "btc-shots-v1";
      window.localStorage.setItem(key, JSON.stringify({ v: 2, goal: 150, checkins: {}, entries: [{ id: "t1", day: "2026-11-02", cat: "ft", n: 20, at: 1 }] }));
    });
    await page.goto("/progress");
    const earned = page.locator('[data-testid="trophy-case"] li[data-earned="yes"]');
    await expect(earned).toHaveCount(1);
    await expect(earned.getByTestId("badge-number")).toHaveText("7");
    await expect(page.locator('[data-testid="trophy-case"] li[data-earned="no"]').getByTestId("badge-number")).toHaveCount(0);
  });

  test("in a browser, a brand new person is told to install first on whatever page they land", async ({ page }) => {
    await fresh(page, "/playbook", {}, { welcome: true });
    const panel = page.getByTestId("install-first");
    await expect(panel.getByRole("heading", { name: "Install the app first." })).toBeVisible();
    await expect(panel.getByText(/A player made here in the browser does not move into the app by itself\./)).toBeVisible();
    await expect(panel.getByRole("link", { name: "Show me how to install" })).toHaveAttribute("href", "/install");
    // it is the first thing on the screen, with its way past it in reach
    await expect(panel.getByRole("link", { name: "Show me how to install" })).toBeInViewport();
    await expect(panel.getByRole("button", { name: "Try it in this browser first" })).toBeInViewport();
    // it is a panel, not a wall: the page is still there underneath
    await expect(page.getByRole("link", { name: /Quick/ })).toBeVisible();
    // the same panel on every app page a shared link could open
    for (const path of ["/shots", "/chalkboard", "/lab", "/iq", "/study", "/progress", "/player"]) {
      await page.goto(path);
      await expect(page.getByTestId("install-first"), path).toBeVisible();
    }
    // the install page is the install steps themselves, so the panel is not repeated there
    await page.goto("/install");
    await expect(page.getByTestId("install-first")).toHaveCount(0);
    await expect(page.getByTestId("then-make-player")).toContainText("Then open the app and make your player there.");
  });

  test("in a browser, a brand new person cannot start a player by accident", async ({ page }) => {
    await fresh(page, "/player", {}, { welcome: true });
    await expect(page.getByTestId("install-first")).toBeVisible();
    // the nickname and design buttons are not offered yet
    await expect(page.getByTestId("player-waits")).toContainText("Make your player inside the app.");
    await expect(page.getByRole("button", { name: "Change nickname or number" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Design my player" })).toBeHidden();
    // a link that used to open the setup form does not open it either
    await page.goto("/player?setup=1");
    await expect(page.getByLabel("Nickname")).toHaveCount(0);
    // they can still choose the browser on purpose. One tap, and it stays chosen.
    await page.getByTestId("install-first").getByRole("button", { name: "Try it in this browser first" }).click();
    await expect(page.getByTestId("install-first")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Change nickname or number" })).toBeVisible();
    await expect(page.getByText(/Not in the app yet\?/)).toBeVisible(); // the quiet reminder stays
    await page.goto("/playbook");
    await expect(page.getByTestId("install-first")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Quick/ })).toBeVisible();
  });

  test("inside the installed app nobody is told to install, and a new athlete makes a player: one Save that stays in reach", async ({ page }) => {
    await asInstalledApp(page);
    await fresh(page, "/playbook", {}, { welcome: true });
    await expect(page.getByTestId("install-first")).toHaveCount(0);
    const welcome = page.getByTestId("welcome");
    await expect(welcome.getByRole("heading", { name: "Make your player." })).toBeVisible();
    await expect(welcome.getByRole("button", { name: "Just let me play" })).toBeInViewport(); // the way out is on the first screen
    await welcome.getByRole("link", { name: "Make my player" }).click();
    await expect(page).toHaveURL(/\/player\?setup=1$/);
    await expect(page.getByText(/Not in the app yet\?/)).toHaveCount(0);
    await page.getByLabel("Nickname").fill("Fuego");
    await page.getByLabel("Jersey number").fill("10");
    await page.getByRole("button", { name: "Curls" }).click();
    await page.getByLabel("Jersey color").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 300));
    const save = page.getByRole("button", { name: "Save", exact: true });
    await expect(save).toHaveCount(1);
    await expect(save).toBeInViewport(); // it rides along with the card
    await save.click();
    await expect(page.getByTestId("player-chip")).toContainText("Fuego");
    await expect(page.getByTestId("player-card")).toContainText("#10");
    await page.goto("/playbook");
    await expect(page.getByRole("link", { name: /Quick/ })).toBeVisible();
    await expect(page.getByTestId("welcome")).toHaveCount(0); // they have a player now
  });

  test("inside the installed app, Just let me play goes straight to training and stays out", async ({ page }) => {
    await asInstalledApp(page);
    await fresh(page, "/playbook", {}, { welcome: true });
    await expect(page.getByRole("link", { name: /Quick/ })).toHaveCount(0); // making a player comes first in the app
    await page.getByTestId("welcome").getByRole("button", { name: "Just let me play" }).click();
    await expect(page.getByRole("link", { name: /Quick/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("link", { name: /Quick/ })).toBeVisible();
    await expect(page.getByTestId("welcome")).toHaveCount(0);
  });

  test("an athlete who already trained gets a small reminder, not the welcome", async ({ page }) => {
    await fresh(page, "/playbook", firstAthlete, { welcome: true });
    await expect(page.getByTestId("welcome")).toHaveCount(0);
    await expect(page.getByTestId("install-first")).toHaveCount(0); // someone already training here is not sent away to install
    await expect(page.getByRole("link", { name: /Quick/ })).toBeVisible();
    await page.getByTestId("make-player").getByRole("button", { name: "Later" }).click();
    await expect(page.getByTestId("make-player")).toHaveCount(0);
  });

  test("a player made in the browser travels in the backup file, card and all", async ({ page }) => {
    await fresh(page, "/player");
    await page.getByRole("button", { name: "Change nickname or number" }).click();
    await page.getByLabel("Nickname").fill("Fuego");
    await page.getByLabel("Jersey number").fill("10");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByRole("button", { name: "Design my player" }).click();
    await page.getByRole("button", { name: "Afro" }).click();
    await page.goto("/progress"); // no training yet, and a backup can still be saved
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup file" }).click()]);
    const text = (await import("node:fs")).readFileSync((await download.path())!, "utf8");
    // the installed app: a clean start
    await fresh(page, "/progress");
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    await expect(page.getByTestId("player-chip")).toContainText("Fuego");
    const me = await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-profiles-v1")!).profiles[0]);
    expect(me).toMatchObject({ name: "Fuego", number: "10", look: { hair: "afro" } });
  });

  test("the badges explain themselves", async ({ page }) => {
    await fresh(page, "/progress");
    await page.getByText("What is a badge?").click();
    await expect(page.getByText(/It turns on by itself when you get there\./)).toBeVisible();
  });

  test("an athlete picks up to three earned badges for the player card", async ({ page }) => {
    await fresh(page, "/progress", { ...firstAthlete, "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries: [{ id: "s1", day: "2026-01-05", cat: "ft", n: 2600, at: 1 }, { id: "s2", day: "2026-01-06", cat: "ft", n: 100, at: 2 }, { id: "s3", day: "2026-01-07", cat: "ft", n: 100, at: 3 }] } });
    for (const name of ["First Bucket", "1,000 Makes", "Charity Stripe"]) await page.getByRole("button", { name: `Put ${name} on my card` }).click();
    await expect(page.getByTestId("featured-note")).toContainText("3 of 3 picked");
    await expect(page.getByRole("button", { name: "Put 2,500 Makes on my card" })).toBeDisabled(); // three is the limit
    await expect(page.getByRole("button", { name: /^Put 25,000 Makes/ })).toHaveCount(0); // not earned, so it cannot be picked
    await expect(page.getByTestId("card-badges").locator("li")).toHaveCount(3);
    await page.goto("/player");
    await expect(page.getByTestId("player-card").getByTestId("card-badges").locator("li")).toHaveCount(3);
    expect(await page.evaluate(() => window.localStorage.getItem("btc-featured-v1"))).toBe(JSON.stringify(["first-bucket", "makes-1k", "charity-stripe"]));
    await page.goto("/progress");
    await page.getByRole("button", { name: "Take Charity Stripe off my card" }).click();
    await expect(page.getByTestId("featured-note")).toContainText("2 of 3 picked");
  });

  test("a backup that cannot be saved whole changes nothing on the device", async ({ page }) => {
    const read = (id: string, at: number) => ({ v: 2, id, game: "iq", play: "iq", read: "Drop", concepts: ["Drop"], conceptIds: ["drop"], correct: true, score: 1, kind: "assessment", timedOut: false, ms: null, mode: "study", at });
    const mine = { "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries: [{ id: "m1", day: "2026-01-05", cat: "ft", n: 100, at: 1 }] }, "btc-reads-v1": [read("mine1", 1767300000000)] };
    await fresh(page, "/progress", { ...firstAthlete, ...mine });
    const everything = () => page.evaluate(() => Object.fromEntries(Object.keys(window.localStorage).filter((k) => /btc-(shots|reads|mastery|read-tally|playbook-quiz|clock-mode)/.test(k)).map((k) => [k, window.localStorage.getItem(k)])));
    const before = await everything();
    // the same athlete's file, with more answers and more makes in it
    const file = { app: "btc-ballers-playbook", v: 1, savedAt: 5, athlete: { id: "main", name: "Fuego", number: "10", uid: "aaaaaaaaaaaaaaaa" }, mastery: null, reads: [read("file1", 1767400000000), read("file2", 1767400001000)], quiz: { stars: {}, xp: 900, bestStreak: 9 }, labs: {}, clockMode: "starter", shots: { v: 2, goal: 150, checkins: {}, entries: [{ id: "f1", day: "2026-01-06", cat: "mid", n: 500, at: 2 }] } };
    // this device takes every part but the makes: the last thing to be written
    await page.evaluate(() => {
      const real = Storage.prototype.setItem;
      let armed = true;
      (window as unknown as { __disarm: () => void }).__disarm = () => { armed = false; };
      Storage.prototype.setItem = function (k: string, v: string) {
        if (armed && k.includes("btc-shots-v1") && v.includes("f1")) throw new DOMException("full", "QuotaExceededError");
        return real.call(this, k, v);
      };
    });
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
    await page.getByRole("button", { name: /^It is mine\. Add it to/ }).click();
    await expect(page.getByText(/This device would not save all of it/)).toBeVisible();
    expect(await everything()).toEqual(before); // the answers and scores that did go in were taken back out
    // when the device will save, the same file loads whole
    await page.evaluate(() => (window as unknown as { __disarm: () => void }).__disarm());
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
    await page.getByRole("button", { name: /^It is mine\. Add it to/ }).click();
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    const after = await everything();
    expect(JSON.parse(Object.entries(after).find(([k]) => k.includes("btc-reads"))![1]!)).toHaveLength(3);
    expect(JSON.parse(Object.entries(after).find(([k]) => k.includes("btc-shots"))![1]!).entries).toHaveLength(2);
  });

  test("another athlete's backup is never added without a clear yes", async ({ page }) => {
    const mine = { "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries: [{ id: "m1", day: "2026-01-05", cat: "ft", n: 100, at: 1 }] } };
    await fresh(page, "/progress", { ...firstAthlete, ...mine });
    const theirs = { app: "btc-ballers-playbook", v: 1, savedAt: 5, athlete: { id: "main", name: "Mia", number: "3", uid: "bbbbbbbbbbbbbbbb" }, mastery: null, reads: [], quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots: { v: 2, goal: 150, checkins: {}, entries: [{ id: "t1", day: "2026-01-06", cat: "mid", n: 900, at: 2 }] } };
    const file = { name: "mia.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(theirs)) };
    const total = () => page.evaluate(() => (JSON.parse(window.localStorage.getItem("btc-shots-v1")!).entries as { n: number }[]).reduce((s, e) => s + e.n, 0));
    await page.getByLabel("Choose a backup file to load").setInputFiles(file);
    await expect(page.getByTestId("backup-ask")).toContainText("This backup is from Mia #3.");
    expect(await total()).toBe(100); // nothing was added while it waits
    await page.getByRole("button", { name: "Do not load it" }).click();
    await expect(page.getByTestId("backup-ask")).toHaveCount(0);
    expect(await total()).toBe(100);
    await page.getByLabel("Choose a backup file to load").setInputFiles(file);
    await page.getByRole("button", { name: /^It is mine\. Add it to/ }).click();
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    expect(await total()).toBe(1000);
  });

  test("a backup carries who the athlete is and their featured badges, and can leave the private notes out", async ({ page }) => {
    await fresh(page, "/progress", { ...firstAthlete, "btc-featured-v1": ["first-bucket"], "btc-shots-v1": { v: 2, goal: 150, checkins: { "2026-01-05": [{ f: "happy", why: "felt great today", at: 3, makes: 100 }] }, entries: [{ id: "m1", day: "2026-01-05", cat: "ft", n: 100, at: 1 }] } });
    const grab = async () => {
      const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup file" }).click()]);
      const stream = await download.createReadStream();
      const parts: Buffer[] = [];
      for await (const c of stream) parts.push(c as Buffer);
      return Buffer.concat(parts).toString("utf8");
    };
    const slim = await grab(); // private notes stay out unless the athlete turns them on
    expect(slim).not.toContain("felt great today");
    await page.getByLabel(/Include my private How do I feel\? notes/).check();
    const full = await grab();
    expect(full).toContain("felt great today");
    expect(JSON.parse(full).athlete.uid).toMatch(/^[a-z0-9]{12,24}$/);
    expect(JSON.parse(full).athlete.featured).toEqual(["first-bucket"]);
    expect(JSON.parse(slim).athlete.uid).toBe(JSON.parse(full).athlete.uid); // the same athlete every time
    // the same file on a brand new device sets that device up as the same athlete, with no question asked
    await fresh(page, "/progress");
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(full) });
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    await expect(page.getByTestId("backup-ask")).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-profiles-v1")!).profiles[0].uid)).toBe(JSON.parse(full).athlete.uid);
    expect(await page.evaluate(() => window.localStorage.getItem("btc-featured-v1"))).toBe(JSON.stringify(["first-bucket"]));
  });
});
