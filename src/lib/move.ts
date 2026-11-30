// Moving progress from the old address to the app's new one, in one tap.
//
// Progress is saved per address, so what an athlete earned on btcballers.fit is not on
// btcballers.training. The move puts their mastery, stars and XP into the part of a link after
// the # sign. Browsers never send that part to any server, so the data goes from the old page
// straight to the new one and nowhere else. The new page treats it exactly like a backup file:
// checked, cleaned, and merged with whatever is already there.
//
// The answer-by-answer history is left out to keep the link short, and so are session check-ins,
// because an athlete wrote those in their own words. The backup file carries both.

import { makeBackup, readBackup, type Backup, type Progress } from "@/lib/backup";

export const MOVE_PREFIX = "#move=";
export const MOVED_KEY = "btc-moved-v1"; // set on the old address once progress has been sent
export const MAX_MOVE_CHARS = 60_000;

const toB64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

export const hasProgress = (p: Progress) => Object.keys(p.mastery.concepts).length > 0 || p.reads.length > 0 || p.quiz.xp > 0 || Object.keys(p.quiz.stars).length > 0 || Object.keys(p.shots.days).length > 0 || p.shots.sets.length > 0 || Object.values(p.labs).some((l) => l.length > 0);

// The link fragment that carries progress, or null when it would be too long to be safe.
export function moveFragment(p: Progress, now: number): string | null {
  const text = toB64(JSON.stringify(makeBackup({ ...p, reads: [], shots: { ...p.shots, checkins: {} } }, now)));
  return text.length > MAX_MOVE_CHARS ? null : `${MOVE_PREFIX}${text}`;
}

// Read progress out of a link fragment. Anything that is not a clean backup gives null.
export function readMove(hash: string): Backup | null {
  if (!hash.startsWith(MOVE_PREFIX) || hash.length > MAX_MOVE_CHARS + MOVE_PREFIX.length) return null;
  try {
    const got = readBackup(fromB64(hash.slice(MOVE_PREFIX.length)));
    return got.ok ? got.backup : null;
  } catch {
    return null;
  }
}
