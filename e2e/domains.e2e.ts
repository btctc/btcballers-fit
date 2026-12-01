import { expect, test } from "@playwright/test";

// The site answers at two addresses. These tests point both names at the test server, so the
// real rules run: what the server redirects, and what the pages do in the browser.
const PORT = 3210;
const SITE = `http://btcballers.fit:${PORT}`;
const APP = `http://btcballers.training:${PORT}`;
const chrome = process.env.PW_CHROME; // same escape hatch as playwright.config.ts
test.use({ launchOptions: { ...(chrome ? { executablePath: chrome } : {}), args: [`--host-resolver-rules=MAP btcballers.fit 127.0.0.1, MAP btcballers.training 127.0.0.1, MAP www.btcballers.fit 127.0.0.1, MAP www.btcballers.training 127.0.0.1`] } });

const now = Date.now();
const record = { box: 1, total: 3, correct: 2, lastAt: now, dueAt: now + 86_400_000 };
const saved = {
  "btc-mastery-v1": JSON.stringify({ v: 1, migrated: true, concepts: { drop: record, ice: record } }),
  "btc-playbook-quiz-v1": JSON.stringify({ stars: { rookie: 3 }, xp: 140, bestStreak: 5, terms: {} }),
};
const seed = (page: import("@playwright/test").Page, origin: string) =>
  page.addInitScript(
    ([o, s]) => {
      if (window.location.origin !== o || window.localStorage.getItem("seeded")) return;
      for (const [k, v] of Object.entries(s as Record<string, string>)) window.localStorage.setItem(k, v);
      window.localStorage.setItem("seeded", "1");
    },
    [origin, saved] as const,
  );

test.describe("two addresses, one site", () => {
  test("the app's address opens on Today's training, with the app's own frame", async ({ page }) => {
    await page.goto(`${APP}/`);
    await expect(page).toHaveURL(`${APP}/playbook`);
    // a brand new person in a browser is told to install first, and one tap lets them try it here
    await page.getByTestId("install-first").getByRole("button", { name: "Try it in this browser first" }).click();
    await expect(page.getByRole("heading", { name: /Today.s training/ })).toBeVisible();
    await expect(page.locator("header").getByRole("link", { name: "Programs" })).toHaveCount(0);
  });

  test("from the app's address, the link back to the website really goes to the website", async ({ page }) => {
    await page.goto(`${APP}/playbook`);
    // Coach T, 2026-11-30: the way back is in the footer only. The top bar is for the player.
    await expect(page.locator("header").getByRole("link", { name: "BTC Ballers site" })).toHaveCount(0);
    await page.goto(`${APP}/study`);
    await page.getByRole("link", { name: "Back to the BTC Ballers website" }).click();
    await expect(page).toHaveURL(`${SITE}/`);
    await expect(page.locator("header").getByRole("link", { name: "Programs" })).toBeVisible();
  });

  test("the business address still opens the business website", async ({ page }) => {
    await page.goto(`${SITE}/`);
    await expect(page).toHaveURL(`${SITE}/`);
    await expect(page.locator("header").getByRole("link", { name: "Programs" })).toBeVisible();
  });

  test("www and business pages on the app's address are sent to the right place", async ({ page }) => {
    await page.goto(`http://www.btcballers.training:${PORT}/study/drop`);
    await expect(page).toHaveURL(`${APP}/study/drop`);
    await page.goto(`${APP}/programs`);
    await expect(page).toHaveURL(`${SITE}/programs`);
    await page.goto(`${SITE}/install`);
    await expect(page).toHaveURL(`${APP}/install`);
  });

  test("the app can be installed from its own address only", async ({ page }) => {
    // asked from inside the page, the way a browser asks when it installs
    const get = (path: string) => page.evaluate(async (p) => { const r = await fetch(p); return { status: r.status, type: r.headers.get("content-type") ?? "", body: r.status === 200 && p.endsWith("manifest") ? await r.text() : "" }; }, path);
    await page.goto(`${APP}/install`);
    const good = await get("/manifest.webmanifest");
    expect(good.status).toBe(200);
    const m = JSON.parse(good.body);
    expect(m).toMatchObject({ id: "/playbook", name: "BTC Ballers IQ", short_name: "BTC Ballers IQ", start_url: "/playbook", scope: "/", display: "standalone", background_color: "#0A0A0A", theme_color: "#0A0A0A" });
    expect(m.icons.map((i: { purpose: string }) => i.purpose)).toContain("maskable");
    for (const icon of [...m.icons.map((i: { src: string }) => i.src), "/apple-touch-icon.png"]) {
      const res = await get(icon);
      expect(res.status, icon).toBe(200);
      expect(res.type, icon).toContain("image/png");
    }
    await page.goto(`${SITE}/`);
    expect((await get("/manifest.webmanifest")).status).toBe(404);
  });

  test("every training link on the old address goes straight to the same page on the new one, with no questions", async ({ page }) => {
    await seed(page, SITE); // even with progress saved on the old address: everyone starts new
    for (const path of ["/study/drop", "/iq", "/shots", "/progress", "/playbook"]) {
      await page.goto(`${SITE}${path}`);
      await expect(page).toHaveURL(`${APP}${path}`);
    }
    await expect(page.getByText(/has a new home/)).toHaveCount(0);
    await expect(page.getByTestId("install-first")).toBeVisible(); // a clean start on the new address
  });

  test("nothing in a link can change what is saved", async ({ page }) => {
    // the old one-tap move read progress from the link. That door is closed.
    await page.goto(`${APP}/playbook#move=${Buffer.from(JSON.stringify({ app: "btc-ballers-iq", v: 1, mastery: { v: 1, concepts: { drop: record } } })).toString("base64url")}`);
    await expect(page.getByTestId("install-first")).toBeVisible(); // still a brand new athlete
    expect(await page.evaluate(() => Object.keys(JSON.parse(window.localStorage.getItem("btc-mastery-v1") ?? '{"concepts":{}}').concepts).length)).toBe(0);
  });

  test("the install page names the app and gives steps", async ({ page }) => {
    await page.goto(`${APP}/install`);
    await expect(page).toHaveTitle("Install BTC Ballers IQ");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Get BTC Ballers IQ on your device.");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://btcballers.training/install");
    for (const name of ["iPhone and iPad", "Android phone or tablet", "Mac, using Safari", "Computer or Chromebook, using Chrome or Edge"]) await expect(page.getByText(name, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/offline/i)).toHaveCount(0); // not promised until it is built
    // the iPhone steps match what an iPhone shows today: three dots, Share, Add to Home Screen
    await page.getByText("iPhone and iPad", { exact: true }).first().click();
    for (const step of [/tap the three dots at the bottom right/, /Tap Share\./, /tap Add to Home Screen/]) await expect(page.getByText(step).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "overtimeincorporated@gmail.com" })).toHaveAttribute("href", /^mailto:overtimeincorporated@gmail\.com/);
  });

  test("an athlete with progress is told to save it before installing", async ({ page }) => {
    await seed(page, APP);
    await page.goto(`${APP}/install`);
    await expect(page.getByRole("heading", { name: "Save your progress first." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save a backup file" })).toBeVisible();
    // Coach T, 2026-12-01: one sentence and one button here. No Load, no private notes choice.
    await expect(page.getByText(/How do I feel/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Load a backup file" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Changing devices?" })).toHaveCount(0);
  });
});
