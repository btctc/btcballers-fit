import { expect, test } from "@playwright/test";
import { allStars, expectOnScreen, fresh, reads } from "./helpers";
import { allTerms } from "../src/lib/quiz";

test.describe("IQ Game", () => {
  test("starting a level puts the question and every answer on one screen", async ({ page }) => {
    await fresh(page, "/iq");
    await page.getByRole("button", { name: /Start the game/ }).click();
    await expect(page.locator("#quiz").getByText(/streak/)).toBeVisible();
    await page.waitForTimeout(900);
    await expectOnScreen(page, page.locator("#quiz button:not([disabled])").filter({ hasNotText: /Levels/i }), "answer");
  });

  test("starting from the bottom of the level list still lands on the question", async ({ page }) => {
    await fresh(page, "/iq", allStars);
    const last = page.locator("#quiz button").filter({ hasText: "Hall of Fame" }).first();
    await last.scrollIntoViewIfNeeded();
    await last.click();
    await page.waitForTimeout(900);
    await expectOnScreen(page, page.locator("#quiz button:not([disabled])").filter({ hasNotText: /Levels/i }), "answer");
  });

  test("an answer is saved once, with the term it tested", async ({ page }) => {
    await fresh(page, "/iq");
    await page.getByRole("button", { name: /Start the game/ }).click();
    await page.waitForTimeout(900);
    const first = page.locator("#quiz button:not([disabled])").filter({ hasNotText: /Levels/i }).first();
    await first.click();
    await first.click({ force: true }).catch(() => {}); // a second tap must not score twice
    await page.waitForTimeout(400);
    const saved = await reads(page);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ game: "iq", kind: "assessment", format: "vocab" });
    expect((saved[0].concepts as string[]).length).toBe(1);
  });

  test("Today's Training starts from a link and asks what is due", async ({ page }) => {
    const now = Date.now();
    const due = { box: 0, total: 2, correct: 0, lastAt: now - 86_400_000, dueAt: now - 86_400_000 };
    await fresh(page, "/iq?train=5", { "btc-mastery-v1": { v: 1, migrated: true, concepts: { ice: due, drop: due } } });
    await expect(page.locator("#quiz").getByText(/streak/)).toBeVisible(); // a question is up
    await expect(page.getByText("Climb the depth chart.")).toHaveCount(0); // and the level list is gone
  });
});

test.describe("navigation during a game", () => {
  test("on a phone the bottom bar steps aside and a Menu button keeps every destination one tap away", async ({ page }) => {
    test.skip(page.viewportSize()!.width >= 1024, "laptops keep the side rail");
    await fresh(page, "/iq");
    const dock = page.locator(".app-dock");
    await expect(dock).toBeVisible();
    await page.getByRole("button", { name: /Start the game/ }).click();
    await expect(page.locator("#quiz").getByText(/streak/)).toBeVisible();
    await expect(dock).toBeHidden();
    const menu = page.getByRole("button", { name: "Menu" });
    await expect(menu).toBeVisible();
    const box = await menu.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await menu.click();
    const sheet = page.getByRole("dialog", { name: "Training menu" });
    await expect(sheet.getByRole("link")).toHaveText(["Today", "Shots", "Study", "Play", "Lab", "Progress"]);
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await menu.click();
    await sheet.getByRole("link", { name: "Progress" }).click();
    await expect(page).toHaveURL(/\/progress$/);
    await expect(dock).toBeVisible(); // out of the game, the bar is back
  });
});

test.describe("one record of what an athlete knows", () => {
  test("Terms learned in the IQ Game comes from the mastery record, not a separate count", async ({ page }) => {
    const now = Date.now();
    const learned = { box: 1, total: 2, correct: 2, lastAt: now, dueAt: now + 86_400_000 };
    const once = { box: 1, total: 1, correct: 1, lastAt: now, dueAt: now + 86_400_000 };
    // the game's own older count says nothing is learned. The mastery record says two terms are.
    await fresh(page, "/iq", { "btc-mastery-v1": { v: 1, migrated: true, concepts: { wing: learned, corner: learned, elbow: once } }, "btc-playbook-quiz-v1": { stars: {}, xp: 10, bestStreak: 1, terms: {} } });
    await expect(page.locator("#quiz").getByText(/^2 of \d+/).first()).toBeVisible();
  });
});

