import { expect, test } from "@playwright/test";
import { expectOnScreen, fresh, reads } from "./helpers";

test.describe("Pick and Roll Lab", () => {
  test("the freeze shows the court, the shot clock and all eight written choices on one screen", async ({ page }) => {
    await fresh(page, "/lab");
    await page.getByRole("button", { name: /Start the lab/ }).click();
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(600);
    const choices = page.locator(".answer-pulse .grid button");
    await expect(choices).toHaveCount(8); // Rescreen was added 2026-11-30
    await expectOnScreen(page, choices, "choice");
    await expectOnScreen(page, page.locator("figure svg").first(), "court");
    // a new athlete gets the 30 second shot clock
    expect(Number(await page.getByRole("timer").innerText())).toBeGreaterThan(24);
  });

  test("tapping the court works, a second choice is a replay, and progress survives a reload", async ({ page }) => {
    await fresh(page, "/lab", { "btc-clock-mode-v1": "study" });
    await page.getByRole("button", { name: /Start the lab/ }).click();
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(500);
    await page.locator("[aria-label='Pass to 2 in the corner']").click();
    await expect(page.getByRole("button", { name: /Try a different choice/ })).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /Try a different choice/ }).click();
    await page.locator(".answer-pulse button", { hasText: "Drive to the rim" }).click();
    await expect(page.getByRole("button", { name: /Next coverage/ })).toBeVisible({ timeout: 15_000 });
    const saved = await reads(page);
    expect(saved.map((r) => r.kind)).toEqual(["assessment", "replay"]);
    expect(saved[0]).toMatchObject({ game: "lab", action: "corner" });
    expect(typeof saved[0].grade).toBe("string"); // all five grades are kept, not right or wrong
    await page.reload();
    expect(await reads(page)).toHaveLength(2);
  });

  test("the choices can be reached and chosen with the keyboard", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboards are a laptop thing");
    await fresh(page, "/lab", { "btc-clock-mode-v1": "study" });
    await page.getByRole("button", { name: /Start the lab/ }).click();
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: "Shoot", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/You chose: Shoot/)).toBeVisible();
  });

  test("the play waits about 3 seconds so the athlete can read the floor first", async ({ page }) => {
    await fresh(page, "/lab");
    await page.getByRole("button", { name: /Start the lab/ }).click();
    const began = Date.now();
    await expect(page.getByText(/Read the floor\. The play starts in [123]/)).toBeVisible();
    const one = page.locator('[data-actor="1"], [data-id="1"]').first();
    const before = (await one.count()) ? await one.boundingBox() : null;
    await page.waitForTimeout(2000);
    if (before) expect((await one.boundingBox())!.x).toBeCloseTo(before.x, 0); // nobody has moved yet
    await expect(page.getByText("Watch the defense")).toBeVisible({ timeout: 4000 });
    expect(Date.now() - began).toBeGreaterThan(2500);
  });
});
