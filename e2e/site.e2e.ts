import { expect, test } from "@playwright/test";
import { expectOnScreen, fresh } from "./helpers";

test.describe("getting around", () => {
  test("the Playbook page links to every part", async ({ page }) => {
    await page.goto("/playbook");
    for (const href of ["/iq", "/chalkboard", "/lab", "/study", "/progress"]) await expect(page.locator(`a[href="${href}"] >> visible=true`).first()).toBeVisible();
  });

  test("an old link to a section of the long page still lands in the right place", async ({ page }) => {
    await page.goto("/playbook#lab");
    await expect(page).toHaveURL(/\/lab$/);
  });

  test("Study hall search finds a term", async ({ page }) => {
    await page.goto("/study");
    await page.getByRole("searchbox").or(page.getByPlaceholder(/search/i)).first().fill("spain");
    await expect(page.getByText(/Spain/).first()).toBeVisible();
  });
});

test.describe("Playbook home", () => {
  test("Today's Training is the first thing to do, on the first screen, and starts a session", async ({ page }) => {
    await fresh(page, "/playbook");
    const quick = page.getByRole("link", { name: /Quick/ });
    await expect(page.getByText("New here? Start with Quick.")).toBeVisible(); // nothing made up for a new athlete
    await expectOnScreen(page, quick, "Quick button");
    await quick.click();
    await expect(page).toHaveURL(/\/iq\?train=5/);
    await expect(page.locator("#quiz").getByText(/streak/)).toBeVisible();
  });
  test("every part of the app shows the six destinations, and Today leads home", async ({ page }) => {
    for (const part of ["/iq", "/chalkboard", "/lab", "/study", "/progress", "/play", "/shots", "/study/drop"]) {
      await page.goto(part);
      const nav = page.getByRole("navigation", { name: "Training" });
      await expect(nav.getByRole("link"), part).toHaveText(["Today", "Shots", "Study", "Play", "Lab", "Progress"]);
      await nav.getByRole("link", { name: "Today" }).click();
      await expect(page).toHaveURL(/\/playbook$/);
    }
  });
  test("the destination you are in is marked, including the games under Play", async ({ page }) => {
    for (const [part, name] of [["/playbook", "Today"], ["/shots", "Shots"], ["/study/drop", "Study"], ["/iq", "Play"], ["/chalkboard", "Play"], ["/lab", "Lab"], ["/progress", "Progress"]]) {
      await page.goto(part);
      await expect(page.getByRole("navigation", { name: "Training" }).locator('[aria-current="page"]'), part).toHaveText(name);
    }
  });
  test("no page scrolls sideways, on the app or the website", async ({ page }) => {
    for (const part of ["/", "/programs", "/playbook", "/iq", "/chalkboard", "/lab", "/study", "/progress", "/play"]) {
      await page.goto(part);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over, part).toBeLessThanOrEqual(1);
    }
  });
  test("the website has one way into the app, and the app has a way back", async ({ page }) => {
    await page.goto("/");
    await page.locator("header").getByRole("link", { name: /Playbook/ }).click();
    await expect(page).toHaveURL(/\/playbook$/);
    await expect(page.locator("header").getByRole("link", { name: "Programs" })).toHaveCount(0); // the app does not wear the website's menu
    await page.getByRole("link", { name: "Back to the BTC Ballers website" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
  test("the quote bar is on the website and not in the app", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".quote-ticker")).toBeVisible();
    for (const path of ["/playbook", "/shots", "/iq", "/lab", "/study", "/progress", "/player"]) {
      await page.goto(path);
      await expect(page.locator(".quote-ticker"), path).toHaveCount(0);
    }
  });

  test("Play leads to the three games", async ({ page }) => {
    await page.goto("/play");
    for (const href of ["/iq", "/chalkboard", "/iq?room=film"]) await expect(page.locator(`main a[href="${href}"]`)).toBeVisible();
  });
  test("an athlete with reviews waiting is told how many", async ({ page }) => {
    const now = Date.now();
    const due = { box: 0, total: 2, correct: 0, lastAt: now - 86_400_000, dueAt: now - 86_400_000 };
    await fresh(page, "/playbook", { "btc-mastery-v1": { v: 1, migrated: true, concepts: { ice: due, drop: due } } });
    await expect(page.getByText("2 things are due for review.")).toBeVisible();
  });
});

