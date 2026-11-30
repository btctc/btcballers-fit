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
    await expect(page.getByText("225 to go")).toBeVisible();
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
});
