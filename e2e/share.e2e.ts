import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { fresh } from "./helpers";

// Coach T, 2026-12-02: the athlete can share their player card and any badge they earned, as a
// picture made on the device. These run in an emulated browser. A real phone's share sheet is
// not tested here.

const shots = { "btc-shots-v1": { v: 2, goal: 150, checkins: { "2026-01-05": [{ f: "frustrated", why: "felt terrible", at: 5, makes: 700 }] }, entries: [{ id: "m1", day: "2026-01-05", cat: "mid", n: 400, at: 1 }, { id: "m2", day: "2026-01-06", cat: "ft", n: 300, at: 2 }] } };
// a PNG says its own width and height in its first bytes
const sizeOf = (path: string) => {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString()).toBe("PNG");
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), bytes: b.length };
};
async function savePicture(page: Page) {
  const save = page.getByTestId("share-save");
  await expect(save).toBeEnabled({ timeout: 20_000 });
  const [file] = await Promise.all([page.waitForEvent("download"), save.click()]);
  return { name: file.suggestedFilename(), ...sizeOf(await file.path()) };
}

test.describe("share pictures", () => {
  test("the player card saves as a full size picture, as a post and as a story", async ({ page }) => {
    await fresh(page, "/player", shots);
    await page.getByRole("button", { name: "Share my card" }).click();
    const sheet = page.getByRole("dialog", { name: "Share" });
    await expect(sheet).toBeVisible();
    const card = page.getByTestId("share-preview").locator("svg").first();
    await expect(card).toContainText("700"); // makes
    await expect(card).toContainText("btcballers.training");
    // the feelings check-in is in the record and is not on the picture
    await expect(card).not.toContainText(/frustrated|terrible/i);
    const post = await savePicture(page);
    expect(post.name).toMatch(/^btc-ballers-iq-.*player-card-post\.png$/);
    expect([post.w, post.h]).toEqual([1080, 1350]);
    expect(post.bytes).toBeGreaterThan(40_000); // a real drawing, not a blank sheet
    await expect(page.getByTestId("share-note")).toContainText("Saved");
    await sheet.getByRole("button", { name: "Story" }).click();
    const story = await savePicture(page);
    expect(story.name).toMatch(/story\.png$/);
    expect([story.w, story.h]).toEqual([1080, 1920]);
    // the preview fits the screen
    const box = (await card.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
    // Escape closes it and hands focus back
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Share my card" })).toBeFocused();
  });

  test("an earned badge can be shared from the badge collection, a locked one cannot", async ({ page }) => {
    await fresh(page, "/progress", shots);
    const badges = page.getByTestId("trophy-case");
    const first = badges.locator('li[data-earned="yes"]').filter({ hasText: "First Bucket" });
    await expect(first).toHaveCount(1);
    await expect(badges.locator('li[data-earned="no"]').first().getByTestId("share-open")).toHaveCount(0);
    await first.getByTestId("share-open").click();
    const card = page.getByTestId("share-preview").locator("svg").first();
    await expect(card).toContainText("FIRST BUCKET");
    await expect(card).toContainText("BADGE EARNED");
    const got = await savePicture(page);
    expect(got.name).toMatch(/first-bucket-post\.png$/);
    expect([got.w, got.h]).toEqual([1080, 1350]);
    await page.getByRole("dialog", { name: "Share" }).getByRole("button", { name: "Close" }).click();
    await expect(page.getByTestId("share-sheet")).toHaveCount(0);
  });
});
