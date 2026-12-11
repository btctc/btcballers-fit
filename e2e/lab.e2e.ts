import { expect, test } from "@playwright/test";
import { expectOnScreen, fresh, reads } from "./helpers";

test.describe("Pick and Roll Lab", () => {
  test("the freeze shows the court, the shot clock and all eight written choices on one screen", async ({ page }) => {
    await fresh(page, "/lab");
    await page.getByRole("button", { name: /Start the lab/ }).click();
    const bar = page.getByTestId("game-bar");
    await expect(bar).toBeVisible();
    await page.waitForTimeout(1200); // the page has settled under the menu
    const before = (await bar.boundingBox())!.height;
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(600);
    // the shot clock comes on in the bar, the bar does not change height, and both are clear of the menu
    expect((await bar.boundingBox())!.height).toBe(before);
    await expectOnScreen(page, bar, "game bar");
    await expectOnScreen(page, bar.getByRole("timer"), "shot clock");
    const choices = page.locator(".answer-pulse .grid button");
    await expect(choices).toHaveCount(8); // Rescreen was added 2026-11-30
    await expectOnScreen(page, choices, "choice");
    await expectOnScreen(page, page.locator("figure svg").first(), "court");
    // Coach T, 2026-12-02: "You" is the athlete's own player, not an orange circle with a number
    await expect(page.locator("figure svg").first().getByTestId("court-you")).toHaveCount(1);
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

  test("after the grade the athlete can look back on the court, and exploring is never scored", async ({ page }) => {
    await fresh(page, "/lab", { "btc-clock-mode-v1": "study" });
    await page.getByRole("button", { name: /Start the lab/ }).click();
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(500);
    // the corner pass is never the best play, so there is always a better one to look at
    await page.locator("[aria-label='Pass to 2 in the corner']").click();
    await expect(page.getByRole("button", { name: /Try a different choice/ })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("You chose: Pass to 2 (corner)")).toBeVisible();
    const marks = page.locator("[data-open-marks] circle");
    await expect(marks).toHaveCount(0);
    // back to the freeze, with what was open marked on the court
    await page.getByRole("button", { name: "What the defense showed" }).click();
    await expect(page.getByText(/On the court: the freeze/)).toBeVisible();
    expect(await marks.count()).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Replay my choice" }).click();
    await expect(page.getByText("On the court: your choice.")).toBeVisible();
    await expect(marks).toHaveCount(0);
    await page.getByRole("button", { name: /Show the best play|Best play:/ }).first().click();
    await expect(page.getByText(/does not change your grade/)).toBeVisible();
    // the grade on screen still belongs to the athlete's own choice
    await expect(page.getByText("You chose: Pass to 2 (corner)")).toBeVisible();
    await page.waitForTimeout(3000);
    expect(await reads(page)).toHaveLength(1); // looking back saved nothing
    // now explore to the best play. It is a replay, and it does not solve the coverage.
    const best = (await page.locator("dt", { hasText: "Best" }).locator("xpath=following-sibling::dd").innerText()).split(", or ")[0];
    await page.getByRole("button", { name: /Try a different choice/ }).click();
    await page.locator(".answer-pulse button", { hasText: best }).first().click();
    await expect(page.getByRole("button", { name: /Next coverage/ })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Optimal", { exact: true })).toBeVisible();
    const saved = await reads(page);
    expect(saved.map((r) => r.kind)).toEqual(["assessment", "replay"]);
    expect(await page.evaluate(() => window.localStorage.getItem("btc-pnr-lab-v1"))).toBeNull();
  });

  test("after every coverage has come up once, the lab stops and shows what happened in real numbers", async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" }); // each step is shown finished, so six coverages go by quickly
    await fresh(page, "/lab", { "btc-clock-mode-v1": "study" });
    await page.getByRole("button", { name: /Start the lab/ }).click();
    for (let i = 0; i < 6; i++) {
      await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
      await expect(page.getByTestId("lab-done")).toHaveCount(0); // not before the last one
      // the corner pass is Acceptable against five coverages and Strong against the Blitz: never the best, never a miss
      await page.locator(".answer-pulse button", { hasText: "Pass to 2 (corner)" }).click();
      await page.getByRole("button", { name: /Next coverage/ }).click();
    }
    const done = page.getByTestId("lab-done");
    await expect(done).toBeVisible();
    await expect(done).toContainText("Every coverage seen.");
    const tile = (k: string) => done.locator("dl > div", { has: page.getByText(k, { exact: true }) }).locator("dd");
    await expect(tile("Best play")).toHaveText("0/6");
    await expect(tile("Missed")).toHaveText("0");
    await expect(tile("Solved")).toHaveText("0/6");
    const count = (grade: string) => done.locator("li", { has: page.getByText(grade, { exact: true }) }).locator("span").last();
    await expect(count("Acceptable")).toHaveText("5");
    await expect(count("Strong")).toHaveText("1");
    await expect(count("Optimal")).toHaveText("0");
    await expect(done.getByText("Run these again")).toHaveCount(0); // nothing was missed
    // the numbers on the screen are the athlete's saved answers, no more and no fewer
    const saved = await reads(page);
    expect(saved).toHaveLength(6);
    expect(saved.every((r) => r.kind === "assessment" && r.action === "corner")).toBe(true);
    expect(new Set(saved.map((r) => r.read)).size).toBe(6);
    // and a new pass starts clean
    await done.getByRole("button", { name: "Run the coverages again" }).click();
    await expect(page.getByTestId("lab-done")).toHaveCount(0);
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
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

// Coach T, 2026-12-10: the lab uses the same made shot. The coverages come in a different order
// each time, so this goes through all six and checks each one against what its result says.
test("Pick and Roll Lab: Shoot ends with the ball in the rim only where the shot was open", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/lab", { "btc-clock-mode-v1": "study" });
  await page.getByRole("button", { name: /Start the lab/ }).click();
  const rim = page.getByTestId("made-shot").first();
  const open = /Open pull-up jumper|A clean look, but 5 was open|Open three behind the screen/;
  let baskets = 0;
  for (let k = 0; k < 6; k += 1) {
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
    await expect(rim).toHaveAttribute("opacity", "0"); // the freeze: nothing shot yet
    await page.locator(".answer-pulse button", { hasText: /^Shoot$/ }).click();
    const next = page.getByRole("button", { name: /Next coverage|See how you did/ });
    await expect(next).toBeVisible({ timeout: 15_000 });
    const scored = open.test(await page.locator("body").innerText());
    await expect(rim).toHaveAttribute("opacity", scored ? "0.55" : "0");
    if (scored) baskets += 1;
    await next.click();
  }
  expect(baskets).toBe(3); // low drop, the in-between drop, and under
});
