import { expect, test } from "@playwright/test";
import { fresh } from "./helpers";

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
    await expect(page.getByText(/No makes logged yet/)).toBeVisible();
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
    await expect(page.getByText(/No makes logged yet/)).toHaveCount(0);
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
    const badge = (name: string) => page.locator("li", { has: page.getByText(name, { exact: true }) });
    await expect(badge("Charity Stripe")).toHaveAttribute("data-earned", "yes");
    await expect(badge("Made the Team")).toHaveAttribute("data-earned", "yes");
    await expect(badge("Earned the Line")).toHaveAttribute("data-earned", "no"); // 6,000 layups do not unlock threes
    await expect(badge("Earned the Line")).toContainText("500 / 5,000");
    await expect(badge("Knows the Language")).toHaveAttribute("data-earned", "no");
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
    expect(await page.evaluate(() => window.localStorage.getItem("btc-logo-v1"))).toMatch(/^data:image\/png;base64,/);
    expect(sent, "a logo must never be sent anywhere").toEqual([]);
    await page.getByRole("button", { name: "Remove logo" }).click();
    await expect(page.getByTestId("player-card").getByAltText("Team logo")).toHaveCount(0);
  });

  test("sharing the app sends the plain address and nothing about the athlete", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await fresh(page, "/player", firstAthlete);
    await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined })); // no share sheet in the test browser
    await page.reload();
    // it sits at the bottom of every training page, next to Install and the website link
    await page.goto("/shots");
    await expect(page.locator("footer").getByText("Your friend gets the app and starts their own player. Yours stays on your device.")).toBeVisible();
    await page.locator("footer").getByRole("button", { name: "Share the app" }).click();
    await expect(page.getByText("Link copied. Paste it in a text or message.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://btcballers.training");
  });

  test("a new athlete is asked once to make their player, and it never blocks training", async ({ page }) => {
    await fresh(page, "/playbook");
    const ask = page.getByTestId("make-player");
    await expect(ask).toContainText("Make your player");
    await expect(page.getByRole("link", { name: /Quick/ })).toBeVisible(); // training is still right there
    await ask.getByRole("link", { name: "Start" }).click();
    await expect(page).toHaveURL(/\/player\?setup=1$/);
    // the nickname box and the design choices are already open
    await page.getByLabel("Nickname").fill("Fuego");
    await page.getByLabel("Jersey number").fill("10");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("button", { name: "Curls" })).toBeVisible();
    await page.getByRole("button", { name: "Curls" }).click();
    await page.goto("/playbook");
    await expect(page.getByRole("heading", { name: /Today.s training/ })).toBeVisible();
    await expect(ask).toHaveCount(0); // they have a player now
  });

  test("Later puts the question away for good", async ({ page }) => {
    await fresh(page, "/playbook");
    await page.getByTestId("make-player").getByRole("button", { name: "Later" }).click();
    await expect(page.getByTestId("make-player")).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("heading", { name: /Today.s training/ })).toBeVisible();
    await expect(page.getByTestId("make-player")).toHaveCount(0);
  });
});
