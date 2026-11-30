import { expect, test } from "@playwright/test";
import { fresh } from "./helpers";

test.describe("getting around", () => {
  test("the Playbook page links to every part", async ({ page }) => {
    await page.goto("/playbook");
    for (const href of ["/iq", "/chalkboard", "/lab", "/study", "/progress"]) await expect(page.locator(`a[href="${href}"] >> visible=true`).first()).toBeVisible();
  });

  test("an old link to a section of the long page still lands in the right place", async ({ page }) => {
    await page.goto("/playbook#lab");
    await expect(page).toHaveURL(/\/lab$/);
  });

  test("Study hall search finds a term", async ({ page }) => {
    await page.goto("/study");
    await page.getByRole("searchbox").or(page.getByPlaceholder(/search/i)).first().fill("spain");
    await expect(page.getByText(/Spain/).first()).toBeVisible();
  });
});

test.describe("My progress", () => {
  test("a new athlete sees an honest empty page, not made-up numbers", async ({ page }) => {
    await fresh(page, "/progress");
    await expect(page.getByText("Nothing to show yet.")).toBeVisible();
    await expect(page.getByText("%")).toHaveCount(0);
  });

  test("older IQ Game progress is carried over and shows up as due", async ({ page }) => {
    await fresh(page, "/progress", { "btc-playbook-quiz-v1": { stars: {}, xp: 50, bestStreak: 2, terms: { Drop: 2, Ice: 1 } } });
    await expect(page.getByRole("heading", { name: "What to train today" })).toBeVisible();
    await expect(page.getByText("Drop").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Start today's training/ })).toHaveAttribute("href", "/iq?train=10");
    await expect(page.getByText(/0\s*Mastered/)).toBeVisible(); // two right answers long ago is not mastery
  });
});
