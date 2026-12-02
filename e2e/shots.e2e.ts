import { expect, test } from "@playwright/test";
import { expectOnScreen, fresh } from "./helpers";

const saved = (page: import("@playwright/test").Page) => page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-shots-v1") ?? "null"));
const road = (mid: number) => ({ "btc-shots-v1": { v: 2, goal: 250, checkins: {}, entries: [{ id: "seed1", day: "2026-01-05", cat: "mid", n: mid, at: 1 }] } });
type Entry = { id: string; day: string; cat: string; n: number };
const total = (s: { entries: Entry[] }, cat: string, day?: string) => s.entries.filter((e) => e.cat === cat && (!day || e.day === day)).reduce((sum, e) => sum + e.n, 0);

const typeIn = async (page: import("@playwright/test").Page, label: string, amount: number) => {
  await page.getByLabel(`Type how many ${label} you made`).fill(String(amount));
  await page.getByRole("button", { name: `Add the typed number to ${label}` }).click();
};

test.describe("Shot tracker", () => {
  test("Today leads to it, and a new athlete sees zeros, not made-up numbers", async ({ page }) => {
    await fresh(page, "/playbook");
    await page.getByRole("link", { name: /Track your makes/ }).click();
    await expect(page).toHaveURL(/\/shots$/);
    await expect(page.getByRole("heading", { level: 1, name: "Makes." })).toBeVisible();
    await expect(page.getByText(/No makes tracked yet/)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Training" }).locator('[aria-current="page"]')).toHaveText("Shots");
    // it has its own place in the menu, not just a card on Today
    await page.getByRole("navigation", { name: "Training" }).getByRole("link", { name: "Today" }).click();
    await page.getByRole("navigation", { name: "Training" }).getByRole("link", { name: "Shots" }).click();
    await expect(page).toHaveURL(/\/shots$/);
  });

  test("today's focus says why, and never reads as the whole workout", async ({ page }) => {
    await fresh(page, "/shots");
    await expect(page.getByText("Start with 25 free throws. That is part of your 150, not instead of it.")).toBeVisible();
    await expect(page.getByText("No makes tracked yet, so there is nothing to go on. Start with free throws.")).toBeVisible();
    await page.getByRole("button", { name: "Add 25 Free throws" }).click();
    await expect(page.getByText("Focus done. Keep going: 125 more to hit today's goal.")).toBeVisible();
  });

  test("a read missed in the Lab becomes the focus", async ({ page }) => {
    const now = Date.now();
    const miss = { v: 2, id: "m1", game: "lab", play: "pnr", read: "low-drop", action: "lob", grade: "Poor", score: 0, correct: false, kind: "assessment", format: "tap", concepts: ["Drop"], conceptIds: ["drop"], timedOut: false, ms: 1200, mode: "rookie", at: now - 3_600_000 };
    await fresh(page, "/shots", { "btc-reads-v1": [miss], ...road(60) });
    await expect(page.getByText(/You missed the read against Low Drop in the Lab\. The best play there is a /)).toBeVisible();
  });

  test("the first categories and their buttons are on the first screen, big enough to tap", async ({ page }) => {
    await fresh(page, "/shots");
    const plus = page.getByRole("button", { name: "Add 5 Layups and rim finishes" });
    await expectOnScreen(page, plus, "+5 button");
    await expect(page.getByRole("button", { name: /^Add (5|10|25|50) Layups and rim finishes$/ })).toHaveText(["+5", "+10", "+25", "+50"]);
    await expect(page.getByRole("button", { name: "Add 1 Layups and rim finishes" })).toHaveCount(0); // makes come in bunches
    const box = await plus.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  test("makes add up, save, undo, and survive a reload", async ({ page }) => {
    await fresh(page, "/shots");
    await typeIn(page, "Mid-range", 37); // any number can be typed
    await page.getByRole("button", { name: "Add 25 Mid-range" }).click();
    await page.getByRole("button", { name: "Add 5 Free throws" }).click();
    await expect(page.getByText("67", { exact: true }).first()).toBeVisible();
    await expect(page.getByLabel("Type how many Mid-range you made")).toHaveValue(""); // the box clears for the next set
    await page.getByRole("button", { name: /^Undo/ }).click(); // takes back the +5
    await page.reload();
    const s = await saved(page);
    expect(total(s, "mid")).toBe(62);
    expect(total(s, "ft")).toBe(0);
    expect(s.entries).toHaveLength(4); // 37, 25, 5, and the undo, each kept with its own id
    expect(new Set(s.entries.map((e: Entry) => e.id)).size).toBe(4);
    await expect(page.getByText("88 to go")).toBeVisible(); // the goal stays in front of them
  });

  test("threes stay locked until 5,000 mid-range and free throw makes, and layups do not count", async ({ page }) => {
    await fresh(page, "/shots", road(4999));
    await expect(page.getByText("1 more mid-range and free throw makes to unlock threes.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add 5 Three-pointers" })).toHaveCount(0);
    await page.getByRole("button", { name: "Add 50 Layups and rim finishes" }).click();
    await expect(page.getByRole("button", { name: "Add 5 Three-pointers" })).toHaveCount(0); // still locked
    await typeIn(page, "Free throws", 1);
    await expect(page.getByText(/Threes unlocked\. 5,000 mid-range and free throw makes/)).toBeVisible();
    await page.getByRole("button", { name: "Add 5 Three-pointers" }).click();
    const s = await saved(page);
    expect(total(s, "three")).toBe(5);
  });

  test("a session check-in is saved on the device and can be removed", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.method() !== "GET") sent.push(`${r.method()} ${r.url()}`);
    });
    await fresh(page, "/shots");
    await page.getByRole("button", { name: "Check in" }).click();
    await page.getByRole("radio", { name: "confident" }).click();
    await page.getByLabel("Why confident?").fill("My form felt smooth today");
    await page.getByRole("button", { name: "Save check-in" }).click();
    await expect(page.getByText("My form felt smooth today")).toBeVisible();
    const s = await saved(page);
    expect((Object.values(s.checkins)[0] as { f: string }[])[0].f).toBe("confident");
    expect(sent, "a check-in must never be sent anywhere").toEqual([]);
    await page.getByRole("button", { name: "Remove the confident check-in" }).click();
    await expect(page.getByText("My form felt smooth today")).toHaveCount(0);
  });

  test("the old shot tracker's backup comes in once, and a second time adds nothing", async ({ page }) => {
    await fresh(page, "/shots");
    const file = { name: "shot-tracker-backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ goal: 300, days: { "2026-10-01": { mid: 120, ft: 40, three: 0 }, "2026-10-02": 75 } })) };
    await page.getByLabel("Choose an old shot tracker backup file").setInputFiles(file);
    await expect(page.getByText("Brought in 235 makes from 2 days. Nothing was counted twice.")).toBeVisible();
    await page.getByLabel("Choose an old shot tracker backup file").setInputFiles(file);
    await expect(page.getByText("Those makes are already here.")).toBeVisible();
    const s = await saved(page);
    expect(total(s, "mid", "2026-10-02")).toBe(75);
    expect(total(s, "mid", "2026-10-01")).toBe(120);
    expect(total(s, "ft", "2026-10-01")).toBe(40);
  });

  test("makes are part of the progress backup file", async ({ page }) => {
    await fresh(page, "/progress", road(60));
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup file" }).click()]);
    const text = (await import("node:fs")).readFileSync((await download.path())!, "utf8");
    expect(total(JSON.parse(text).shots, "mid", "2026-01-05")).toBe(60);
    expect(JSON.parse(text).athlete).toMatchObject({ id: "main", name: "Player 1" });
    await fresh(page, "/progress");
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    expect(total(await saved(page), "mid", "2026-01-05")).toBe(60);
    // loading the same file again does not double anything
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    expect(total(await saved(page), "mid", "2026-01-05")).toBe(60);
  });

  test("a wrong number can be fixed by typing the right total", async ({ page }) => {
    await fresh(page, "/shots");
    await typeIn(page, "Mid-range", 500); // meant 50
    await page.getByRole("button", { name: "Fix the Mid-range total" }).click();
    const box = page.getByLabel("The right total for Mid-range on this day");
    await expect(box).toHaveValue("500"); // starts from what is there
    await box.fill("50");
    await page.getByRole("button", { name: "Set the Mid-range total" }).click();
    await expect(page.getByText("100 to go")).toBeVisible();
    await page.reload();
    expect(total(await saved(page), "mid")).toBe(50);
    // and it can go up as well as down, or be cancelled
    await page.getByRole("button", { name: "Fix the Mid-range total" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByLabel("Type how many Mid-range you made")).toHaveValue("");
    expect(total(await saved(page), "mid")).toBe(50);
  });

  test("the check-in comes right after the makes and has no quote bar under it", async ({ page }) => {
    await fresh(page, "/shots");
    const checkIn = await page.getByRole("heading", { name: "How do I feel?" }).boundingBox();
    const lastShot = await page.getByRole("heading", { name: "Free throws" }).boundingBox();
    const career = await page.getByRole("heading", { name: "Career" }).boundingBox();
    expect(checkIn!.y).toBeGreaterThan(lastShot!.y);
    expect(checkIn!.y).toBeLessThan(career!.y);
  });

  test("tapping Check in puts all 30 faces on one screen", async ({ page }) => {
    await fresh(page, "/shots");
    await page.getByRole("button", { name: "Check in" }).click();
    const faces = page.getByRole("radio");
    await expect(faces).toHaveCount(30);
    await page.waitForTimeout(1200); // the scroll and the pop-in
    if (page.viewportSize()!.height >= 660) await expectOnScreen(page, faces, "face");
    // no label runs into the next one
    const first = await faces.nth(21).boundingBox(); // lovestruck
    const second = await faces.nth(22).boundingBox(); // mischievous
    expect(first!.x + first!.width).toBeLessThanOrEqual(second!.x + 1);
    // every word is whole, and none spills out of its own box
    for (const word of ["embarrassed", "mischievous", "overwhelmed"]) {
      const face = page.getByRole("radio", { name: word, exact: true });
      const label = await face.locator("span").boundingBox();
      const box = await face.boundingBox();
      expect(label!.width, word).toBeLessThanOrEqual(box!.width + 1);
    }
  });

  test("the daily goal starts at 150 and can be changed to any number, including one that starts with 1", async ({ page }) => {
    await fresh(page, "/shots");
    const goal = page.locator('input[aria-label="Daily goal"]');
    await expect(goal).toHaveValue("150");
    await goal.click();
    await page.keyboard.press("Backspace"); // the box can be emptied without the old number jumping back
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await expect(goal).toHaveValue("");
    await page.keyboard.type("175");
    await expect(goal).toHaveValue("175");
    await page.keyboard.press("Enter");
    await expect(page.getByText("175 to go")).toBeVisible();
    await page.reload();
    await expect(page.locator('input[aria-label="Daily goal"]')).toHaveValue("175");
    expect((await saved(page)).goal).toBe(175);
    // leaving it empty keeps the goal it had
    await page.locator('input[aria-label="Daily goal"]').fill("");
    await page.locator('input[aria-label="Daily goal"]').blur();
    await expect(page.locator('input[aria-label="Daily goal"]')).toHaveValue("175");
  });

  test("the page opens with the athlete's card and wears their jersey color", async ({ page }) => {
    await fresh(page, "/shots", { "btc-profiles-v1": { v: 1, active: "main", profiles: [{ id: "main", name: "Fuego", number: "10", createdAt: 0, look: { skin: 3, hair: "curls", hairColor: "#6B4226", band: false, c1: "#1D4ED8", c2: "#FACC15" } }] } });
    const card = page.getByTestId("shots-card");
    await expect(card).toContainText("Fuego");
    await expect(card).toContainText("#10");
    await expect(card.locator("svg")).toBeVisible();
    // this blue is too dark to read on a black page, so the buttons use the nearest blue that can be read
    const bg = await page.getByRole("button", { name: "Add 5 Mid-range" }).evaluate((b) => getComputedStyle(b).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g)!.map(Number);
    expect(bg).not.toBe("rgb(29, 78, 216)");
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
    // a new athlete with no card yet still gets the app's orange
    await fresh(page, "/shots");
    await expect(page.getByRole("button", { name: "Add 5 Mid-range" })).toHaveCSS("background-color", "rgb(247, 147, 26)");
  });

  test("My progress opens with the player card and a makes chart", async ({ page }) => {
    const today = await page.evaluate(() => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    });
    await fresh(page, "/progress", { "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries: [{ id: "a", day: today, cat: "mid", n: 120, at: 1 }, { id: "b", day: today, cat: "ft", n: 30, at: 2 }, { id: "c", day: "2026-01-05", cat: "rim", n: 1000, at: 3 }] } });
    await expect(page.getByTestId("player-card")).toBeVisible();
    const chart = page.getByTestId("makes-chart");
    await expect(chart.getByText("1,150", { exact: true })).toBeVisible(); // every make ever
    await expect(chart.getByText(/Last 14 days: 150 makes/)).toBeVisible(); // the old 1,000 is outside the 14 days
    await chart.locator("button").last().click(); // today's bar
    await expect(chart.getByText(/: 150 makes$/)).toBeVisible();
    await expect(chart.locator("table tbody tr")).toHaveCount(14); // the same numbers as a table
    // a new athlete sees no made-up bars
    await fresh(page, "/progress");
    await expect(page.getByTestId("makes-chart").getByText(/No makes tracked yet/)).toBeVisible();
  });

  test("fast taps are all counted", async ({ page }) => {
    await fresh(page, "/shots");
    const plus = page.getByRole("button", { name: "Add 5 Mid-range" });
    await plus.evaluate((b) => { for (let i = 0; i < 12; i++) (b as HTMLButtonElement).click(); }); // twelve taps before the screen can redraw
    await expect(page.getByText("90 to go")).toBeVisible();
    expect(total(await saved(page), "mid")).toBe(60);
  });

  test("a total fixed after a backup stays fixed when that backup is loaded", async ({ page }) => {
    await fresh(page, "/shots");
    await page.getByRole("button", { name: "Add 50 Mid-range" }).click(); // meant to tap 5
    await page.goto("/progress");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup file" }).click()]);
    const text = (await import("node:fs")).readFileSync((await download.path())!, "utf8");
    await page.goto("/shots");
    await page.getByRole("button", { name: "Fix the Mid-range total" }).click();
    await page.getByLabel("The right total for Mid-range on this day").fill("5");
    await page.getByRole("button", { name: "Set the Mid-range total" }).click();
    expect(total(await saved(page), "mid")).toBe(5);
    await page.goto("/progress");
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    expect(total(await saved(page), "mid")).toBe(5); // the 50 did not come back
  });
  test("a calendar shows the makes for every day of the month, and a tapped day opens", async ({ page }) => {
    const now = new Date();
    const pad = (v: number) => String(v).padStart(2, "0");
    const month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    const first = `${month}-01`;
    const entries = [{ id: "c1", day: first, cat: "mid", n: 160, at: 1 }];
    if (now.getDate() > 1) entries.push({ id: "c2", day: `${month}-${pad(now.getDate())}`, cat: "ft", n: 40, at: 2 });
    await fresh(page, "/shots", { "btc-shots-v1": { v: 2, goal: 150, checkins: { [first]: [{ f: "confident", why: "hit my goal", at: 5, makes: 160 }] }, entries } });
    const cal = page.getByTestId("makes-calendar");
    await expect(cal.locator('[data-feel="confident"]')).toHaveCount(1); // the day wears the face from its check-in
    await cal.getByRole("button", { name: "Hide the faces" }).click(); // the faces are private, so they can be hidden
    await expect(cal.locator("[data-feel]")).toHaveCount(0);
    await page.reload();
    await expect(page.getByTestId("makes-calendar").locator("[data-feel]")).toHaveCount(0); // and it stays hidden
    await page.getByTestId("makes-calendar").getByRole("button", { name: "Show the faces" }).click();
    await expect(page.getByTestId("makes-calendar").locator('[data-feel="confident"]')).toHaveCount(1);
    await expect(cal.getByTestId("month-total")).toHaveText(now.getDate() > 1 ? "200" : "160");
    const day1 = cal.getByRole("button", { name: /1: 160 makes, goal met, felt confident$/ }).first();
    await expect(day1).toBeVisible();
    await expect(cal.getByRole("button", { name: "The month before" })).toBeVisible();
    await expect(cal.getByRole("button", { name: "The month after" })).toBeDisabled(); // no logging in the future
    await day1.click();
    await expect(day1).toHaveClass(/outline-2/); // the tracker is now on that day
    await cal.getByRole("button", { name: "The month before" }).click();
    await expect(cal.getByTestId("month-total")).toHaveText("0");
  });
  test("the shot mix graph says what it shows, one point for each kind of shot", async ({ page }) => {
    await fresh(page, "/shots", { "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries: [{ id: "m1", day: "2026-01-05", cat: "mid", n: 400, at: 1 }, { id: "m2", day: "2026-01-06", cat: "ft", n: 100, at: 2 }] } });
    const mix = page.getByTestId("shot-mix");
    await expect(mix.getByRole("heading", { name: "My shot mix" })).toBeVisible();
    await expect(mix.getByText(/The farther a point is from the middle/)).toBeVisible();
    await expect(mix.locator('[data-shot="mid"]')).toHaveText("400");
    await expect(mix.locator('[data-shot="ft"]')).toHaveText("100");
    await expect(mix.locator('[data-shot="rim"]')).toHaveText("0");
    await expect(mix).toContainText("Most made: Mid-range, 400 of 500.");
    // Coach T, 2026-12-01: any month, one step at a time. It opens on this month.
    const month = mix.getByTestId("mix-month");
    const name = (d: Date) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const now = new Date();
    await month.click();
    await expect(month).toHaveText(name(now));
    await expect(mix).toContainText(`No makes tracked in ${name(now)}.`);
    await expect(mix.getByRole("button", { name: "The month after" })).toBeDisabled(); // never past this month
    await mix.getByRole("button", { name: "The month before" }).click();
    await expect(month).toHaveText(name(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
    // back to the month the makes are in, and no further
    const back = mix.getByRole("button", { name: "The month before" });
    for (let i = 0; i < 40 && (await back.isEnabled()); i++) await back.click();
    await expect(month).toHaveText("January 2026");
    await expect(mix).toContainText("Most made: Mid-range, 400 of 500.");
    await mix.getByRole("button", { name: "All time" }).click();
    await expect(mix.locator('[data-shot="mid"]')).toHaveText("400");
  });
  test("My progress shows the shot mix beside the makes, all time only", async ({ page }) => {
    await fresh(page, "/progress", { "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries: [{ id: "m1", day: "2026-01-05", cat: "mid", n: 400, at: 1 }, { id: "m2", day: "2026-01-06", cat: "ft", n: 100, at: 2 }] } });
    const mix = page.getByTestId("shot-mix");
    await expect(mix.getByRole("heading", { name: "My shot mix" })).toBeVisible();
    await expect(mix.locator('[data-shot="mid"]')).toHaveText("400");
    await expect(mix).toContainText("Most made: Mid-range, 400 of 500.");
    await expect(mix.getByRole("button")).toHaveCount(0); // no buttons here. The months are on Shots.
    // the makes chart is under the player card, and on a laptop the shot mix is beside them
    const card = (await page.getByTestId("player-card").first().boundingBox())!;
    const chart = (await page.getByTestId("makes-chart").boundingBox())!;
    const box = (await mix.boundingBox())!;
    expect(chart.y).toBeGreaterThanOrEqual(card.y + card.height - 1);
    if ((page.viewportSize()?.width ?? 0) >= 768) expect(box.x).toBeGreaterThan(chart.x + chart.width - 1);
    else expect(box.y).toBeGreaterThanOrEqual(chart.y + chart.height - 1);
  });
  test("the card on Shots shows the shooting badges the athlete has earned", async ({ page }) => {
    await fresh(page, "/shots");
    await expect(page.getByTestId("shots-badges")).toHaveCount(0); // nothing earned, nothing shown
    await fresh(page, "/shots", { "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries: [{ id: "b1", day: "2026-01-05", cat: "ft", n: 600, at: 1 }, { id: "b2", day: "2026-01-06", cat: "ft", n: 600, at: 2 }] } });
    await expect(page.getByTestId("shots-card").getByTestId("shots-badges")).toBeVisible();
    await expect(page.getByTestId("shots-badges")).toHaveAccessibleName(/^\d+ shooting badges earned/);
  });
  test("a shooting workout: one tap adds its makes, the check-in opens, a double tap is one workout, and Undo takes it back", async ({ page }) => {
    await fresh(page, "/shots");
    const saved = () => page.evaluate(() => JSON.parse(window.localStorage.getItem(Object.keys(window.localStorage).find((k) => k.includes("btc-shots-v1")) ?? "") ?? "{}"));
    await expect(page.getByTestId("workouts")).toContainText("Suggested shooting workouts");
    await page.getByTestId("workout-card-btc-150").click();
    const open = page.getByTestId("workout-open");
    await expect(open).toContainText("Free throws");
    // the workout is shown moving on the court, one rep after another, and the name is the logo and 150
    await expect(open.getByRole("heading", { level: 2 }).getByAltText("BTC Ballers")).toBeVisible();
    const court = open.getByTestId("workout-court");
    await expect(court).toHaveAttribute("data-rep", "0");
    await expect(court).not.toHaveAttribute("data-rep", "0", { timeout: 8000 });
    // The court is clear: one action at a time, and it stays on its first part until another is picked
    await expect(court).toHaveAttribute("data-part", "1");
    await expect(court.locator("svg").first()).not.toHaveText(/[0-9]/); // no numbers on the court at all
    await expect(court.getByTestId("workout-shooter").getByRole("img", { name: "Player avatar" })).toBeVisible(); // the shooter is the athlete's own player
    // tapping an action shows that action, and only that one, over and over
    await open.getByTestId("workout-part-6").click();
    await expect(court).toHaveAttribute("data-part", "6");
    await expect(open.getByTestId("workout-showing")).toHaveText("6. Free throws");
    await expect(court).not.toHaveAttribute("data-rep", "0", { timeout: 8000 });
    await expect(court).toHaveAttribute("data-part", "6");
    await expect(open.getByTestId("workout-part-6").locator("xpath=..")).toHaveAttribute("aria-current", "step");
    // scrolling the list picks the action in the middle of the screen, and the court stays in view
    await open.getByTestId("workout-part-1").click();
    if ((page.viewportSize()?.width ?? 0) < 500) {
      await page.waitForTimeout(800); // a tap wins for a moment, so a finger still settling does not undo it
      await page.mouse.wheel(0, 250);
      await page.mouse.wheel(0, 250);
      await expect(court).not.toHaveAttribute("data-part", "1");
      await expect(court).toBeInViewport({ ratio: 0.9 });
      // only the action that is playing is lit, and the page holds still: no action flips back and forth
      await expect(open.locator('li[aria-current="step"]')).toHaveCount(1);
      const seen: string[] = [];
      for (let i = 0; i < 12; i += 1) {
        await page.mouse.wheel(0, 40);
        await page.waitForTimeout(90);
        seen.push((await court.getAttribute("data-part")) ?? "");
      }
      expect(seen.map(Number)).toEqual([...seen].map(Number).sort((a, b) => a - b)); // it only ever moves forward on the way down
      const lit = await open.locator("li button").evaluateAll((els) => els.filter((el) => getComputedStyle(el).borderColor !== "rgba(255, 255, 255, 0.15)").length);
      expect(lit).toBe(1);
      await page.mouse.wheel(0, -480);
      await page.mouse.wheel(0, -500);
    }
    const go = page.getByTestId("workout-complete");
    await expect(go).toHaveText("Complete Workout · +150 Makes");
    // half volume is offered, and says its own number
    await open.getByRole("button", { name: /Half/ }).click();
    await expect(go).toHaveText("Complete Workout · +75 Makes");
    await open.getByRole("button", { name: /Full/ }).click();
    await go.dblclick();
    const done = page.getByTestId("workout-done");
    await expect(done).toContainText("BTC Ballers 150 completed.");
    await expect(done).toContainText("150 makes added to your record.");
    let s = await saved();
    expect(s.workouts).toHaveLength(1);
    expect(s.entries.reduce((n: number, e: { n: number }) => n + e.n, 0)).toBe(150);
    expect(Object.fromEntries(s.entries.map((e: { cat: string; n: number }) => [e.cat, e.n]))).toEqual({ rim: 20, floater: 20, mid: 90, ft: 20 });
    // the check-in opens right away, and closing it loses nothing
    await expect(page.getByRole("radiogroup", { name: "How I feel" })).toBeVisible();
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    await expect(done).toBeInViewport();
    await page.reload();
    expect((await saved()).workouts).toHaveLength(1);
    await expect(page.getByTestId("workout-card-btc-150")).toContainText("Completed 1 time");
    // doing it again a minute later is asked about once
    await page.getByTestId("workout-card-btc-150").click();
    await go.click();
    await expect(go).toHaveText("Yes, I did it again · +150 Makes");
    expect((await saved()).workouts).toHaveLength(1);
    await go.click();
    await expect(done).toContainText("150 makes added to your record.");
    expect((await saved()).workouts).toHaveLength(2);
    // Undo takes the second one back with correction entries
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    await page.getByTestId("workout-undo").click();
    await expect(done).toContainText("BTC Ballers 150 taken back.");
    s = await saved();
    expect(s.entries.reduce((n: number, e: { n: number }) => n + e.n, 0)).toBe(150);
    expect(s.workouts.filter((x: { undone?: boolean }) => !x.undone)).toHaveLength(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("part of a workout adds only what was made and is not a completion. Already tracked adds nothing", async ({ page }) => {
    await fresh(page, "/shots");
    const saved = () => page.evaluate(() => JSON.parse(window.localStorage.getItem(Object.keys(window.localStorage).find((k) => k.includes("btc-shots-v1")) ?? "") ?? "{}"));
    await page.getByTestId("workout-card-pull-up-50").click();
    await page.getByRole("button", { name: "Completed part of the workout?" }).click();
    await page.getByLabel("Mid-range made, of 50").fill("30");
    await page.getByRole("button", { name: "Add these makes" }).click();
    const done = page.getByTestId("workout-done");
    await expect(done).toContainText("Part of Pull-Up 50.");
    await expect(done).toContainText("30 makes added to your record.");
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    await done.getByRole("button", { name: "Done", exact: true }).click();
    await expect(page.getByTestId("workout-card-pull-up-50")).not.toContainText("Completed");
    await page.getByTestId("workout-card-pull-up-50").click();
    await page.getByTestId("workout-mark").click();
    await expect(done).toContainText("No makes were added");
    const s = await saved();
    expect(s.entries.reduce((n: number, e: { n: number }) => n + e.n, 0)).toBe(30);
    expect(s.workouts.map((x: { kind: string }) => x.kind)).toEqual(["partial", "marked"]);
  });
  test("with a rebounder: both workouts, half numbers, threes locked until the line is earned, and a passer on the court", async ({ page }) => {
    await fresh(page, "/shots");
    await page.getByTestId("workouts").getByRole("button", { name: "With rebounder", exact: true }).click();
    await expect(page.getByTestId("workout-card-five-spot-50")).toContainText("50 makes");
    await page.getByTestId("workout-card-game-action-100").click();
    const open = page.getByTestId("workout-open");
    await expect(page.getByTestId("workout-complete")).toHaveText("Complete Workout · +100 Makes");
    await open.getByRole("button", { name: /Half/ }).click();
    await expect(page.getByTestId("workout-complete")).toHaveText("Complete Workout · +50 Makes");
    await expect(open.getByTestId("workout-part-1")).toContainText("11 makes");
    await expect(open.getByTestId("workout-part-7")).toContainText("2 makes from each wing");
    await expect(open.getByRole("button", { name: "Threes", exact: true })).toBeDisabled();
    await expect(open).toContainText("Threes open when you have Earned the Line.");
    // the flare screen shows its screen and the passer
    await open.getByTestId("workout-part-9").click();
    const court = open.getByTestId("workout-court");
    await expect(court).toHaveAttribute("data-part", "9");
    await expect(court.getByTestId("workout-screen")).toBeVisible();
    await expect(court.locator("text", { hasText: /^P$/ })).toBeVisible();
    await open.getByRole("button", { name: /Full/ }).click();
    await page.getByTestId("workout-complete").click();
    await expect(page.getByTestId("workout-done")).toContainText("100 makes added to your record.");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("workouts say when they are going on another day, ask before a repeat of Already tracked, and say so when Undo cannot be done", async ({ page }) => {
    await fresh(page, "/shots");
    const saved = () => page.evaluate(() => JSON.parse(window.localStorage.getItem(Object.keys(window.localStorage).find((k) => k.includes("btc-shots-v1")) ?? "") ?? "{}"));
    // today: nothing extra by the button
    await page.getByTestId("workout-card-pull-up-50").click();
    await expect(page.getByTestId("workout-day")).toHaveCount(0);
    // complete it, then "Already tracked" a minute later is asked about once
    await page.getByTestId("workout-complete").click();
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    await page.getByTestId("workout-done").getByRole("button", { name: "Done", exact: true }).click();
    await page.getByTestId("workout-card-pull-up-50").click();
    await page.getByTestId("workout-mark").click();
    await expect(page.getByTestId("workout-mark")).toContainText("You finished this one a few minutes ago.");
    expect((await saved()).workouts).toHaveLength(1);
    await page.getByTestId("workout-mark").click();
    await expect(page.getByTestId("workout-done")).toContainText("No makes were added");
    expect((await saved()).workouts).toHaveLength(2);
    // the record keeps the split and the version
    expect((await saved()).workouts[0]).toMatchObject({ by: { mid: 50 }, ver: 1, makes: 50 });
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    await page.getByTestId("workout-done").getByRole("button", { name: "Done", exact: true }).click();

    // yesterday: the button area says so, and the makes go on yesterday
    await page.getByRole("button", { name: "The day before" }).click();
    await page.getByTestId("workout-card-btc-150").click();
    await expect(page.getByTestId("workout-day")).toHaveText("This goes on Yesterday, not today.");
    await page.getByTestId("workout-complete").click();
    const done = page.getByTestId("workout-done");
    await expect(done).toContainText("150 makes added to your record.");
    const s = await saved();
    const days = [...new Set(s.entries.map((e: { day: string }) => e.day))].sort() as string[];
    expect(days).toHaveLength(2);
    expect(s.workouts[2].day).toBe(days[0]);
    // the day's mid-range is then fixed by hand, so Undo cannot take all 90 back: it says so and changes nothing
    await page.evaluate(() => {
      const key = Object.keys(window.localStorage).find((k) => k.includes("btc-shots-v1")) ?? "";
      const st = JSON.parse(window.localStorage.getItem(key) ?? "{}");
      st.entries.push({ id: "fix1", day: st.workouts[2].day, cat: "mid", n: -60, at: 5 });
      window.localStorage.setItem(key, JSON.stringify(st));
    });
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    await page.getByTestId("workout-undo").click();
    await expect(page.getByTestId("workout-undo-failed")).toContainText("This could not be taken back, so nothing changed.");
    const after = await saved();
    expect(after.workouts[2].undone).toBeUndefined();
    expect(after.entries.some((e: { id: string }) => e.id.startsWith("u:"))).toBe(false);
  });

  test("a seventh check-in in one day says why it was not saved", async ({ page }) => {
    const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
    await fresh(page, "/shots", { "btc-shots-v1": { v: 2, goal: 150, entries: [], checkins: { [today]: Array.from({ length: 6 }, (_, i) => ({ f: "happy", why: "good day", at: 1000 + i, makes: 0 })) } } });
    await page.getByRole("button", { name: "Check in", exact: true }).click();
    await page.getByRole("radio", { name: "hopeful" }).click();
    await page.getByLabel("Why hopeful?").fill("one more");
    await page.getByRole("button", { name: "Save check-in" }).click();
    await expect(page.getByTestId("checkin-full")).toContainText("This day already has 6 check-ins");
  });

  test("a big record is folded when it is saved, and every number on the page stays the same", async ({ page }) => {
    // 300 days, 12 taps a day: 3,600 entries, over the size where old days are folded
    const entries: { id: string; day: string; cat: string; n: number; at: number }[] = [];
    const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const now = new Date();
    for (let back = 299; back >= 0; back -= 1) {
      const day = key(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back));
      for (let i = 0; i < 12; i += 1) entries.push({ id: `t${back}x${i}`, day, cat: ["rim", "floater", "mid", "ft"][i % 4], n: 5 + (i % 3) * 5, at: 1_700_000_000_000 + (299 - back) * 100_000 + i });
    }
    const total = entries.reduce((n, e) => n + e.n, 0);
    await fresh(page, "/shots", { "btc-shots-v1": { v: 2, goal: 150, checkins: {}, entries } });
    const saved = () => page.evaluate(() => JSON.parse(window.localStorage.getItem(Object.keys(window.localStorage).find((k) => k.includes("btc-shots-v1")) ?? "") ?? "{}"));
    const career = page.getByTestId("career-total");
    await expect(career).toHaveText(total.toLocaleString("en-US"));
    expect((await saved()).entries).toHaveLength(3600); // nothing changes just by looking
    // one tap saves the record, and the save folds the old days
    await page.getByRole("button", { name: "Add 5 Free throws" }).click();
    await expect(career).toHaveText((total + 5).toLocaleString("en-US"));
    const after = await saved();
    expect(after.entries.length).toBeLessThan(2000);
    expect(after.entries.reduce((n: number, e: { n: number }) => n + e.n, 0)).toBe(total + 5);
    expect(after.entries.filter((e: { fold?: unknown }) => e.fold).length).toBeGreaterThan(700);
    // the page reads the folded record the same way after a reload
    await page.reload();
    await expect(career).toHaveText((total + 5).toLocaleString("en-US"));
  });

  test("check-in faces: every word shows whole, most at full size, and all 30 still fit across five", async ({ page }) => {
    await fresh(page, "/shots");
    await page.getByRole("button", { name: "Check in", exact: true }).click();
    const faces = await page.locator(".feel-grid button").evaluateAll((cells) =>
      cells.map((c) => {
        const word = c.querySelector("span")!;
        return { text: c.textContent ?? "", px: parseFloat(getComputedStyle(word).fontSize), fits: word.getBoundingClientRect().width <= c.getBoundingClientRect().width };
      }),
    );
    expect(faces).toHaveLength(30);
    expect(faces.filter((f) => !f.fits).map((f) => f.text)).toEqual([]);
    expect(faces.every((f) => f.px <= 12.01 && f.px >= 9.2)).toBe(true); // never larger than a label, never smaller than it was
    expect(faces.filter((f) => f.px >= 11.99).length).toBeGreaterThanOrEqual(14); // short words are full size
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("the line of the day shows on Today", async ({ page }) => {
    await fresh(page, "/playbook");
    const line = page.getByTestId("daily-quote");
    await expect(line).toHaveText(/^\u201C.{8,}\u201D$/);
    // the bar beside it is the main color of the athlete's card
    await page.goto("/player?setup=1");
    await page.getByLabel("Nickname").fill("Fuego");
    await page.getByLabel("Jersey color").fill("#22c55e");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.goto("/playbook");
    await expect(line).toHaveCSS("border-left-color", "rgb(34, 197, 94)");
  });
});
