// Progress backup: one file an athlete can save and load on another device. No account.
//
// The file holds answers, scores, makes and session check-ins. No name, no email, no account.
// A check-in has a sentence the athlete wrote, so the file is theirs to keep private.
// A file being loaded is never trusted: it is size-checked, parsed as plain JSON, and every part
// goes through the same checks as data already on the device. Anything that does not look right
// is dropped. Nothing in a file is ever run or put on the page as HTML.

import { parseStore, type MasteryStore, type Summary } from "@/lib/mastery";
import { EMPTY_SHOTS, loadShots, mergeShots, parseShots, saveShots, type ShotStore } from "@/lib/shots";
import { CLOCK_MODES, MASTERY_KEY, MAX_READS, MODE_KEY, parseReads, READS_KEY, type ReadRecord } from "@/lib/training";

export const BACKUP_APP = "btc-ballers-playbook";
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 2_000_000; // a full history is well under this
const QUIZ_KEY = "btc-playbook-quiz-v1";
const LAB_KEY = /^btc-(pnr-lab|lab-[a-z0-9-]{1,40})-v1$/;

export type QuizSave = { stars: Record<string, number>; xp: number; bestStreak: number };
// shots: the shot tracker. Older backups do not have it, and read as an empty tracker.
export type Progress = { mastery: MasteryStore; reads: ReadRecord[]; quiz: QuizSave; labs: Record<string, string[]>; clockMode: string | null; shots: ShotStore };
export type Backup = Progress & { app: typeof BACKUP_APP; v: typeof BACKUP_VERSION; savedAt: number };

const whole = (n: unknown, max: number) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.min(max, Math.floor(n)) : 0);
const shortId = (s: unknown): s is string => typeof s === "string" && /^[a-z0-9-]{1,40}$/.test(s);

export function cleanQuiz(raw: unknown): QuizSave {
  const q = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const stars: Record<string, number> = {};
  if (q.stars && typeof q.stars === "object") for (const [k, v] of Object.entries(q.stars as Record<string, unknown>)) if (shortId(k)) stars[k] = whole(v, 3);
  return { stars, xp: whole(q.xp, 10_000_000), bestStreak: whole(q.bestStreak, 100_000) };
}
export function cleanLabs(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (LAB_KEY.test(k) && Array.isArray(v)) out[k] = [...new Set(v.filter(shortId))].slice(0, 100);
  return out;
}
const cleanMode = (m: unknown): string | null => (CLOCK_MODES.some((x) => x.id === m) ? (m as string) : null);

export const makeBackup = (p: Progress, now: number): Backup => ({ app: BACKUP_APP, v: BACKUP_VERSION, savedAt: now, ...p });

export type ReadResult = { ok: true; backup: Backup } | { ok: false; why: string };
// Check a file's text. On success every part has been cleaned and is safe to merge.
export function readBackup(text: string): ReadResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, why: "That file is too big to be a progress backup." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, why: "That file could not be read. Pick the backup file this site saved." };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, why: "That file is not a progress backup." };
  const b = raw as Record<string, unknown>;
  if (b.app !== BACKUP_APP) return { ok: false, why: "That file is not a BTC Ballers progress backup." };
  if (b.v !== BACKUP_VERSION) return { ok: false, why: "That backup was made by a newer version of this site. Update the page and try again." };
  return {
    ok: true,
    backup: {
      app: BACKUP_APP,
      v: BACKUP_VERSION,
      savedAt: whole(b.savedAt, 8.64e15),
      mastery: parseStore(JSON.stringify(b.mastery ?? null)),
      reads: parseReads(JSON.stringify(Array.isArray(b.reads) ? b.reads.slice(-MAX_READS) : [])),
      quiz: cleanQuiz(b.quiz),
      labs: cleanLabs(b.labs),
      clockMode: cleanMode(b.clockMode),
      shots: b.shots === undefined ? EMPTY_SHOTS : parseShots(JSON.stringify(b.shots)),
    },
  };
}

// Put a backup together with what is already on the device. Nothing is thrown away: for each
// concept the fuller record wins, answers from both are kept once each, and scores keep the best.
export function mergeProgress(here: Progress, file: Progress): Progress {
  const concepts: Record<string, Summary> = { ...here.mastery.concepts };
  for (const [k, s] of Object.entries(file.mastery.concepts)) {
    const had = concepts[k];
    if (!had || s.total > had.total || (s.total === had.total && s.lastAt > had.lastAt)) concepts[k] = s;
  }
  const seen = new Set<string>();
  const key = (r: ReadRecord) => r.id ?? `${r.at}|${r.game}|${r.play}|${r.read}`;
  const reads = [...here.reads, ...file.reads]
    .filter((r) => (seen.has(key(r)) ? false : (seen.add(key(r)), true)))
    .sort((a, b) => a.at - b.at)
    .slice(-MAX_READS);
  const stars: Record<string, number> = { ...here.quiz.stars };
  for (const [k, n] of Object.entries(file.quiz.stars)) stars[k] = Math.max(stars[k] ?? 0, n);
  const labs: Record<string, string[]> = { ...here.labs };
  for (const [k, list] of Object.entries(file.labs)) labs[k] = [...new Set([...(labs[k] ?? []), ...list])];
  return {
    mastery: { v: 1, concepts, migrated: true },
    reads,
    quiz: { stars, xp: Math.max(here.quiz.xp, file.quiz.xp), bestStreak: Math.max(here.quiz.bestStreak, file.quiz.bestStreak) },
    labs,
    clockMode: here.clockMode ?? file.clockMode,
    shots: mergeShots(here.shots, file.shots),
  };
}

// ---- browser storage ----

export function loadProgress(): Progress {
  const get = (k: string) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return null;
    }
  };
  const json = (k: string): unknown => {
    try {
      return JSON.parse(get(k) ?? "null");
    } catch {
      return null;
    }
  };
  const labs: Record<string, unknown> = {};
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && LAB_KEY.test(k)) labs[k] = json(k);
    }
  } catch {
    // private browsing: nothing saved
  }
  return { mastery: parseStore(get(MASTERY_KEY)), reads: parseReads(get(READS_KEY)), quiz: cleanQuiz(json(QUIZ_KEY)), labs: cleanLabs(labs), clockMode: cleanMode(get(MODE_KEY)), shots: loadShots() };
}

// Returns false when the device would not save (private browsing, storage full).
export function saveProgress(p: Progress): boolean {
  try {
    window.localStorage.setItem(MASTERY_KEY, JSON.stringify(p.mastery));
    window.localStorage.setItem(READS_KEY, JSON.stringify(p.reads));
    // the IQ Game keeps a few fields of its own in this entry. Keep them, change only the scores.
    let old: Record<string, unknown> = {};
    try {
      old = JSON.parse(window.localStorage.getItem(QUIZ_KEY) ?? "{}") ?? {};
    } catch {
      old = {};
    }
    window.localStorage.setItem(QUIZ_KEY, JSON.stringify({ ...old, ...p.quiz }));
    for (const [k, list] of Object.entries(p.labs)) window.localStorage.setItem(k, JSON.stringify(list));
    if (p.clockMode) window.localStorage.setItem(MODE_KEY, p.clockMode);
    if (!saveShots(p.shots)) return false;
    window.dispatchEvent(new Event("btc-reads-changed"));
    return true;
  } catch {
    return false;
  }
}

export const backupFileName = (now: number) => `btc-ballers-progress-${new Date(now).toISOString().slice(0, 10)}.json`;
