import { expect, test } from "@playwright/test";
import { expectOnScreen, fresh } from "./helpers";

const saved = (page: import("@playwright/test").Page) => page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-shots-v1") ?? "null"));
const road = (mid: number) => ({ "btc-shots-v1": { v: 1, goal: 250, sets: [], checkins: {}, days: { "2026-01-05": { mid } } } });

test.describe("Shot tracker", () => {
  test("Today leads to it, and a new athlete sees zeros, not made-up numbers", async ({ page }) => {
    await fresh(page, "/playbook");
    await page.getByRole("link", { name: /Log makes/ }).click();
    await expect(page).toHaveURL(/\/shots$/);
    await expect(page.getByRole("heading", { level: 1, name: "Makes." })).toBeVisible();
    await expect(page.getByText("Get your first make on the board today.")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Training" }).locator('[aria-current="page"]')).toHaveText("Today");
  });

  test("the first categories and their buttons are on the first screen, big enough to tap", async ({ page }) => {
    await fresh(page, "/shots");
    const plus = page.getByRole("button", { name: "Add 1 Layups and rim finishes" });
    await expectOnScreen(page, plus, "+1 button");
    const box = await plus.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });

  test("makes add up, save, undo, and survive a reload", async ({ page }) => {
    await fresh(page, "/shots");
    await page.getByRole("button", { name: "Add 1 Mid-range" }).click();
    await page.getByRole("button", { name: "Add 10 Mid-range" }).click();
    await page.getByRole("button", { name: "Add 5 Free throws" }).click();
    await expect(page.getByText("16", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: /^Undo/ }).click(); // takes back the +5
    await page.reload();
    const s = await saved(page);
    const day = Object.values(s.days)[0] as Record<string, number>;
    expect(day.mid).toBe(11);
    expect(day.ft ?? 0).toBe(0);
    await expect(page.getByText("239 more to hit today's goal.")).toBeVisible();
  });

  test("threes stay locked until 5,000 mid-range and free throw makes, and layups do not count", async ({ page }) => {
    await fresh(page, "/shots", road(4999));
    await expect(page.getByText("1 more mid-range and free throw makes to unlock threes.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add 1 Three-pointers" })).toHaveCount(0);
    await page.getByRole("button", { name: "Add 10 Layups and rim finishes" }).click();
    await expect(page.getByRole("button", { name: "Add 1 Three-pointers" })).toHaveCount(0); // still locked
    await page.getByRole("button", { name: "Add 1 Free throws" }).click();
    await expect(page.getByText(/Threes unlocked\. 5,000 mid-range and free throw makes/)).toBeVisible();
    await page.getByRole("button", { name: "Add 1 Three-pointers" }).click();
    const s = await saved(page);
    expect(Object.values(s.days).some((d) => (d as Record<string, number>).three === 1)).toBe(true);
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
    expect(s.days["2026-10-02"].mid).toBe(75);
    expect(s.days["2026-10-01"]).toEqual({ mid: 120, ft: 40 });
  });

  test("makes are part of the progress backup file", async ({ page }) => {
    await fresh(page, "/progress", road(60));
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup file" }).click()]);
    const text = (await import("node:fs")).readFileSync((await download.path())!, "utf8");
    expect(JSON.parse(text).shots.days["2026-01-05"].mid).toBe(60);
    await fresh(page, "/progress");
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText(/Backup loaded/)).toBeVisible();
    expect((await saved(page)).days["2026-01-05"].mid).toBe(60);
  });
});
