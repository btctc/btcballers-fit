import { expect, test } from "@playwright/test";
import { fresh } from "./helpers";

test("a fresh player can find and play Film Room possessions without unlocking a level", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/play");
  await page.getByRole("link", { name: /Film Room/ }).click();
  await expect(page).toHaveURL(/\/film-room$/);
  const library = page.getByTestId("film-plays");
  await expect(library.getByRole("link")).toHaveCount(49);
  await page.getByRole("button", { name: "Coverages" }).click();
  await expect(library.getByRole("link", { name: /Side Pick and Roll/ })).toBeVisible();
  await expect(library.getByRole("link", { name: /Hammer/ })).toHaveCount(0);
  await page.getByRole("button", { name: "All plays" }).click();
  await page.getByRole("searchbox").fill("hammer");
  await expect(library.getByRole("link")).toHaveCount(1);
  await library.getByRole("link", { name: /Hammer/ }).click();
  await expect(page.getByRole("heading", { name: "Hammer", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Back to Film Room" }).click();
  await library.getByRole("link", { name: /Iverson Curl/ }).click(); // no play is featured: Iverson Curl opens from the library like the rest
  const drill = page.getByTestId("decision-drill");
  await expect(drill.getByRole("group", { name: "Offense" }).getByRole("button")).toHaveCount(5);
  await expect(drill.getByRole("group", { name: "Defense" }).getByRole("button")).toHaveCount(5);
  await drill.getByRole("button", { name: /Cutter/ }).first().click();
  await drill.getByRole("button", { name: "Start as 2" }).click();
  await expect(drill.getByRole("group", { name: "Choose your read" }).getByRole("button")).toHaveCount(2);
});

test("the classic Film Room opens directly with a fresh save", async ({ page }) => {
  await fresh(page, "/iq?room=film");
  await expect(page.getByText(/Film Room ·/).first()).toBeVisible();
});

// Coach T, 2026-12-10: a branch that ends in a basket names its shooter, and the ball goes in.
// Motion is off here, so each check is of the final state: the ball in the rim, or in a player's hands.
const made = (page: import("@playwright/test").Page) => page.getByTestId("decision-drill").getByTestId("made-shot");
const start = async (page: import("@playwright/test").Page, play: string, seat: string) => {
  await page.goto(`/film-room/${play}`);
  const drill = page.getByTestId("decision-drill");
  await drill.getByRole("button", { name: new RegExp(`^${seat}`) }).first().click();
  await drill.getByRole("button", { name: `Start as ${seat}` }).click();
  return { drill, choices: drill.getByRole("group", { name: "Choose your read" }).getByRole("button") };
};

test("Hammer: the baseline pass ends in a made corner three, and replaying it adds no credit", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { drill, choices } = await start(page, "hammer", "2");
  await expect(made(page)).toHaveAttribute("opacity", "0"); // nothing has been shot yet
  await choices.filter({ hasText: "Baseline pass to 3 in the corner" }).click();
  await expect(drill.getByText(/^Read won · /)).toBeVisible();
  await expect(drill.getByRole("heading", { name: "Corner three" })).toBeVisible();
  await expect(made(page)).toHaveAttribute("opacity", "0.55"); // the rim is lit
  await expect(made(page)).toHaveAttribute("data-shooter-scored", "for");
  await expect(drill.getByLabel("1 of 1 reads won")).toHaveCount(1); // the score bar is hidden on a phone while a read is up
  for (let k = 0; k < 2; k += 1) {
    await drill.getByRole("button", { name: "Replay choice" }).click();
    await expect(drill.getByRole("button", { name: "Replay choice" })).toBeVisible();
    await expect(made(page)).toHaveAttribute("opacity", "0.55"); // the same final state after a replay
    await expect(drill.getByLabel("1 of 1 reads won")).toHaveCount(1); // and the same score
  }
  await drill.getByRole("button", { name: "Next read" }).click();
  await choices.filter({ hasText: "Shoot over X5" }).click(); // a wrong read: nobody scores
  await expect(drill.getByText(/^Review this read · /)).toBeVisible();
  await expect(made(page)).toHaveAttribute("opacity", "0");
  await expect(drill.getByLabel("1 of 2 reads won")).toHaveCount(1);
});

test("Iverson Curl: 5's step-up screen is a right read with its feedback and no made shot", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { drill, choices } = await start(page, "iverson-curl", "5");
  // the step-up screen is 5's fifth read, so it comes in his second round
  for (let k = 0; k < 3; k += 1) {
    await choices.first().click();
    await drill.getByRole("button", { name: /Next read|See recap/ }).click();
  }
  await drill.getByRole("button", { name: "Play again" }).click();
  await drill.getByRole("button", { name: "Start as 5" }).click();
  await choices.first().click();
  await drill.getByRole("button", { name: "Next read" }).click();
  await choices.filter({ hasText: "Step up and screen for 1" }).click();
  await expect(drill.getByText(/^Read won · /)).toBeVisible(); // the right-read feedback is all there
  await expect(drill.getByRole("heading", { name: "1 comes off to the open side" })).toBeVisible();
  await expect(drill.getByText("Plant on X1's right side.", { exact: false }).first()).toBeVisible();
  await expect(made(page)).toHaveAttribute("opacity", "0"); // the possession is still live: no ball goes in
});

test("on defense: a right read lights nothing, and a wrong read that gives up a basket lights the rim white", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { drill, choices } = await start(page, "hammer", "X3");
  await choices.filter({ hasText: "See the ball and your player, and stay connected" }).click();
  await expect(drill.getByText(/^Read won · /)).toBeVisible();
  await expect(made(page)).toHaveAttribute("opacity", "0");
  await expect(drill.getByTestId("gave-up")).toHaveCount(0);
  await drill.getByRole("button", { name: "Next read" }).click();
  await choices.filter({ hasText: "Stop and watch the pass" }).click();
  await expect(drill.getByText(/^Review this read · /)).toBeVisible();
  await expect(drill.getByRole("heading", { name: "Open corner three" })).toBeVisible();
  await expect(drill.getByTestId("gave-up")).toHaveText("You gave up a basket. 3 scores."); // the feedback says what the defense gave up
  await expect(made(page)).toHaveAttribute("opacity", "0.55");
  await expect(made(page)).toHaveAttribute("data-shooter-scored", "against");
});
