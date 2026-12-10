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

  test("a read with fewer steps does not break the page when a longer one was just on its last step", async ({ page }) => {
    // Coach T hit this on Flex, 2026-12-01: the page said it could not load. Hammer has a 4 step
    // play and two 3 step reads. With the shuffle pinned, the first test read is a 3 step one.
    await page.addInitScript(() => {
      Math.random = () => 0;
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await fresh(page, "/chalkboard", { "btc-clock-mode-v1": "study" });
    const plays = page.locator("#plays");
    await plays.getByRole("button", { name: /Start the game/ }).click();
    await plays.locator("button[aria-pressed]", { hasText: /Hammer$/ }).click();
    await plays.getByRole("button", { name: /Step 1/ }).click();
    const nextStep = plays.getByRole("button", { name: "Next step" });
    for (let i = 0; i < 6 && (await nextStep.isEnabled()); i++) await nextStep.click();
    await expect(nextStep).toBeDisabled(); // the play is on its last step
    await plays.getByRole("button", { name: /Step 2/ }).first().click();
    await expect(plays.getByText("What is open?")).toBeVisible({ timeout: 40_000 });
    await expect(page.getByText(/This page couldn/)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("after an answer the athlete can look back at the freeze, and looking back saves nothing", async ({ page }) => {
    await fresh(page, "/chalkboard", { "btc-clock-mode-v1": "study" });
    const plays = page.locator("#plays");
    await plays.getByRole("button", { name: /Start the game/ }).click();
    await plays.getByRole("button", { name: /Step 2/ }).first().click();
    await expect(plays.getByText("What is open?")).toBeVisible({ timeout: 40_000 });
    await plays.locator("button.border-2:not([disabled])").first().click();
    const marks = page.locator("[data-open-marks] circle");
    await expect(marks).toHaveCount(0);
    await plays.getByRole("button", { name: "What the defense showed" }).click();
    await expect(plays.getByText(/On the court: the freeze/)).toBeVisible();
    await expect(marks).toHaveCount(1); // one player is open at a freeze
    await plays.getByRole("button", { name: "Replay the read" }).click();
    await expect(marks).toHaveCount(0);
    await page.waitForTimeout(1500);
    const saved = await reads(page);
    expect(saved.filter((r) => r.game === "5on5")).toHaveLength(1);
    // the next read starts clean
    await plays.getByRole("button", { name: "What the defense showed" }).click();
    await plays.getByRole("button", { name: /Next read/ }).click();
    await expect(marks).toHaveCount(0);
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

test("Elbow Scissors gives credit for the handoff when X5 backs off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => { Math.random = () => 0; });
  await fresh(page, "/chalkboard", { "btc-clock-mode-v1": "study" });
  const plays = page.locator("#plays");
  await plays.getByRole("button", { name: /Start the game/ }).click();
  await plays.getByRole("button", { name: /Step 2/ }).first().click();
  const options = plays.locator("button.border-2:not([disabled])");
  await expect(options).toHaveCount(4);
  await expectOnScreen(page, options, "Chalkboard read options");
  await options.filter({ hasText: "5 dribbles at 4 for a handoff" }).click();
  await expect(plays.getByText("That is the read.")).toBeVisible();
  await expect(plays.getByText(/4 turns the corner and reads X5 again/)).toBeVisible();
  await expect.poll(async () => (await reads(page)).at(-1)).toMatchObject({ game: "5on5", play: "elbow-scissors", read: "1", correct: true });
  await plays.getByRole("button", { name: "What the defense showed" }).click();
  const freeze = await plays.locator('svg [data-player="4"]').getAttribute("transform");
  expect(freeze).toMatch(/452[.,0 ]+318/);
  await plays.getByRole("button", { name: "Replay the read" }).click();
  await expect(plays.locator('svg [data-player="4"]')).not.toHaveAttribute("transform", freeze!);
  expect((await reads(page)).filter((r) => r.game === "5on5")).toHaveLength(1);
});

// Coach T, 2026-12-10: in Post Splits, 2 sets the screen and then cuts to the rim. It is not
// called a slip. The Chalkboard and the Film Room say the same thing.
test("Post Splits calls the screener's branch Cut to the rim, on the Chalkboard and in the Film Room", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/chalkboard");
  const plays = page.locator("#plays");
  await plays.getByRole("button", { name: /Post Splits/ }).first().click();
  const card = plays.getByRole("button", { name: /Both defenders go with the cutter/ });
  await expect(card).toContainText("Cut to the rim");
  await expect(plays.getByText(/slips/i)).toHaveCount(0);
  await card.click();
  await expect(plays.getByText("2 sets the screen, then cuts to the rim when both defenders follow 1. 5 passes to 2 for the layup.")).toBeVisible();

  await page.goto("/film-room/post-splits");
  const drill = page.getByTestId("decision-drill");
  await drill.getByRole("group", { name: "Offense" }).getByRole("button", { name: /^2/ }).click();
  await drill.getByRole("button", { name: "Start as 2" }).click();
  const choices = drill.getByRole("group", { name: "Choose your read" }).getByRole("button");
  await expect(choices.filter({ hasText: "Cut to the rim" })).toHaveCount(1);
  await expect(drill.getByText(/slip/i)).toHaveCount(0);
  await choices.filter({ hasText: "Cut to the rim" }).click();
  await expect(drill.locator("p[data-won='true']")).toContainText("Read won");
  await expect(drill.getByText(/slip/i)).toHaveCount(0);
});

// Coach T, 2026-12-10: no play is practice only. A read on one of the sixteen newest plays is
// saved like any other read, with no note saying it does not count.
test("a read on Spread Pick and Roll counts: no Practice only note, and it is not saved as a replay", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/chalkboard", { "btc-clock-mode-v1": "study" });
  const plays = page.locator("#plays");
  await plays.getByRole("button", { name: /Spread Pick and Roll/ }).first().click();
  await plays.getByRole("button", { name: /Step 2/ }).first().click();
  await expect(plays.getByText("What is open?")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId("practice-only")).toHaveCount(0);
  await expect(plays.getByText(/Practice only/)).toHaveCount(0);
  await plays.locator("button.border-2:not([disabled])").first().click();
  await expect.poll(async () => (await reads(page)).at(-1)).toMatchObject({ game: "5on5", play: "spread-pnr" });
  expect(((await reads(page)).at(-1) as { kind?: string }).kind).toBe("assessment"); // a first answer that counts, the same as any other play. Before, it was saved as "replay".
});
