import { defineConfig } from "@playwright/test";

// Browser tests. They open the real pages the way an athlete does and fail if something is cut
// off, does not respond, or does not save. They need a production build first: npm run build.
// The phone size is an iPhone with Safari's bars taken off the height, because that is the
// screen an athlete actually gets.
const port = 3210;
const chrome = process.env.PW_CHROME; // only for machines that already have Chrome and cannot download a browser

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${port}`, launchOptions: chrome ? { executablePath: chrome } : {} },
  webServer: { command: `npx next start -p ${port}`, port, reuseExistingServer: !process.env.CI, timeout: 60_000 },
  projects: [
    { name: "phone", use: { browserName: "chromium", viewport: { width: 393, height: 660 }, isMobile: true, hasTouch: true } },
    { name: "laptop", use: { browserName: "chromium", viewport: { width: 1280, height: 720 } } },
  ],
});
