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
    await expect(page.getByRole("heading", { name: /Today.s training/ })).toBeVisible();
    await expect(page.locator("header").getByRole("link", { name: "Programs" })).toHaveCount(0);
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

  test("an old training link with nothing saved goes straight to the same page on the new address", async ({ page }) => {
    await page.goto(`${SITE}/study/drop`);
    await expect(page).toHaveURL(`${APP}/study/drop`);
    await expect(page.getByRole("heading", { level: 1, name: "Drop" })).toBeVisible();
  });

  test("an athlete with progress on the old address is asked first, and one tap brings it along", async ({ page }) => {
    await seed(page, SITE);
    await page.goto(`${SITE}/iq`);
    await expect(page).toHaveURL(`${SITE}/iq`); // not redirected
    await expect(page.getByRole("heading", { name: /has a new home/ })).toBeVisible();
    await page.getByRole("button", { name: /Move my progress/ }).click();

    await expect(page).toHaveURL(`${APP}/playbook`); // arrived, and the data is out of the address bar
    await expect(page.getByText(/Your progress is here\. 2 terms on record/)).toBeVisible();
    const there = await page.evaluate(() => ({ m: JSON.parse(window.localStorage.getItem("btc-mastery-v1")!), q: JSON.parse(window.localStorage.getItem("btc-playbook-quiz-v1")!) }));
    expect(Object.keys(there.m.concepts).sort()).toEqual(["drop", "ice"]);
    expect(there.m.concepts.drop).toMatchObject({ box: 1, total: 3, correct: 2 });
    expect(there.q).toMatchObject({ xp: 140, bestStreak: 5, stars: { rookie: 3 } });
    await expect(page.getByText(/2 things are due|Nothing is due right now/)).toBeVisible(); // Today knows this athlete

    // refreshing does not load it twice
    await page.reload();
    expect(await page.evaluate(() => JSON.parse(window.localStorage.getItem("btc-mastery-v1")!).concepts.drop.total)).toBe(3);

    // nothing was deleted from the old address, and next time it goes straight across
    await page.goto(`${SITE}/lab`);
    await expect(page).toHaveURL(`${APP}/lab`);
  });

  test("Not now keeps the athlete training where they are", async ({ page }) => {
    await seed(page, SITE);
    await page.goto(`${SITE}/iq`);
    await page.getByRole("button", { name: "Not now" }).click();
    await expect(page.getByRole("heading", { name: "Climb the depth chart." })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Climb the depth chart." })).toBeVisible(); // not asked again this visit
    await expect(page).toHaveURL(`${SITE}/iq`);
  });

  test("a link that carries something other than clean progress changes nothing", async ({ page }) => {
    await page.goto(`${APP}/playbook#move=${Buffer.from(JSON.stringify({ app: "something-else", mastery: { v: 1, concepts: { drop: record } } })).toString("base64url")}`);
    await expect(page.getByText("New here? Start with Quick.")).toBeVisible();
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
  });

  test("an athlete with progress is told to save it before installing", async ({ page }) => {
    await seed(page, APP);
    await page.goto(`${APP}/install`);
    await expect(page.getByRole("heading", { name: "Save your progress first." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save a backup file" })).toBeVisible();
  });
});
