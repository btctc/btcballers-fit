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

// Coach T, 2026-12-10: a right read on offense ends with the ball going in. A wrong read, or a
// read on defense, does not light the rim.
test("a right read on offense ends with the shot going in, and a defensive read does not", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/film-room/hammer");
  const drill = page.getByTestId("decision-drill");
  const made = drill.locator("figure svg circle[stroke='#6EE7B7']");
  const choices = drill.getByRole("group", { name: "Choose your read" }).getByRole("button");
  await drill.getByRole("group", { name: "Offense" }).getByRole("button", { name: /^2/ }).click();
  await drill.getByRole("button", { name: "Start as 2" }).click();
  await expect(made).toHaveAttribute("opacity", "0"); // nothing has been shot yet
  await choices.filter({ hasText: "Baseline pass to 3 in the corner" }).click();
  await expect(drill.getByText(/^Read won · /)).toBeVisible();
  await expect(made).toHaveAttribute("opacity", "0.55"); // the rim is lit and the ball is in it
  await drill.getByRole("button", { name: "Next read" }).click();
  await choices.filter({ hasText: "Shoot over X5" }).click(); // a wrong read
  await expect(drill.getByText(/^Review this read · /)).toBeVisible();
  await expect(made).toHaveAttribute("opacity", "0");

  await page.goto("/film-room/hammer");
  await drill.getByRole("group", { name: "Defense" }).getByRole("button", { name: /^X3/ }).click();
  await drill.getByRole("button", { name: "Start as X3" }).click();
  await choices.first().click();
  await expect(drill.getByText(/^Read won · /)).toBeVisible();
  await expect(made).toHaveAttribute("opacity", "0");
});
