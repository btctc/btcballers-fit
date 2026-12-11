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
    await expect(choices(page)).toHaveCount(turn % 2 ? 3 : 2);
    await expect(game(page).getByLabel("Score", { exact: true }).getByText(side)).toBeVisible();
    await expectOnScreen(page, choices(page), "all opponent-game options");
    await expectOnScreen(page, game(page).locator("figure > svg"), "opponent-game court");
    await chooseFirstRead(page);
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

async function chooseFirstRead(page: Page) {
  await choices(page).first().click();
  const match = game(page);
  await expect(match).toHaveAttribute("data-phase", /^(feedback|follow-up)$/);
  if (await match.getAttribute("data-phase") === "follow-up") {
    await expect(choices(page)).toHaveCount(3);
    await expectOnScreen(page, choices(page), "follow-up choices");
    await expectOnScreen(page, match.locator("figure > svg"), "follow-up court");
    await choices(page).first().click();
  }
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
    // Open with the baseline action so this always tests three choices on both sides.
    await setSeed(page, 8);
    await fresh(page, route);
    await game(page).getByRole("button", { name: "Start ranked match" }).click();
    for (let turn = 0; turn < 2; turn++) {
      await expectOnScreen(page, game(page).locator("figure").getByRole("status"), "possession assignment");
      await expectOnScreen(page, game(page).getByRole("button", { name: "Start play" }), "start play");
      await game(page).getByRole("button", { name: "Start play" }).click();
      await expect(choices(page)).toHaveCount(turn + 2);
      await expectOnScreen(page, game(page).locator("figure > svg"), "opponent-game court");
      await expectOnScreen(page, choices(page), "all opponent-game options");
      if (!turn) {
        await chooseFirstRead(page);
        await game(page).getByRole("button", { name: "Next possession" }).click();
      }
    }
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

  await page.clock.runFor(2400);
  await expect(cue).toBeVisible();
  await expect(ball).toHaveAttribute("transform", start!);
  await expect(choices(page)).toHaveCount(0);
  await page.clock.runFor(100);
  await expect(cue).toHaveCount(0);
  await expect(match.getByRole("heading", { name: "Watch the action" })).toBeVisible();
  await page.clock.runFor(3000);
  await expect(choices(page)).toHaveCount(2);
});


async function setSeed(page: Page, seed: number) {
  await page.addInitScript((value) => {
    const random = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto, "getRandomValues", {
      value: (array: Uint8Array | Uint32Array) => {
        if (array instanceof Uint32Array && array.length === 1) {
          array[0] = value;
          return array;
        }
        return random(array);
      },
    });
  }, seed);
}

async function seededMatch(page: Page, seed: number) {
  await setSeed(page, seed);
  await fresh(page, route, {
    "btc-profiles-v1": { v: 1, active: "main", profiles: [{ id: "main", name: "Player 1", look: { c1: "#9F6CFF" } }] },
  });
  const match = game(page);
  await match.getByRole("button", { name: "Start ranked match" }).click();
  await match.getByRole("button", { name: "Start play" }).click();
  return match;
}

test("the drop pull-up keeps its read credit through a miss and the big wins the direct drive", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const match = await seededMatch(page, 0);
  await match.getByRole("button", { name: "Take the balanced pull-up", exact: true }).click();
  const feedback = match.getByLabel("Possession controls").getByRole("status");
  await expect(feedback).toContainText("Correct read");
  await expect(feedback).toContainText("Missed shot");
  await expect(match.getByText("BUCKET", { exact: true })).toHaveCount(0);

  // The same drop picture and same seed. Change only the read.
  await page.reload();
  await match.getByRole("button", { name: "Start ranked match" }).click();
  await match.getByRole("button", { name: "Start play" }).click();
  await match.getByRole("button", { name: "Drive straight into X2", exact: true }).click();
  await expect(feedback).toContainText("Missed read");
  await expect(match.getByRole("heading", { name: "Rim protected" })).toBeVisible();
});

