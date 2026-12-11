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
    await expect(drill(page).getByRole("group", { name: "Offense" }).getByRole("button")).toHaveText([/^1Ball handler/, /^2Cutter/, /^3Corner spacer/, /^4First screener/, /^5Second screener/]);
    await expect(drill(page).getByRole("group", { name: "Defense" }).getByRole("button")).toHaveText([/^X1Guarding the ball/, /^X2Guarding the cutter/, /^X3Low helper/, /^X4Guarding the first screener/, /^X5Guarding the second screener/]);
    await shot(page, "1-pick-assignment");
    await drill(page).getByRole("button", { name: /Cutter/ }).click();
    await drill(page).getByRole("button", { name: "Start as 2" }).click();

    // the freeze: the court and every choice are on screen together, above the app dock
    await expect(drill(page).getByRole("heading", { name: "What's your cut?" })).toBeFocused();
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

    // Coach T, 2026-12-10: a round is three reads for every player. The cutter has four, so the
    // fourth (the top-lock) opens the next round after "Play again".
    for (const best of ["Stop on the wing", "Attack X5 downhill"]) {
      await drill(page).getByRole("button", { name: "Next read" }).click();
      await choices(page).filter({ hasText: best }).click();
      await expect(drill(page).getByText(/^Read won · /)).toBeVisible();
    }
    await drill(page).getByRole("button", { name: "See recap" }).click();
    await expect(drill(page).getByRole("heading", { name: "Recap" })).toBeFocused();
    await expect(drill(page).getByText("2 of 3 reads won as 2. This score is for this session only.")).toBeVisible();
    await shot(page, "6-recap");
    await drill(page).getByRole("button", { name: "Play again" }).click();
    await drill(page).getByRole("button", { name: "Start as 2" }).click();
    await choices(page).filter({ hasText: "Backcut behind X2" }).click();
    await expect(drill(page).getByText(/^Read won · /)).toBeVisible();
    await expect(drill(page).getByText("Deny the cut")).toBeVisible(); // the plain words for Top-lock
    await shot(page, "5-top-lock-read-won");
    // session-local: nothing was saved as a read or anywhere else
    expect(await reads(page)).toEqual([]);
    expect(await page.evaluate(() => Object.keys(window.localStorage).filter((k) => /drill|decision|iverson/i.test(k)))).toEqual([]);
  });

  test("defense reads what the offense does next: the low helper on the top-lock", async ({ page }) => {
    await begin(page, /Low helper/);
    // the low helper's first read is now the curl (2026-12-10). The top-lock is his second.
    await choices(page).first().click();
    await drill(page).getByRole("button", { name: "Next read" }).click();
    await expect(drill(page).getByRole("heading", { name: "How do you guard it?" })).toBeVisible();
    await choices(page).filter({ hasText: "Hug the corner" }).click();
    await expect(drill(page).getByRole("heading", { name: "Nobody is at the rim" })).toBeVisible();
    await shot(page, "7-defense-low-helper");
  });

  test("the switch: X2 takes the screener, and the slip is the read while he is not goal-side", async ({ page }) => {
    await begin(page, /Ball handler/);
    for (const best of ["Hit 2 on the curl", "Hit 2 on the wing", "Hit 5 rolling to the rim"]) {
      await expect(drill(page).getByRole("heading", { name: "What do you do with the ball?" })).toBeVisible();
      await choices(page).filter({ hasText: best }).click();
      await drill(page).getByRole("button", { name: /Next read|See recap/ }).click();
    }
    // the switch is the ball handler's fourth read, so it opens his second round
    await drill(page).getByRole("button", { name: "Play again" }).click();
    await drill(page).getByRole("button", { name: "Start as 1" }).click();
    await expect(drill(page).getByRole("heading", { name: "What do you do with the ball?" })).toBeVisible();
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
    await expect(drill(page).getByRole("heading", { name: "What's your cut?" })).toBeFocused({ timeout: 8000 });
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

  test("Zoom shows different coverage freezes and replays the best read after a miss", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab/drill/zoom");
    await drill(page).getByRole("group", { name: "Offense" }).getByRole("button", { name: /^5/ }).click(); // these plays have more than one role since the 2026-12-10 role batch
    await drill(page).getByRole("button", { name: "Start as 5" }).click();
    await expect(drill(page).getByRole("heading", { name: "You are 5 and you have the ball. What is open?" })).toBeVisible();
    await expectOnScreen(page, choices(page), "choices");
    await expect(choices(page).first()).toHaveText(/Get it to 2: turn the corner and attack/);
    await expect(drill(page).getByText("Offense · Has the ball")).toBeVisible();
    await expect(drill(page).getByText("Read the coverage")).toBeVisible();
    await expect(page.locator("#drill-cue")).toHaveCount(0);
    const defender = drill(page).locator("figure svg text").filter({ hasText: /^X2$/ }).locator("..");
    const trailSpot = await defender.getAttribute("transform");
    await drill(page).getByRole("button", { name: "Show court cue" }).click();
    await expect(page.locator("#drill-cue")).toHaveText("The defender on 2 trails over the top");
    const cue = drill(page).locator('svg circle[stroke-dasharray="4 5"]');
    const cueSpot = await cue.evaluate((el) => [Number(el.getAttribute("cx")), Number(el.getAttribute("cy"))]);
    const drawn = trailSpot!.match(/[\d.]+/g)!.map(Number);
    expect(cueSpot[0]).toBeCloseTo(drawn[0], 0);
    expect(cueSpot[1]).toBeCloseTo(drawn[1], 0);
    // the avatar, the ball and the question are all on 5
    const spot = (sel: string) => page.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const [me, ball] = [await spot("[data-testid='court-you']"), await spot("figure svg .ball-pulse")];
    expect(Math.hypot(me[0] - ball[0], me[1] - ball[1])).toBeLessThan(30);
    await choices(page).nth(1).click();
    await expect(drill(page).getByText(/Review this read ·/)).toBeVisible();
    await expect(drill(page).getByText("This choice has no animation yet. The court is showing what you were looking at.")).toBeVisible();
    await drill(page).getByRole("button", { name: "Watch the right read" }).click();
    await shot(page, "10-library-play");
    await drill(page).getByRole("button", { name: "Next read" }).click();
    await expect(choices(page).first()).toBeVisible();
    await expect(defender).not.toHaveAttribute("transform", trailSpot!);
    await expect(page.locator("#drill-cue")).toHaveCount(0);
  });

  test("a guided read supplies the coverage up front and recaps without a score", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab/drill/elbow-scissors");
    await drill(page).getByRole("group", { name: "Offense" }).getByRole("button", { name: /^5/ }).click(); // these plays have more than one role since the 2026-12-10 role batch
    await drill(page).getByRole("button", { name: "Start as 5" }).click();
    await expect(drill(page).getByText("Guided practice")).toBeVisible();
    await expect(drill(page).getByText("The defender on 2 gets caught trailing behind 5", { exact: true })).toBeVisible();
    await expect(drill(page).getByRole("button", { name: "Show court cue" })).toHaveCount(0);
    await expectOnScreen(page, choices(page), "guided choices");
    for (let i = 0; i < 3; i++) {
      await choices(page).nth(i).click();
      await expect(drill(page).getByText(/^Good option · /)).toBeVisible();
      await expect(drill(page).getByText("Reads won", { exact: true })).toHaveCount(0);
      await drill(page).getByRole("button", { name: i === 2 ? "See recap" : "Next read" }).click();
    }
    await expect(drill(page).getByText("You reviewed 3 reads as 5.")).toBeVisible();
    await expect(drill(page).getByText("Reads won", { exact: true })).toHaveCount(0);
  });

  test("every play: each read the ball handler gets fits on one screen with the court", async ({ page }) => {
    test.setTimeout(240_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab");
    for (const id of PLAY_IDS) {
      await page.goto(`/lab/drill/${id}`);
      const pick = drill(page).getByRole("button", { name: "Pick a player to start" });
      if (await pick.count()) await drill(page).getByRole("group", { name: "Offense" }).getByRole("button").first().click();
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
    test.setTimeout(120_000); // all ten assignments, including each read and its feedback
    if (width === 320) await page.setViewportSize({ width: 320, height: 660 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/lab/drill/iverson-curl");
    const n = await drill(page).locator("fieldset button, [role=group] button").count();
    expect(n).toBe(10);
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

  test("Iverson opens in Film Room while the Pick and Roll Lab stays focused on ball screens", async ({ page }) => {
    await fresh(page, "/lab");
    await expect(page.getByRole("link", { name: /Iverson Curl/ })).toHaveCount(0);
    await expect(page.getByRole("tablist", { name: "Pick and Roll Labs" }).getByRole("tab")).toHaveCount(2);
    await page.goto("/lab/drill/iverson-curl");
    await expect(page).toHaveURL(/\/film-room\/iverson-curl\/?$/);
    await expect(drill(page)).toBeVisible();
    await fresh(page, "/playbook?play=iverson-curl");
    const fromBoard = page.getByTestId("play-drill-link");
    if (await fromBoard.count()) await expect(fromBoard.first()).toHaveAttribute("href", "/film-room/iverson-curl");
    await fresh(page, "/study");
    await expect(page.locator('a[href="/film-room/iverson-curl"]').first()).toHaveText(/Practice the reads as a player/);
  });
});

test("Line offers its six roles, with the inbounder and ball beyond the baseline", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/film-room/line");
  const panel = drill(page);
  const court = panel.getByRole("img", { name: /^Line setup\./ });
  const start = panel.getByRole("button", { name: "Start as 3" });
  // Line has roles on both sides since the 2026-12-10 role batch, so it opens on the role picker.
  await expect(panel.getByRole("heading", { name: "Pick your assignment" })).toBeVisible();
  await expect(panel.getByRole("group", { name: "Offense" }).getByRole("button")).toHaveText([/^2Corner shooter/, /^3Inbounder/, /^4Screener/, /^5Comes off the screen/]);
  await expect(panel.getByRole("group", { name: "Defense" }).getByRole("button")).toHaveText([/^X2Guarding the corner/, /^X5Guarding 5/]);
  await panel.getByRole("group", { name: "Offense" }).getByRole("button", { name: /^3/ }).click();
  await expect(start).toBeEnabled();
  await expectOnScreen(page, start, "Start as the inbounder");
  await expect(court.locator('[data-player="3"]')).toHaveAttribute("transform", /330(?:\.0)?[ ,]486/);
  const insideView = await court.evaluate((el) => {
    const svg = el as unknown as SVGSVGElement;
    const bounds = svg.viewBox.baseVal;
    const shape = (selector: string, marker?: string) => {
      const drawn = svg.querySelector<SVGGraphicsElement>(selector)!;
      const box = marker ? drawn.querySelector<SVGGraphicsElement>(marker)!.getBBox() : drawn.getBBox();
      const transforms = drawn.transform.baseVal;
      const t = transforms.numberOfItems ? transforms.getItem(0).matrix : undefined;
      return { top: box.y + (t?.f ?? 0), bottom: box.y + box.height + (t?.f ?? 0) };
    };
    const inbounder = shape('[data-player="3"]', "[data-route-ring]");
    const ball = shape("g:has(> .ball-pulse)");
    return inbounder.top >= bounds.y && inbounder.bottom <= bounds.y + bounds.height && ball.top > 462 && ball.bottom <= bounds.y + bounds.height;
  });
  expect(insideView).toBe(true);
  await start.click();
  await expect(choices(page)).toHaveCount(3);
  await expect(panel.getByText("Offense · Inbounder")).toBeVisible();
  await expectOnScreen(page, choices(page), "Line answers");
});

test("Elbow Scissors accepts the outside-shoulder counter from the same freeze as the jumper", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fresh(page, "/film-room/elbow-scissors");
  const panel = drill(page);
  await panel.getByRole("group", { name: "Offense" }).getByRole("button", { name: /^5/ }).click(); // these plays have more than one role since the 2026-12-10 role batch
  await panel.getByRole("button", { name: "Start as 5" }).click();
  await choices(page).first().click();
  await panel.getByRole("button", { name: "Next read" }).click();
  await expectOnScreen(page, choices(page), "Elbow Scissors answers");
  await expect(choices(page).getByText("5 turns and shoots")).toBeVisible();
  const handoff = choices(page).filter({ hasText: "5 dribbles at 4 for a handoff" });
  await handoff.click();
  await expect(panel.getByText(/^Good option ·/)).toBeVisible();
  await expect(panel.getByRole("region", { name: "Drill controls" }).getByText(/4 turns the corner and reads X5 again/)).toBeVisible();
  await panel.getByRole("button", { name: "Replay choice" }).click();
  await expect(panel.getByRole("button", { name: "Next read" })).toBeVisible();
});

// The role batch after Iverson Curl. Every seat of Line, Elbow Scissors and Zoom, at a small
// phone (320 x 568), this project's own size, and a tablet: the court, the cue and every answer
// stay on screen together, and the feedback buttons stay clear of the dock.
for (const size of [{ width: 320, height: 568 }, null, { width: 820, height: 1180 }])
  test(`Line, Elbow Scissors, Zoom, Hammer and Post Splits: every seat and read fits at ${size ? `${size.width} x ${size.height}` : "this project's size"}`, async ({ page }) => {
    test.skip(!!size && test.info().project.name !== "phone", "the extra sizes run once");
    test.setTimeout(420_000);
    if (size) await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/film-room");
    for (const id of ["line", "elbow-scissors", "zoom", "hammer", "post-splits"]) {
      await page.goto(`/film-room/${id}`);
      const seats = drill(page).locator("fieldset button, [role=group] button");
      const n = await seats.count();
      expect(n, id).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < n; i += 1) {
        await page.goto(`/film-room/${id}`);
        await seats.nth(i).click();
        await drill(page).getByRole("button", { name: /^Start as/ }).click();
        for (;;) {
          await expect(choices(page).first(), `${id} seat ${i}`).toBeVisible();
          await expectOnScreen(page, choices(page), `${id} seat ${i} choices`);
          await expectOnScreen(page, drill(page).locator("figure svg").first(), `${id} seat ${i} court`);
          for (const h of await choices(page).evaluateAll((list) => list.map((b) => b.getBoundingClientRect().height))) expect(h, `${id} seat ${i} tap target`).toBeGreaterThanOrEqual(44);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), id).toBe(true);
          await choices(page).last().click();
          const recap = drill(page).getByRole("button", { name: "See recap" });
          await expect(drill(page).getByRole("button", { name: "Next read" }).or(recap)).toBeVisible();
          await expectOnScreen(page, drill(page).getByRole("button", { name: /Next read|See recap/ }), `${id} seat ${i} feedback buttons`);
          if (await recap.count()) break;
          await drill(page).getByRole("button", { name: "Next read" }).click();
        }
      }
    }
  });