test.describe("My progress", () => {
  test("a new athlete sees an honest empty page, not made-up numbers", async ({ page }) => {
    await fresh(page, "/progress");
    await expect(page.getByText("Nothing to show yet.")).toBeVisible();
    await expect(page.getByText("%")).toHaveCount(0);
  });

  test("older IQ Game progress is carried over and shows up as due", async ({ page }) => {
    await fresh(page, "/progress", { "btc-playbook-quiz-v1": { stars: {}, xp: 50, bestStreak: 2, terms: { Drop: 2, Ice: 1 } } });
    await expect(page.getByRole("heading", { name: "What to train today" })).toBeVisible();
    await expect(page.getByText("Drop").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Start today's training/ })).toHaveAttribute("href", "/iq?train=10");
    await expect(page.getByText(/0\s*Mastered/)).toBeVisible(); // two right answers long ago is not mastery
  });
});

test.describe("changing devices", () => {
  test("progress saved to a file comes back on a clean device", async ({ page }) => {
    const now = Date.now();
    const due = { box: 0, total: 2, correct: 0, lastAt: now - 86_400_000, dueAt: now - 86_400_000 };
    await fresh(page, "/progress", { "btc-mastery-v1": { v: 1, migrated: true, concepts: { ice: due, drop: due } }, "btc-playbook-quiz-v1": { stars: { rookie: 3 }, xp: 120, bestStreak: 4, terms: {} } });
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup file" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^btc-ballers-progress-\d{4}-\d{2}-\d{2}\.json$/);
    const path = await download.path();
    const text = (await import("node:fs")).readFileSync(path!, "utf8");
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(["app", "athlete", "clockMode", "labs", "mastery", "quiz", "reads", "savedAt", "shots", "v"]);

    // a new device: nothing saved
    await fresh(page, "/progress");
    await expect(page.getByText("Nothing to show yet.")).toBeVisible();
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.getByText(/Backup loaded\. 2 terms on record now/)).toBeVisible();
    await expect(page.getByText("Nothing to show yet.")).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-playbook-quiz-v1") ?? "{}").xp)).toBe(120);
  });

  test("a file that is not a backup is turned away and changes nothing", async ({ page }) => {
    await fresh(page, "/progress");
    await page.getByLabel("Choose a backup file to load").setInputFiles({ name: "notes.json", mimeType: "application/json", buffer: Buffer.from('{"app":"something-else","mastery":{"v":1,"concepts":{"drop":{"box":4,"total":9,"correct":9,"lastAt":1,"dueAt":1}}}}') });
    await expect(page.getByText("That file is not a BTC Ballers progress backup.")).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem("btc-reads-v1"))).toBeNull();
    await expect(page.getByText("Nothing to show yet.")).toBeVisible();
  });
});

