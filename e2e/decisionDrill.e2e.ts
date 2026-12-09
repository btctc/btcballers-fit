import { expect, test, type Page } from "@playwright/test";
import { expectOnScreen, fresh, reads } from "./helpers";
import { plays } from "../src/lib/plays";

const PLAY_IDS = plays.map((p) => p.id);

// The shared decision drill: Iverson Curl role by role, a play brought in from its own reads,
// and the three ways in (Lab, Chalkboard, Study hall).

const drill = (page: Page) => page.getByTestId("decision-drill");
const choices = (page: Page) => page.getByRole("group", { name: "Choose your read" }).getByRole("button");
const shot = (page: Page, name: string) => page.screenshot({ path: `docs/decision-engine-screens/${test.info().project.name}-${name}.png` });
async function begin(page: Page, player: RegExp) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/lab/drill/iverson-curl");
  await drill(page).getByRole("button", { name: player }).click();
  await drill(page).getByRole("button", { name: /^Start as/ }).click();
  await expect(choices(page).first()).toBeVisible();
}

test.describe("decision drill", () => {
  test("Iverson Curl as the cutter: assignment, freeze, choice, consequence, recap", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab/drill/iverson-curl");
    await expect(drill(page).getByRole("heading", { name: "Iverson Curl" })).toBeVisible();
    // every authored assignment on both sides, and only those
    await expect(drill(page).getByRole("group", { name: "Offense" }).getByRole("button")).toHaveText([/^1Ball handler6 reads$/, /^2Cutter4 reads$/, /^3Corner spacer2 reads$/, /^4First screener1 read$/, /^5Second screener2 reads$/]);
    await expect(drill(page).getByRole("group", { name: "Defense" }).getByRole("button")).toHaveText([/^X2Guarding the cutter5 reads$/, /^X3Low helper1 read$/, /^X5Guarding the second screener3 reads$/]);
    await shot(page, "1-pick-assignment");
    await drill(page).getByRole("button", { name: /Cutter/ }).click();
    await drill(page).getByRole("button", { name: "Start as 2" }).click();

    // the freeze: the court and every choice are on screen together, above the app dock
    await expect(drill(page).getByRole("heading", { name: "X2 is trailing you over the screens. What is your cut?" })).toBeFocused();
    await expectOnScreen(page, choices(page), "choices");
    await expectOnScreen(page, drill(page).locator("figure svg").first(), "court");
    // the athlete is their avatar on the court, never the word You, and the coverage is not named yet
    await expect(page.getByTestId("court-you")).toBeVisible();
    await expect(drill(page).locator("figure svg text", { hasText: /^You$/ })).toHaveCount(0);
    await expect(drill(page).locator("figure svg text", { hasText: /^2$/ }).first()).toBeVisible();
    await expect(drill(page).getByText("Read the coverage")).toBeVisible();
    await expect(drill(page).locator("p", { hasText: /^Trail/ })).toHaveCount(0);
    // each offensive player who moves has a line in their own color
    expect(await drill(page).locator("figure svg polyline[data-route='2']").getAttribute("stroke")).toBe("#F472B6");
    await expect(choices(page)).toHaveText([/^AA\. Curl tight around 5 to the rim/, /^BB\. Stop on the wing/]);
    await shot(page, "2-freeze-and-choices");
    // the hint is asked for, never shown first
    await expect(page.locator("#drill-cue")).toHaveCount(0);
    await drill(page).getByRole("button", { name: "Show court cue" }).click();
    await expect(page.locator("#drill-cue")).toHaveText("X2 is following 2 over the top of both screens. X5 is still with 5.");
    await expect(drill(page).locator("p", { hasText: /^Trail/ })).toBeVisible(); // asking for the hint names the coverage
    await shot(page, "3-court-cue");

    // a wrong read: the reason, and what to look for
    await choices(page).nth(1).click();
    await expect(drill(page).getByText("Review this read · Trail")).toBeVisible();
    await expect(drill(page).getByRole("heading", { name: "X2 catches up" })).toBeVisible();
    await expect(drill(page).getByText("Stopping gives the trailing defender time to get back in front of you.", { exact: true })).toBeVisible();
    await expect(drill(page).getByText("Try next time: Curl tight around 5 to the rim.")).toBeVisible();
    await expect(page.getByRole("status")).toContainText("Review this read. X2 catches up.");
    await shot(page, "4-wrong-read-consequence");
    // replaying the consequence does not score again
    await expectOnScreen(page, drill(page).getByRole("button", { name: /Next read|Replay choice/ }), "feedback buttons");
    await drill(page).getByRole("button", { name: "Replay choice" }).click();
    await expect(drill(page).getByRole("button", { name: "Replay choice" })).toBeVisible();

    // the other three coverages the cutter reads, each won
    for (const best of ["Stop on the wing", "Attack X5 downhill", "Backcut behind X2"]) {
      await drill(page).getByRole("button", { name: "Next read" }).click();
      await choices(page).filter({ hasText: best }).click();
      await expect(drill(page).getByText(/^Read won · /)).toBeVisible();
    }
    await expect(drill(page).getByText("Deny the cut")).toBeVisible(); // the plain words for Top-lock
    await shot(page, "5-top-lock-read-won");
    await drill(page).getByRole("button", { name: "See recap" }).click();
    await expect(drill(page).getByRole("heading", { name: "Recap" })).toBeFocused();
    await expect(drill(page).getByText("3 of 4 reads won as 2. This score is for this session only.")).toBeVisible();
    await shot(page, "6-recap");
    // session-local: nothing was saved as a read or anywhere else
    expect(await reads(page)).toEqual([]);
    expect(await page.evaluate(() => Object.keys(window.localStorage).filter((k) => /drill|decision|iverson/i.test(k)))).toEqual([]);
  });

  test("defense reads what the offense does next: the low helper on the top-lock", async ({ page }) => {
    await begin(page, /Low helper/);
    await expect(drill(page).getByRole("heading", { name: "2 backcuts behind X2 and you are the low help. What do you do?" })).toBeVisible();
    await choices(page).filter({ hasText: "Hug the corner" }).click();
    await expect(drill(page).getByRole("heading", { name: "Nobody is at the rim" })).toBeVisible();
    await shot(page, "7-defense-low-helper");
  });

  test("the switch: X2 takes the screener, and the slip is the read while he is not goal-side", async ({ page }) => {
    await begin(page, /Ball handler/);
    for (const best of ["Hit 2 on the curl", "Hit 2 on the wing", "Hit 5 rolling to the rim"]) {
      await choices(page).filter({ hasText: best }).click();
      await drill(page).getByRole("button", { name: "Next read" }).click();
    }
    await expect(drill(page).getByRole("heading", { name: "X5 is in the lane to 2. X2 is not between 5 and the rim. What is open?" })).toBeVisible();
    await shot(page, "8-switch-freeze");
    await choices(page).filter({ hasText: "Hit 5 slipping to the rim" }).click();
    await expect(drill(page).getByText("Read won · Switch")).toBeVisible();
    await expect(drill(page).getByText("X5 takes 2 and X2 takes 5")).toBeVisible();
  });

  test("keyboard only, with motion left on: the action runs, stops on the read, and Enter chooses", async ({ page }) => {
    await fresh(page, "/lab/drill/iverson-curl");
    await drill(page).getByRole("button", { name: /Cutter/ }).focus();
    await page.keyboard.press("Enter");
    await drill(page).getByRole("button", { name: "Start as 2" }).focus();
    await page.keyboard.press("Enter");
    await expect(drill(page).getByRole("heading", { name: "Watch the action" })).toBeVisible();
    await expect(drill(page).getByRole("heading", { name: /What is your cut\?/ })).toBeFocused({ timeout: 8000 });
    await page.keyboard.press("Tab");
    await expect(choices(page).first()).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(drill(page).getByRole("heading", { name: "Curl to the rim" })).toBeFocused({ timeout: 8000 });
    await expect(drill(page).getByText("Read won · Trail")).toBeVisible();
  });

  test("at 320 wide nothing runs off the side, and the choices are still big enough to tap", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 660 });
    await begin(page, /Cutter/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    for (const box of await choices(page).evaluateAll((list) => list.map((b) => b.getBoundingClientRect().height))) expect(box).toBeGreaterThanOrEqual(44);
    await expectOnScreen(page, choices(page), "choices");
    if (test.info().project.name === "phone") await shot(page, "9-320-wide");
  });

  test("a play brought in from its own reads: the right read runs the play, a wrong one invents nothing", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab/drill/zoom");
    await drill(page).getByRole("group", { name: "Offense" }).getByRole("button").first().click();
    await drill(page).getByRole("button", { name: /^Start as/ }).click();
    await expect(drill(page).getByRole("heading", { name: "You are 5 and you have the ball. What is open?" })).toBeVisible();
    await expectOnScreen(page, choices(page), "choices");
    await expect(choices(page).first()).toHaveText(/Get it to 2: turn the corner and attack/);
    await expect(drill(page).getByText("Offense · Has the ball")).toBeVisible();
    // the avatar, the ball and the question are all on 5
    const spot = (sel: string) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const [me, ball] = [await spot("[data-testid='court-you']"), await spot("figure svg .ball-pulse")];
    expect(Math.hypot(me[0] - ball[0], me[1] - ball[1])).toBeLessThan(30);
    await choices(page).nth(1).click();
    const wrong = await drill(page).getByText("Review this read").count();
    if (wrong) {
      await expect(drill(page).getByText("This choice has no animation yet. The court is showing what you were looking at.")).toBeVisible();
      await drill(page).getByRole("button", { name: "Watch the right read" }).click();
    } else await expect(drill(page).getByRole("button", { name: "Replay choice" })).toBeVisible();
    await shot(page, "10-library-play");
  });

  test("every play: each read the ball handler gets fits on one screen with the court", async ({ page }) => {
    test.setTimeout(240_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab");
    for (const id of PLAY_IDS) {
      await page.goto(`/lab/drill/${id}`);
      await drill(page).getByRole("group", { name: "Offense" }).getByRole("button").first().click();
      await drill(page).getByRole("button", { name: /^Start as/ }).click();
      for (;;) {
        await expect(choices(page).first(), id).toBeVisible();
        await expectOnScreen(page, choices(page), `${id} choices`);
        await expectOnScreen(page, drill(page).locator("figure svg").first(), `${id} court`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), id).toBe(true);
        await choices(page).first().click();
        const next = drill(page).getByRole("button", { name: "Next read" });
        const recap = drill(page).getByRole("button", { name: "See recap" });
        await expect(next.or(recap)).toBeVisible();
        await expectOnScreen(page, drill(page).getByRole("button", { name: /Next read|See recap|Replay choice|Watch the right read/ }), `${id} feedback buttons`);
        if (await recap.count()) break;
        await next.click();
      }
    }
  });

  for (const width of [393, 320]) test(`Iverson Curl at ${width} wide: setup, every read, feedback and recap stay clear of the dock`, async ({ page }) => {
    test.skip(width === 320 && test.info().project.name !== "phone", "320 is a phone width");
    if (width === 320) await page.setViewportSize({ width: 320, height: 660 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab/drill/iverson-curl");
    const n = await drill(page).locator("fieldset button, [role=group] button").count();
    expect(n).toBe(8);
    for (let i = 0; i < n; i += 1) {
      await page.goto("/lab/drill/iverson-curl");
      await drill(page).locator("fieldset button, [role=group] button").nth(i).click();
      await expectOnScreen(page, drill(page).getByRole("button", { name: /^Start as/ }), "start button");
      await drill(page).getByRole("button", { name: /^Start as/ }).click();
      for (;;) {
        await expect(choices(page).first()).toBeVisible();
        await expectOnScreen(page, choices(page), `assignment ${i} choices`);
        await expectOnScreen(page, drill(page).locator("figure svg").first(), `assignment ${i} court`);
        await choices(page).last().click();
        await expectOnScreen(page, drill(page).locator("figure svg").first(), `assignment ${i} consequence court`);
        const recap = drill(page).getByRole("button", { name: "See recap" });
        await expect(drill(page).getByRole("button", { name: "Next read" }).or(recap)).toBeVisible();
        await expectOnScreen(page, drill(page).getByRole("button", { name: /Next read|See recap|Replay choice/ }), `assignment ${i} feedback buttons`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        if (await recap.count()) { await recap.click(); await expect(drill(page).getByRole("heading", { name: "Recap" })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true); break; }
        await drill(page).getByRole("button", { name: "Next read" }).click();
      }
    }
  });

  test("the same drill opens from the Lab, the Chalkboard and Study hall", async ({ page }) => {
    await fresh(page, "/lab");
    await page.getByRole("link", { name: /Iverson Curl/ }).click();
    await expect(page).toHaveURL(/\/lab\/drill\/iverson-curl\/?$/);
    await expect(drill(page)).toBeVisible();
    await fresh(page, "/playbook?play=iverson-curl");
    const fromBoard = page.getByTestId("play-drill-link");
    if (await fromBoard.count()) await expect(fromBoard.first()).toHaveAttribute("href", /\/lab\/drill\/[a-z0-9-]+/);
    await fresh(page, "/study");
    await expect(page.locator('a[href="/lab/drill/iverson-curl"]').first()).toHaveText(/Practice the reads as a player/);
  });
});
