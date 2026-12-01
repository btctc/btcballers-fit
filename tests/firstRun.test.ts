// The install page tells someone who opened the link inside another app to open it in a real browser.
// These browser names are examples of the kind each app sends. None of this was checked on a real phone.
import { describe, expect, it } from "vitest";
import { insideAnotherApp } from "@/lib/firstRun";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
describe("a link opened inside another app", () => {
  it("is spotted for the apps people share links in", () => {
    for (const ua of [
      `${IPHONE} Mobile/15E148 Instagram 330.0.0.0`,
      `${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/460.0.0;FBBV/1]`,
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/125.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/460.0.0;]",
      `${IPHONE} Mobile/15E148 musical_ly_34.0.0 BytedanceWebview/d8a21c6`,
      `${IPHONE} Mobile/15E148 Snapchat/12.90.0`,
      `${IPHONE} Mobile/15E148 Twitter for iPhone/10.40`,
    ])
      expect(insideAnotherApp(ua), ua).toBe(true);
  });
  it("leaves Safari, Chrome and the installed app alone", () => {
    for (const ua of [
      `${IPHONE} Version/17.5 Mobile/15E148 Safari/604.1`,
      `${IPHONE} CriOS/125.0.6422.80 Mobile/15E148 Safari/604.1`,
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0",
    ])
      expect(insideAnotherApp(ua), ua).toBe(false);
  });
});