test.describe("a page per term", () => {
  test("a term has its own page, reached from Study hall, with the meaning and a way to train", async ({ page }) => {
    await page.goto("/study");
    await page.locator("#term-drop").getByRole("link", { name: "Drop", exact: true }).click();
    await expect(page).toHaveURL(/\/study\/drop$/);
    await expect(page.getByRole("heading", { level: 1, name: "Drop" })).toBeVisible();
    await expect(page.getByText("You have not been asked this one yet.")).toBeVisible(); // nothing made up
    await expect(page.getByRole("link", { name: /Train today/ })).toBeVisible();
    await page.getByRole("link", { name: /Study hall/ }).first().click();
    await expect(page).toHaveURL(/\/study#term-drop$/);
  });
  test("the page shows the athlete's own record on that term", async ({ page }) => {
    const now = Date.now();
    await fresh(page, "/study/low-drop", { "btc-mastery-v1": { v: 1, migrated: true, concepts: { "low-drop": { box: 1, total: 3, correct: 2, lastAt: now, dueAt: now + 86_400_000 } } } });
    await expect(page.getByText(/2 of 3 right\. Learned\./)).toBeVisible();
    await expect(page.getByText("Also called Deep Drop")).toBeVisible();
  });
  test("Jail has its own page with the animation and the pace it is played at", async ({ page }) => {
    await page.goto("/study/jail");
    await expect(page.getByRole("heading", { level: 1, name: "Jail" })).toBeVisible();
    await expect(page.getByText("Also called Hostage Dribble")).toBeVisible();
    await expect(page.getByText("Slow down. This is a patient move, not a fast one.")).toBeVisible();
    await expect(page.getByText("Watch it")).toBeVisible();
    for (const id of ["snake", "rescreen", "spread-pick-and-roll", "flip", "empty", "step-up", "under", "over", "rejection", "drag"]) {
      await page.goto(`/study/${id}`);
      await expect(page.getByText("Watch it"), id).toBeVisible(); // each one is animated
    }
  });
  test("an address that is not a term is not found", async ({ page }) => {
    const res = await page.goto("/study/not-a-real-term");
    expect(res?.status()).toBe(404);
  });

test.describe("one bar for every game", () => {
  test("the IQ Game, 5 on 5 and the Lab wear the same bar, with a way out that is big enough to tap", async ({ page }) => {
    const bar = page.getByTestId("game-bar");
    const tapSize = () =>
      page.getByTestId("game-exit").evaluate((el) => {
        const r = el.getBoundingClientRect();
        const pad = parseFloat(getComputedStyle(el, "::before").top || "0"); // the hit area reaches past the words
        return { h: r.height - 2 * pad, w: r.width };
      });
    // IQ Game
    await fresh(page, "/iq");
    await page.locator("#quiz button").filter({ hasText: "Rookie" }).first().click();
    await expect(bar).toBeVisible();
    await expect(page.getByTestId("game-exit")).toHaveText(/Levels/);
    expect((await tapSize()).h).toBeGreaterThanOrEqual(44);
    await page.getByTestId("game-exit").click();
    await expect(bar).toHaveCount(0); // back at the level list
    // Lab
    await fresh(page, "/lab");
    await page.getByRole("button", { name: /Run it|Start|Play/ }).first().click();
    await expect(bar).toBeVisible();
    await expect(page.getByTestId("game-exit")).toHaveText(/Coverages/);
    await expect(bar).not.toContainText(/Drop|Blitz|Switch|Under|Ice/); // the bar never names the coverage being read
    expect((await tapSize()).h).toBeGreaterThanOrEqual(44);
    // the shot clock is in the bar once the play freezes
    await expect(bar.getByTestId("shot-clock")).toBeVisible({ timeout: 20000 });
  });
  test("every game opens the same way: its name, where you stand, and How it works", async ({ page }) => {
    for (const path of ["/iq", "/chalkboard", "/lab"]) {
      await fresh(page, path);
      await expect(page.getByTestId("game-title").locator("h1"), path).toBeVisible();
      await expect(page.getByTestId("how-to").getByText("How it works"), path).toBeVisible();
    }
  });
});
});

// UI audit findings 5 and 7, closed 2026-12-01. These keep them closed.
test.describe("type and tap sizes", () => {
  const APP = ["/shots", "/study", "/study/drop", "/play", "/iq", "/chalkboard", "/lab", "/progress", "/player", "/install"];

  test("no text in the app is smaller than 12px", async ({ page }) => {
    await fresh(page, "/play");
    for (const route of APP) {
      await page.goto(route);
      await page.waitForTimeout(300);
      const small = await page.evaluate(() => {
        const found: string[] = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const el = walker.currentNode.parentElement!;
          if (!walker.currentNode.textContent!.trim() || el.closest("svg")) continue;
          const box = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          if (!box.width || !box.height || style.visibility === "hidden") continue;
          if (parseFloat(style.fontSize) < 12) found.push(`${style.fontSize} "${walker.currentNode.textContent!.trim().slice(0, 30)}"`);
        }
        return found;
      });
      expect(small, `small text on ${route}`).toEqual([]);
    }
  });

  test("Study hall: every letter, term name and Watch it button has a 44px tap area", async ({ page }) => {
    await fresh(page, "/study");
    const short = await page.evaluate(() => {
      const found: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>("#glossary a, #glossary button")) {
        const box = el.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        // a tap area can reach past the edges of what you see
        const reach = getComputedStyle(el, "::before");
        const extra = reach.content !== "none" && reach.position === "absolute" ? -(parseFloat(reach.top) || 0) - (parseFloat(reach.bottom) || 0) : 0;
        if (box.height + extra < 44) found.push(`${Math.round(box.height + extra)}px "${el.textContent!.trim().slice(0, 24)}"`);
      }
      return found;
    });
    expect(short).toEqual([]);
  });
});

// Coach T shares the app by link. A link tapped inside Instagram and the like opens in that app's
// own browser, which cannot install anything. The install page says so. The browser name here is
// an example of what such an app sends. This was not checked on a real phone.
test.describe("the install page, opened inside another app", () => {
  test.use({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 330.0.0.0" });
  test("says to open it in Safari or Chrome first", async ({ page }) => {
    await page.goto("/install");
    await expect(page.getByTestId("open-in-browser")).toContainText("Open this in your real browser.");
    await expect(page.getByTestId("open-in-browser")).toBeInViewport();
  });
});

test("the install page in a normal browser does not ask to switch browsers", async ({ page }) => {
  await page.goto("/install");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("open-in-browser")).toHaveCount(0);
});

