import { expect, test, type Page } from "@playwright/test";
import { expectOnScreen, fresh, reads } from "./helpers";

const route = "/lab/3v3/opponent";
const game = (page: Page) => page.getByTestId("opponent-game");
const choices = (page: Page) => game(page).getByRole("group", { name: "Choose your move" }).getByRole("button");
const rankKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes("btc-3on3-rank-v1:")));

async function sixPossessions(page: Page) {
  for (let turn = 0; turn < 6; turn++) {
    const side = turn % 2 ? "Defense" : "Offense";
    const intro = game(page).locator("figure").getByRole("status");
    await expect(intro).toContainText(side);
    await expectOnScreen(page, intro, "possession assignment");
    await expectOnScreen(page, game(page).getByRole("button", { name: "Start play" }), "start play");
    await game(page).getByRole("button", { name: "Start play" }).click();
    await expect(choices(page)).toHaveCount(2);
    await expect(game(page).getByLabel("Score", { exact: true }).getByText(side)).toBeVisible();
    await expectOnScreen(page, choices(page), "both opponent-game options");
    await expectOnScreen(page, game(page).locator("figure > svg"), "opponent-game court");
    await choices(page).first().click();
    const next = game(page).getByRole("button", { name: /Next possession|See final score/ });
    await expect(next).toBeVisible();
    if (turn === 0) {
      const score = await game(page).getByLabel("Score", { exact: true }).textContent();
      await game(page).getByRole("button", { name: "Replay" }).click();
      await expect(next).toBeVisible();
      await expect(game(page).getByLabel("Score", { exact: true })).toHaveText(score!);
    }
    await next.click();
  }
  await expect(game(page).getByRole("heading", { name: /You win|CPU wins|Draw/ })).toBeVisible();
  await expect(game(page).getByRole("listitem")).toHaveCount(6);
}

test("practice plays both sides at Elite and leaves ranking and mastery alone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/lab");
  await page.getByRole("link", { name: /3 on 3 vs. CPU/ }).click();
  await game(page).getByRole("button", { name: "Practice", exact: true }).click();
  await game(page).getByRole("button", { name: "Elite", exact: true }).click();
  await game(page).getByRole("button", { name: /3 Spacer/ }).click();
  await game(page).getByRole("button", { name: /X3 Help/ }).click();
  await game(page).getByRole("button", { name: "Start practice match" }).click();
  await expect(game(page).getByText("CPU · Elite")).toBeVisible();
  await sixPossessions(page);
  expect(await rankKeys(page)).toEqual([]);
  expect(await reads(page)).toEqual([]);
});

test("ranked score survives reload and belongs only to the athlete who played", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const registry = { v: 1, active: "main", profiles: [{ id: "main", name: "Player 1" }, { id: "jay64", name: "Jay" }] };
  await fresh(page, route, { "btc-profiles-v1": registry });
  await game(page).getByRole("button", { name: "Start ranked match" }).click();
  await expect(game(page).getByText("CPU · Rookie")).toBeVisible();
  await sixPossessions(page);
  expect(await rankKeys(page)).toHaveLength(1);
  await page.reload();
  await expect(game(page).getByRole("list", { name: "Recent ranked matches" }).getByRole("listitem")).toHaveCount(1);

  await page.evaluate((registry) => localStorage.setItem("btc-profiles-v1", JSON.stringify({ ...registry, active: "jay64" })), registry);
  await page.reload();
  await expect(game(page).getByLabel("Your local rank").getByRole("heading")).toHaveText("Rookie 900");
  await expect(game(page).getByRole("list", { name: "Recent ranked matches" })).toHaveCount(0);
  expect(await rankKeys(page)).toHaveLength(1);
});

for (const viewport of [{ width: 768, height: 1024 }, { width: 667, height: 375 }, { width: 568, height: 320 }]) {
  test(`keeps the court and controls in view at ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, route);
    await game(page).getByRole("button", { name: "Start ranked match" }).click();
    await expectOnScreen(page, game(page).locator("figure").getByRole("status"), "possession assignment");
    await expectOnScreen(page, game(page).getByRole("button", { name: "Start play" }), "start play");
    await game(page).getByRole("button", { name: "Start play" }).click();
    await expect(choices(page)).toHaveCount(2);
    await expectOnScreen(page, game(page).locator("figure > svg"), "opponent-game court");
    await expectOnScreen(page, choices(page), "both opponent-game options");
  });
}


test("holds the opening frame under the assignment cue and uses the site's display font", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const startTime = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time: startTime });
  await fresh(page, route);
  await page.clock.pauseAt(new Date(startTime.getTime() + 60_000));
  const match = game(page);
  await match.getByRole("button", { name: "Start ranked match" }).click();
  const cue = match.locator("figure").getByRole("status");
  const ball = match.locator("figure g:has(> circle.ball-pulse)");
  await expect(cue).toContainText("Offense");
  await expect(ball).toHaveAttribute("transform", /translate/);
  const start = await ball.getAttribute("transform");
  const cueFont = await cue.locator("strong").evaluate((element) => getComputedStyle(element).fontFamily);
  const titleFont = await match.getByRole("heading", { name: "Play vs. CPU" }).evaluate((element) => getComputedStyle(element).fontFamily);
  expect(cueFont).toBe(titleFont);

  await page.clock.runFor(1600);
  await expect(cue).toBeVisible();
  await expect(ball).toHaveAttribute("transform", start!);
  await expect(choices(page)).toHaveCount(0);
  await page.clock.runFor(200);
  await expect(cue).toHaveCount(0);
  await expect(match.getByRole("heading", { name: "Watch the action" })).toBeVisible();
  await page.clock.runFor(3000);
  await expect(choices(page)).toHaveCount(2);
});
