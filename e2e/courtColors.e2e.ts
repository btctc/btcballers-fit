import { expect, test, type Locator } from "@playwright/test";
import { fresh } from "./helpers";

const players = ["1", "2", "3", "4", "5"];
async function expectPlayerColors(court: Locator) {
  const colors = new Set<string>();
  for (const player of players) {
    const line = court.locator(`polyline[data-route="${player}"]`);
    const color = await line.getAttribute("stroke");
    expect(color).toMatch(/^#[A-F0-9]{6}$/);
    colors.add(color!);
    const marker = court.locator(`[data-player="${player}"] [data-route-ring="${player}"]`);
    expect((await marker.getAttribute("fill")) === color || (await marker.getAttribute("stroke")) === color).toBe(true);
  }
  expect(colors.size).toBe(5);
  expect(await court.locator('polyline[stroke-dasharray="1 8"]').count()).toBeGreaterThan(0);
}

async function expectDrawnRoutes(court: Locator) {
  await expect.poll(() => court.locator('polyline[data-route]:not([visibility="hidden"])').evaluateAll((lines) =>
    lines.filter((line) => new Set((line.getAttribute("points") ?? "").trim().split(/\s+/)).size > 1).length,
  )).toBeGreaterThan(1);
}

for (const lab of ["Pick and Roll", "Side Pick and Roll"]) {
  test(`${lab} draws different offensive routes and matches the avatar to its line`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab", { "btc-clock-mode-v1": "study" });
    if (lab === "Side Pick and Roll") await page.getByRole("tab", { name: /^Side Pick and Roll/ }).click();
    await page.getByRole("button", { name: "Start the lab" }).click();
    await expect(page.getByText("What is your play?")).toBeVisible({ timeout: 20_000 });
    const court = page.locator("figure svg").first();
    await expectPlayerColors(court);
    await expectDrawnRoutes(court);
    await expect(court.locator('[data-player="1"]').getByTestId("court-you")).toBeVisible();
  });
}

test("5 on 5 matches each offensive player's movement line to their marker", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/chalkboard");
  await page.getByRole("button", { name: "Start the game" }).click();
  const nextStep = page.getByRole("button", { name: "Next step" });
  await nextStep.click();
  await nextStep.click();
  await expect(page.getByRole("group", { name: "Offensive player colors" })).toBeVisible();
  const court = page.locator("#plays figure svg").first();
  await expectPlayerColors(court);
  await expectDrawnRoutes(court);
});

test("Play has a direct 3v3 game entry", async ({ page }) => {
  await fresh(page, "/play");
  await page.getByRole("link", { name: /Play 3 on 3/ }).click();
  await expect(page).toHaveURL(/\/lab\/3v3$/);
  await expect(page.getByRole("heading", { name: "3 on 3 Lab" })).toBeVisible();
  await expect(page.getByText("Pick your assignment")).toBeVisible();
});