test("a make flashes the jersey color without covering the next-possession control", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const match = await seededMatch(page, 20);
  await match.getByRole("button", { name: "Take the balanced pull-up", exact: true }).click();
  const banner = match.getByText("BUCKET", { exact: true });
  await expect(banner).toBeVisible();
  await expect(banner).toHaveCSS("color", "rgb(159, 108, 255)");
  await expect(banner.locator("..")).toHaveCSS("opacity", "1");
  await expectOnScreen(page, banner, "bucket callout");
  const next = match.getByRole("button", { name: "Next possession", exact: true });
  await expectOnScreen(page, next, "next possession after score");
});

test("the missed handoff read leaves the score unchanged and never shows BUCKET", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const match = await seededMatch(page, 45);
  const score = match.getByLabel("Score", { exact: true });
  const priorScore = await score.textContent();
  await match.getByRole("button", { name: "Loop wide around the ball", exact: true }).click();
  const controls = match.getByLabel("Possession controls");
  await expect(controls.getByRole("heading", { name: "Defender recovers" })).toBeVisible();
  await expect(controls.getByRole("status")).toContainText("Missed read");
  await expect(controls.getByRole("status")).toContainText(/Missed shot · X[123] rebounds/);
  await expect(controls.getByText(/Next time Take it outside and turn downhill/)).toBeVisible();
  await expect(score).toHaveText(priorScore!);
  await expect(match.getByText("BUCKET", { exact: true })).toHaveCount(0);

  await match.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(match.getByRole("button", { name: "Next possession", exact: true })).toBeVisible();
  await expect(score).toHaveText(priorScore!);
  await expect(match.getByText("BUCKET", { exact: true })).toHaveCount(0);
});

test("the handoff defender can see why each of the three choices works or fails", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const match = await seededMatch(page, 0);
  const options = [
    { label: "Stay low in the paint", verdict: "Missed read", result: "Open catch" },
    { label: "Fly past the shooter", verdict: "Missed read", result: "1 drives past you" },
    { label: "Close to the catch, hands up", verdict: "Correct read", result: "Catch contested" },
  ];
  for (const [index, option] of options.entries()) {
    if (index) {
      await page.reload();
      await match.getByRole("button", { name: "Start ranked match" }).click();
      await match.getByRole("button", { name: "Start play" }).click();
    }
    await match.getByRole("button", { name: "Take the balanced pull-up", exact: true }).click();
    await match.getByRole("button", { name: "Next possession", exact: true }).click();
    await match.getByRole("button", { name: "Start play" }).click();
    await expect(choices(page)).toHaveCount(3);
    await match.getByRole("button", { name: option.label, exact: true }).click();
    await expect(match.getByLabel("Possession controls").getByRole("status")).toContainText(option.verdict);
    await expect(match.getByRole("heading", { name: option.result })).toBeVisible();
    if (option.verdict === "Missed read") {
      await expect(match.getByLabel("Possession controls").getByText(/Next time Close to the catch, hands up/)).toBeVisible();
    }
  }
  await expect(match.getByLabel("Possession controls").getByRole("status")).toContainText(/Defensive rebound · X[123]/);
});


test("a baseline drive exposes a second live read before the possession scores", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const match = await seededMatch(page, 8);
  await match.getByRole("button", { name: "Turn the corner on the baseline", exact: true }).click();
  await expect(match.getByRole("heading", { name: "X2 stepped to you. What’s open?" })).toBeVisible();
  await expect(choices(page)).toHaveCount(3);
  await expectOnScreen(page, choices(page), "follow-up choices");
  await expectOnScreen(page, match.locator("figure > svg"), "second read court");
  await expect(match.getByRole("button", { name: "Next possession" })).toHaveCount(0);
  await match.getByRole("button", { name: "Drop it off to 2", exact: true }).click();
  await expect(match.getByLabel("Possession controls").getByRole("status")).toContainText("Correct read");
  const score = await match.getByLabel("Score", { exact: true }).textContent();
  await match.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(match.getByRole("button", { name: "Next possession" })).toBeVisible();
  await expect(match.getByLabel("Score", { exact: true })).toHaveText(score!);
});
