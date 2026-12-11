import { expect, type Locator, type Page } from "@playwright/test";

export const LEVELS = ["rookie", "sixth-man", "starter", "captain", "all-star", "coach", "film-room"];

// Coach T's rule: the play and every answer are on one screen. Nothing an athlete has to tap may
// sit under the menu at the top or under the quote bar at the bottom.
export async function expectOnScreen(page: Page, items: Locator, what: string) {
  const { top, bottom } = await page.evaluate(() => {
    const header = document.querySelector("header")?.getBoundingClientRect();
    const ticker = document.querySelector(".quote-ticker")?.getBoundingClientRect();
    const dock = document.querySelector(".app-dock")?.getBoundingClientRect();
    return {
      top: header?.height ?? 0,
      bottom: Math.min(window.innerHeight, ticker?.height ? ticker.top : Infinity, dock?.height ? dock.top : Infinity),
    };
  });
  const boxes = await items.evaluateAll((nodes) => nodes.map((node) => {
    if (!node.getClientRects().length) return null;
    const { top, bottom } = node.getBoundingClientRect();
    return { top, bottom };
  }));
  expect(boxes.length, `no ${what} found`).toBeGreaterThan(0);
  boxes.forEach((box, i) => {
    expect(box, `${what} ${i + 1} is not drawn`).not.toBeNull();
    expect(box!.bottom, `${what} ${i + 1} is cut off by bottom navigation or the quote bar`).toBeLessThanOrEqual(bottom + 1);
    expect(box!.top, `${what} ${i + 1} is hidden under the menu`).toBeGreaterThanOrEqual(top - 1);
  });
}

// Start from a clean device, with anything a test needs already saved.
// A brand new athlete is met first: "Install the app first" in a browser tab, "Make your player"
// inside the installed app. Most tests are about what comes after, so they start past it.
// Pass { welcome: true } to start as a truly new athlete.
export async function fresh(page: Page, path: string, saved: Record<string, unknown> = {}, opts: { welcome?: boolean } = {}) {
  await page.goto(path);
  await page.evaluate((s) => {
    window.localStorage.clear();
    for (const [k, v] of Object.entries(s)) window.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
  }, opts.welcome ? saved : { "btc-make-player-later-v1": "1", ...saved });
  await page.goto(path);
}

export const reads = (page: Page) => page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-reads-v1") ?? "[]") as Record<string, unknown>[]);
export const allStars = { "btc-playbook-quiz-v1": { stars: Object.fromEntries(LEVELS.map((id) => [id, 3])), xp: 500, bestStreak: 5, terms: {} } };

// Make the page believe it is the installed app, not a browser tab. The app asks the browser
// "are you standalone?", so that one answer is changed. Call it before the page loads.
export async function asInstalledApp(page: Page) {
  await page.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (query: string) => {
      const got = real(query);
      if (!query.includes("display-mode: standalone")) return got;
      return new Proxy(got, { get: (target, key) => (key === "matches" ? true : Reflect.get(target, key)) });
    };
  });
}