test.describe("leaving in the middle", () => {
  test("XP earned so far is kept when the athlete leaves a run early", async ({ page }) => {
    await fresh(page, "/iq");
    await page.getByRole("button", { name: /Start the game/ }).click();
    const quiz = page.locator("#quiz");
    // the first question of a level asks what a term means. Look the answer up and tap it.
    const term = (await quiz.locator("h3").first().innerText()).trim();
    const meaning = allTerms.find((t) => t.term.toLowerCase() === term.toLowerCase())?.meaning;
    expect(meaning, `no meaning found for "${term}"`).toBeTruthy();
    await page.waitForTimeout(700);
    await quiz.locator("button", { hasText: meaning! }).first().click();
    await page.waitForTimeout(300);
    const earned = await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-playbook-quiz-v1") ?? "{}").xp ?? 0);
    expect(earned).toBeGreaterThan(0);
    await quiz.getByRole("button", { name: /Levels/ }).click();
    await expect(quiz.getByText(String(earned), { exact: true }).first()).toBeVisible();
  });
});

test.describe("Today's Training on the court", () => {
  test("a session mixes in a Film Room read and a lab decision, each on one screen and saved once", async ({ page }) => {
    test.setTimeout(120_000);
    await fresh(page, "/iq?train=10");
    const quiz = page.locator("#quiz");
    await expect(quiz.getByText(/streak/)).toBeVisible();
    let sawLab = false;
    for (let i = 0; i < 14 && !sawLab; i++) {
      await page.waitForTimeout(900);
      if (await quiz.getByText("Watch the defense").or(quiz.getByText(/Read the floor/)).or(quiz.getByText("Your decision")).count()) {
        await expect(quiz.getByText("Your decision")).toBeVisible({ timeout: 20_000 });
        // the lab's shot clock sits in the session's bar, the same place as in every other game, and nowhere else
        await expect(quiz.getByTestId("game-bar").getByRole("timer")).toBeVisible();
        await expect(quiz.getByRole("timer")).toHaveCount(1);
        const choices = quiz.locator(".answer-pulse .grid button");
        expect([7, 8]).toContain(await choices.count()); // the side lab has seven choices, the high lab has eight
        if (page.viewportSize()!.height >= 660) await expectOnScreen(page, choices, "lab choice");
        await choices.first().click();
        sawLab = true;
        break;
      }
      if (await quiz.locator(".read-fit").count()) {
        const choices = quiz.locator(".read-fit ~ div button, div.grid-cols-3 > button");
        await expect(choices.first()).toBeEnabled({ timeout: 15_000 });
        await page.waitForTimeout(3500);
        await choices.first().click();
        await page.waitForTimeout(2500);
      } else {
        await quiz.locator("button:not([disabled])").filter({ hasNotText: /Levels/i }).first().click();
        await page.waitForTimeout(500);
      }
      const next = quiz.getByRole("button", { name: "Next", exact: true });
      if (await next.count()) await next.click();
      else await page.waitForTimeout(5200);
    }
    expect(sawLab, "no lab round came up in a 10 question session").toBe(true);
    await page.waitForTimeout(500);
    const saved = await reads(page);
    expect(saved.filter((r) => r.game === "film").length).toBeGreaterThan(0);
    expect(saved.filter((r) => r.game === "lab")).toHaveLength(1);
    // the session hands out Next, not the lab's own "Next coverage"
    await expect(quiz.getByRole("button", { name: /Next coverage/ })).toHaveCount(0);
    await expect(quiz.getByRole("button", { name: /^Next/ })).toBeVisible({ timeout: 15_000 });
  });
});

