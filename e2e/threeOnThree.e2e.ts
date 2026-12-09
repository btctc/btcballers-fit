import { expect, test } from "@playwright/test";
import { expectOnScreen, fresh, reads } from "./helpers";

// The 3v3 Lab on the shared decision drill (Coach T, 2026-12-09). Rewritten from the first
// version of this test because the screen changed: the same six possessions, both sides, any
// of the three seats on each side, replay that scores once, and nothing saved.
test("3v3 plays both sides from the Lab and scores replays once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/lab");
  await expect(page.getByRole("tab", { name: /Pick and Roll/ })).toHaveCount(2);
  await page.getByRole("link", { name: /3v3 Lab/ }).click();
  await expect(page).toHaveURL(/\/lab\/3v3$/);
  const drill = page.getByTestId("decision-drill");
  await expect(drill.getByRole("group", { name: "Offense" }).getByRole("button")).toHaveCount(3);
  await expect(drill.getByRole("group", { name: "Defense" }).getByRole("button")).toHaveCount(3);
  await drill.getByRole("button", { name: /Screener \/ wing/ }).click();
  await drill.getByRole("button", { name: /Low helper/ }).click();
  await drill.getByRole("button", { name: "Start as 2 and X3" }).click();
  const choices = drill.getByRole("group", { name: "Choose your read" }).getByRole("button");
  await expect(drill.getByText("Offense · Screener", { exact: true })).toBeVisible();
  await expect(drill.getByText("Pick and roll · Read the coverage")).toBeVisible();
  await expect(page.getByTestId("court-you")).toBeVisible();
  await expectOnScreen(page, choices, "3v3 choices");
  await drill.getByRole("button", { name: "Show court cue" }).click();
  await expect(drill.getByText("X2 stays below the ball near the paint. X1 is behind the screen.")).toBeVisible();
  await expect(drill.getByText("Pick and roll · Drop")).toBeVisible();
  await choices.filter({ hasText: "Roll down the open lane" }).click();
  await expect(drill.getByRole("heading", { name: "Roll threat" })).toBeVisible();
  await drill.getByRole("button", { name: "Replay choice" }).click();
  await expect(drill.getByRole("button", { name: "Replay choice" })).toBeVisible();

  const sides = ["Defense", "Offense", "Defense", "Offense", "Defense"];
  for (let i = 1; i < 6; i++) {
    await drill.getByRole("button", { name: "Next read" }).click();
    await expect(drill.getByText(new RegExp(`^${sides[i - 1]} · `))).toBeVisible(); // sides switch every possession
    await expect(choices).toHaveCount(2);
    await expectOnScreen(page, choices, "3v3 choices");
    await expectOnScreen(page, drill.locator("figure svg").first(), "3v3 court");
    await choices.first().click();
    await expect(drill.getByRole("button", { name: /Next read|See recap/ })).toBeVisible();
    await expectOnScreen(page, drill.getByRole("button", { name: /Next read|See recap|Replay choice/ }), "3v3 feedback buttons");
  }
  await drill.getByRole("button", { name: "See recap" }).click();
  await expect(drill.getByRole("heading", { name: "Recap" })).toBeVisible();
  await expect(drill.getByText(/^[0-6] of 6 reads won as 2 and X3\. This score is for this session only\.$/)).toBeVisible();
  await expect(drill.getByRole("listitem")).toHaveCount(6);
  await expect(drill.getByRole("link", { name: /Study give and go/ }).first()).toHaveAttribute("href", "/study/give-and-go");
  expect(await reads(page)).toEqual([]);
  await drill.getByRole("button", { name: "Play again" }).click();
  await expect(drill.getByRole("button", { name: /Screener \/ wing/ })).toHaveAttribute("aria-pressed", "true");
  await expect(drill.getByRole("button", { name: /Low helper/ })).toHaveAttribute("aria-pressed", "true");
});
