import { expect, test } from "@playwright/test";
import { allStars, expectOnScreen, fresh, reads } from "./helpers";

test.describe("IQ Game", () => {
  test("starting a level puts the question and every answer on one screen", async ({ page }) => {
    await fresh(page, "/iq");
    await page.getByRole("button", { name: /Start the game/ }).click();
    await expect(page.locator("#quiz").getByText(/streak/)).toBeVisible();
    await page.waitForTimeout(900);
    await expectOnScreen(page, page.locator("#quiz button:not([disabled])").filter({ hasNotText: /Levels/i }), "answer");
  });

  test("starting from the bottom of the level list still lands on the question", async ({ page }) => {
    await fresh(page, "/iq", allStars);
    const last = page.locator("#quiz button").filter({ hasText: "Hall of Fame" });
    await last.scrollIntoViewIfNeeded();
    await last.click();
    await page.waitForTimeout(900);
    await expectOnScreen(page, page.locator("#quiz button:not([disabled])").filter({ hasNotText: /Levels/i }), "answer");
  });

  test("an answer is saved once, with the term it tested", async ({ page }) => {
    await fresh(page, "/iq");
    await page.getByRole("button", { name: /Start the game/ }).click();
    await page.waitForTimeout(900);
    const first = page.locator("#quiz button:not([disabled])").filter({ hasNotText: /Levels/i }).first();
    await first.click();
    await first.click({ force: true }).catch(() => {}); // a second tap must not score twice
    await page.waitForTimeout(400);
    const saved = await reads(page);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ game: "iq", kind: "assessment", format: "vocab" });
    expect((saved[0].concepts as string[]).length).toBe(1);
  });

  test("Today's Training starts from a link and asks what is due", async ({ page }) => {
    const now = Date.now();
    const due = { box: 0, total: 2, correct: 0, lastAt: now - 86_400_000, dueAt: now - 86_400_000 };
    await fresh(page, "/iq?train=5", { "btc-mastery-v1": { v: 1, migrated: true, concepts: { ice: due, drop: due } } });
    await expect(page.locator("#quiz").getByText(/streak/)).toBeVisible(); // a question is up
    await expect(page.getByText("Climb the depth chart.")).toHaveCount(0); // and the level list is gone
  });
});

test.describe("Film Room", () => {
  test("the play and all three choices are on one screen, lettered A B C", async ({ page }) => {
    await fresh(page, "/iq", allStars);
    const room = page.locator("#quiz button").filter({ hasText: "Film Room" }).last(); // the level card, not the Keep playing button
    await room.scrollIntoViewIfNeeded();
    await room.click();
    await page.waitForTimeout(900);
    const choices = page.locator("#quiz .read-fit ~ div button, #quiz div.grid-cols-3 > button");
    await expect(choices).toHaveCount(3);
    await expectOnScreen(page, choices, "choice");
    await expectOnScreen(page, page.locator(".read-fit"), "court");
    // a number on the court means a player, so a choice is never numbered
    await expect(choices.locator("span").first()).toHaveText("A");
    expect(await choices.locator("span:first-child").allInnerTexts()).toEqual(["A", "B", "C"]);
  });
});
