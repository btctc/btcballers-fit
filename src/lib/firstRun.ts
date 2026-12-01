// A brand new person, in a browser tab.
//
// Coach T, 2026-11-30: someone made a player in the browser, then installed the app, and the app
// started empty. A browser tab and the installed app do not share what is saved.
// Coach T, 2026-12-01: when the app is shared, it has to say "install first" clearly, on whatever
// page the link opens, before anyone starts setting up a player on the website.
//
// One rule, used by the panel at the top of every page, by Today and by My Player, so they can
// never disagree about who is new.
import { hasProgress, loadProgress } from "@/lib/backup";
import { device, inApp, isUntouched, listProfiles } from "@/lib/device";

export const SKIP_KEY = "btc-make-player-later-v1"; // kept per athlete, like every other record
const EVENT = "btc-first-run";

// No nickname, number or avatar yet, and they have not said "later".
export const isNewHere = (): boolean => isUntouched(listProfiles().active) && !device.get(SKIP_KEY);
// New, in a browser tab, with nothing done yet: this is who gets told to install first.
export const shouldInstallFirst = (): boolean => !inApp() && isNewHere() && !hasProgress(loadProgress());

// "Just let me play", "Later" and "Try it in this browser first" all mean the same thing: stop asking.
export function skipSetup() {
  device.set(SKIP_KEY, "1");
  window.dispatchEvent(new Event(EVENT));
}
export const onFirstRunChange = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
};

// A link tapped inside Instagram, Facebook, TikTok and the like opens in that app's own small
// browser, which cannot put anything on the home screen. Coach T shares the app by link, so the
// install page says so. Worked out from the browser's name only. NOT yet checked on a real phone.
export const insideAnotherApp = (ua: string): boolean => /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|\bLine\/|LinkedInApp|Pinterest|Twitter/i.test(ua);
