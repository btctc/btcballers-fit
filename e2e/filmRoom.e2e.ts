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
