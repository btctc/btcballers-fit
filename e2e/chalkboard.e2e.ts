import { expect, test } from "@playwright/test";
import { expectOnScreen, fresh, reads } from "./helpers";

test.describe("5 on 5", () => {
  test("the tabs are the four real kinds of play, with no ATO tab", async ({ page }) => {
    await fresh(page, "/chalkboard");
    await expect(page.locator("#plays").getByRole("tab")).toHaveText([/Half court/, /Early offense/, /BLOB/, /Coverages/]);
  });

  test("a test read freezes with the court and every answer on one screen", async ({ page }) => {
    await fresh(page, "/chalkboard", { "btc-clock-mode-v1": "study" });
    const plays = page.locator("#plays");
    await plays.getByRole("button", { name: /Start the game/ }).click();
    await plays.getByRole("button", { name: /Step 2/ }).first().click();
    await expect(plays.getByText("What is open?")).toBeVisible({ timeout: 40_000 });
    await page.waitForTimeout(700);
    await expectOnScreen(page, plays.locator("button.border-2:not([disabled])"), "answer");
    await expectOnScreen(page, plays.locator("figure"), "court");
  });

  test("the clock runs out, counts as a miss, and is saved as timed out", async ({ page }) => {
    await fresh(page, "/chalkboard", { "btc-clock-mode-v1": "captain" });
    const plays = page.locator("#plays");
    await plays.getByRole("button", { name: /Start the game/ }).click();
    await plays.getByRole("button", { name: /Step 2/ }).first().click();
    await expect(plays.getByText("What is open?")).toBeVisible({ timeout: 40_000 });
    await expect(plays.getByText(/Out of time/)).toBeVisible({ timeout: 12_000 });
    const saved = await reads(page);
    expect(saved.at(-1)).toMatchObject({ game: "5on5", timedOut: true, correct: false, mode: "captain" });
  });

  test("Study mode never runs out", async ({ page }) => {
    await fresh(page, "/chalkboard", { "btc-clock-mode-v1": "study" });
    const plays = page.locator("#plays");
    await plays.getByRole("button", { name: /Start the game/ }).click();
    await plays.getByRole("button", { name: /Step 2/ }).first().click();
    await expect(plays.getByText("What is open?")).toBeVisible({ timeout: 40_000 });
    await page.waitForTimeout(7_000);
    await expect(plays.getByText(/Out of time/)).toHaveCount(0);
  });
});