test.describe("the end of Today's Training", () => {
  test("says what happened in real numbers, with no stars and nothing unlocked", async ({ page }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await fresh(page, "/iq?train=10", { "btc-clock-mode-v1": "study" });
    const quiz = page.locator("#quiz");
    const done = quiz.getByTestId("session-done");
    await expect(quiz.getByText(/streak/)).toBeVisible();
    // Play to the end by the clock, not by a count of tries. Two things made this test fail now and
    // then (CI run 125 on main, 2026-12-01), and both were the test, not the app:
    //   - a right answer moves on by itself after a few seconds, so a session with many right
    //     answers needs more passes through this loop than a fixed 40;
    //   - if the last answer moved on while the loop was waiting, "the first button on the screen"
    //     was Train again, and the test started a second session.
    // So it runs on a time limit, stops the moment the end screen is up, and only ever taps an answer.
    const notAnAnswer = /Levels|Next|See results|Train again|Play again|Try again|Try a different choice|defense showed|Replay|best play|Best play/i;
    const giveUp = Date.now() + 150_000;
    while (Date.now() < giveUp && !(await done.count())) {
      await page.waitForTimeout(500);
      if (await done.count()) break;
      if (await quiz.getByText("Your decision").count()) {
        await quiz.locator(".answer-pulse .grid button").first().click();
      } else if (await quiz.locator(".read-fit").count()) {
        const choice = quiz.locator("div.grid-cols-3 > button").first();
        if (await choice.isEnabled().catch(() => false)) await choice.click();
      } else {
        const answer = quiz.locator("button:not([disabled])").filter({ hasNotText: notAnAnswer }).first();
        if (await answer.count()) await answer.click().catch(() => {});
      }
      await page.waitForTimeout(400);
      const next = quiz.getByRole("button", { name: /^(Next|See results)/ }).first();
      if (await next.count()) await next.click().catch(() => {});
    }
    await expect(done).toBeVisible({ timeout: 15_000 });
    // one session was played, and only one: ten questions, ten saved answers
    expect((await reads(page)).filter((r) => r.kind !== "replay")).toHaveLength(10);
    await expect(done).toContainText("Session done.");
    // a training session earns no stars and unlocks nothing, so the screen never says it did
    await expect(done.locator("[aria-label$='of 3 stars']")).toHaveCount(0);
    await expect(done).not.toContainText(/unlocked|Level cleared|Two stars|Run it back/);
    // the headline number is the sum of the rows under it
    const right = await done.locator("dl > div", { has: page.getByText("Right", { exact: true }) }).locator("dd").innerText();
    const [, got, of] = right.match(/^(\d+)\/(\d+)$/)!.map(Number);
    const rows = await done.locator("[data-panel='What you worked on'] div.grid > div .mono").allInnerTexts();
    const pairs = rows.map((t) => t.split("/").map(Number));
    expect(pairs.reduce((n, p) => n + p[0], 0)).toBe(got);
    expect(pairs.reduce((n, p) => n + p[1], 0)).toBe(of);
    // and the court rows match what was saved: one record for each Film Room read and each lab decision
    const saved = await reads(page);
    const row = async (name: string) => {
      const line = done.locator("div.grid", { has: page.getByText(name, { exact: true }) }).last().locator(".mono");
      return (await line.count()) ? Number((await line.innerText()).split("/")[1]) : 0;
    };
    expect(await row("Film Room")).toBe(saved.filter((r) => r.game === "film").length);
    expect(await row("Lab decisions")).toBe(saved.filter((r) => r.game === "lab" && r.kind === "assessment").length);
  });
});

test.describe("Film Room", () => {
  test("the play and all three choices are on one screen, lettered A B C", async ({ page }) => {
    await fresh(page, "/iq", allStars);
    const room = page.locator("#quiz button").filter({ hasText: "Film Room" }).last(); // the level card, not the Keep playing button
    await room.scrollIntoViewIfNeeded();
    await room.click();
    await page.waitForTimeout(900);
    const choices = page.locator("#quiz .read-fit ~ div button, #quiz div.grid-cols-3 > button");
    await expect(choices).toHaveCount(3);
    await expectOnScreen(page, choices, "choice");
    await expectOnScreen(page, page.locator(".read-fit"), "court");
    // a number on the court means a player, so a choice is never numbered
    await expect(choices.locator("span").first()).toHaveText("A");
    expect(await choices.locator("span:first-child").allInnerTexts()).toEqual(["A", "B", "C"]);
  });

  test("after a choice the athlete can look back on the court, and it is saved once", async ({ page }) => {
    await fresh(page, "/iq", allStars);
    const room = page.locator("#quiz button").filter({ hasText: "Film Room" }).last();
    await room.scrollIntoViewIfNeeded();
    await room.click();
    const choices = page.locator("#quiz div.grid-cols-3 > button");
    await expect(choices.first()).toBeEnabled({ timeout: 15_000 });
    const quiz = page.locator("#quiz");
    await expect(quiz.getByRole("button", { name: "What the defense showed" })).toHaveCount(0); // not before an answer
    await choices.first().click();
    await expect(quiz.getByRole("button", { name: "What the defense showed" })).toBeVisible({ timeout: 10_000 });
    await expect(quiz.getByText("On the court: your choice.")).toBeVisible();
    await quiz.getByRole("button", { name: "What the defense showed" }).click();
    await expect(quiz.getByText("On the court: the freeze.")).toBeVisible();
    await quiz.getByRole("button", { name: "Replay my choice" }).click();
    await expect(quiz.getByText("On the court: your choice.")).toBeVisible();
    const best = quiz.getByRole("button", { name: "Show the best play" });
    if (await best.count()) {
      await best.click();
      await expect(quiz.getByText(/does not change your score/)).toBeVisible();
    }
    // a read waits for the athlete, right or wrong. It used to move on by itself after 5 seconds.
    await page.waitForTimeout(5600);
    await expect(quiz.getByRole("button", { name: "What the defense showed" })).toBeVisible();
    await expectOnScreen(page, quiz.getByRole("button", { name: /^(Next|See results)$/ }), "Next");
    await expectOnScreen(page, page.locator(".read-fit"), "court"); // showing Next never pushes the court away
    expect((await reads(page)).filter((r) => r.game === "film")).toHaveLength(1);
  });
});
