import { expect, type Locator, type Page } from "@playwright/test";

export const LEVELS = ["rookie", "sixth-man", "starter", "captain", "all-star", "coach", "film-room"];

// Coach T's rule: the play and every answer are on one screen. Nothing an athlete has to tap may
// sit under the menu at the top or under the quote bar at the bottom.
export async function expectOnScreen(page: Page, items: Locator, what: string) {
  // the quote bar is on the business website only. In the app there is none.
  const ticker = page.locator(".quote-ticker");
  const bar = (await ticker.count()) ? await ticker.boundingBox() : null;
  const menu = await page.locator("header").first().boundingBox();
  // the app's bottom bar covers what is under it too, whenever it is showing
  const dock = await page.locator(".app-dock").boundingBox().catch(() => null);
  const floor = bar ? bar.y : page.viewportSize()!.height;
  const bottom = dock && dock.height > 0 ? Math.min(floor, dock.y) : floor;
  const top = menu ? menu.height : 0;
  const n = await items.count();
  expect(n, `no ${what} found`).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const box = await items.nth(i).boundingBox();
    expect(box, `${what} ${i + 1} is not drawn`).not.toBeNull();
    expect(box!.y + box!.height, `${what} ${i + 1} is cut off by the quote bar`).toBeLessThanOrEqual(bottom + 1);
    expect(box!.y, `${what} ${i + 1} is hidden under the menu`).toBeGreaterThanOrEqual(top - 1);
  }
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

