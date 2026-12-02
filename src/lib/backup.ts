// Progress backup: one file an athlete can save and load on another device. No account.
//
// The file holds answers, scores, makes, session check-ins, and the nickname and jersey number
// the athlete chose. No real name is asked for, no email, no account.
// A check-in has a sentence the athlete wrote, so the file is theirs to keep private.
// A file being loaded is never trusted: it is size-checked, parsed as plain JSON, and every part
// goes through the same checks as data already on the device. Anything that does not look right
// is dropped. Nothing in a file is ever run or put on the page as HTML.

import { parseStore, type MasteryStore, type Summary } from "@/lib/mastery";
import { cleanLogo, cleanLook, cleanName, cleanNumber, device, UID, type Look } from "@/lib/device";
import { cleanFeatured } from "@/lib/featured";
import { dayKey, EMPTY_SHOTS, foldOld, loadShots, mergeShots, parseShots, saveShots, SHOTS_KEY, type ShotStore } from "@/lib/shots";
import { CLOCK_MODES, MASTERY_KEY, MAX_READS, mergeTally, MODE_KEY, parseReads, parseTally, READS_KEY, TALLY_KEY, type ReadRecord, type Tally } from "@/lib/training";

export const BACKUP_APP = "btc-ballers-playbook";
export const BACKUP_VERSION = 1;
// Measured 2026-12-02: ten years of folded makes and a full answer history is about 2 MB. This
// leaves room above that, and is still small enough that a wrong file is turned away quickly.
export const MAX_BACKUP_BYTES = 4_000_000;
const QUIZ_KEY = "btc-playbook-quiz-v1";
const LAB_KEY = /^btc-(pnr-lab|lab-[a-z0-9-]{1,40})-v1$/;

export type QuizSave = { stars: Record<string, number>; xp: number; bestStreak: number };
// shots: the shot tracker. Older backups do not have it, and read as an empty tracker.
// tally: lifetime counts of right reads. They outlive the 1,500-answer history, so a badge earned from reads is never lost.
export type Progress = { mastery: MasteryStore; reads: ReadRecord[]; quiz: QuizSave; labs: Record<string, string[]>; clockMode: string | null; shots: ShotStore; tally?: Tally };
// athlete: whose backup this is. A nickname and a jersey number the athlete typed, and the
// permanent id of their profile. Older backups do not have it.
// uid: who the athlete is on every device (see device.ts). featured: the badges on their card.
export type BackupAthlete = { id: string; name: string; number: string; look?: Look; logo?: string; uid?: string; featured?: string[] };
export type Backup = Progress & { app: typeof BACKUP_APP; v: typeof BACKUP_VERSION; savedAt: number; athlete?: BackupAthlete };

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

export const makeBackup = (p: Progress, now: number, athlete?: BackupAthlete): Backup => ({ app: BACKUP_APP, v: BACKUP_VERSION, savedAt: now, ...(athlete ? { athlete } : {}), ...p });
const cleanAthlete = (raw: unknown): BackupAthlete | undefined => {
  if (!raw || typeof raw !== "object") return undefined;
  const a = raw as Record<string, unknown>;
  return typeof a.id === "string" && /^[a-z0-9]{4,16}$/.test(a.id) ? { id: a.id, name: cleanName(a.name), number: cleanNumber(a.number), ...(cleanLook(a.look) ? { look: cleanLook(a.look) } : {}), ...(cleanLogo(a.logo) ? { logo: cleanLogo(a.logo) } : {}), ...(typeof a.uid === "string" && UID.test(a.uid) ? { uid: a.uid } : {}), ...(cleanFeatured(a.featured).length ? { featured: cleanFeatured(a.featured) } : {}) } : undefined;
};

// Whose file is this, next to the athlete using the device now?
//   same: theirs. Load it.
//   new:  this player is brand new and empty, so the file sets them up. Load it.
//   other: it belongs to someone else, or it does not say whose it is and this player already
//          has work saved. Ask before anything is added.
export type Owner = "same" | "new" | "other";
export function whoseBackup(file: BackupAthlete | undefined, me: { uid?: string; name: string; number: string; untouched: boolean; hasProgress: boolean }): Owner {
  if (file?.uid && me.uid && file.uid === me.uid) return "same";
  if (me.untouched && !me.hasProgress) return "new";
  if (file && !(file.uid && me.uid) && file.name && file.name.toLowerCase() === me.name.toLowerCase() && file.number === me.number) return "same";
  return "other";
}
// The same progress with the "How do I feel?" notes left out, for a file that will be shared.
export const withoutCheckins = (p: Progress): Progress => ({ ...p, shots: { ...p.shots, checkins: {} } });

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
      ...(cleanAthlete(b.athlete) ? { athlete: cleanAthlete(b.athlete) } : {}),
      mastery: parseStore(JSON.stringify(b.mastery ?? null)),
      reads: parseReads(JSON.stringify(Array.isArray(b.reads) ? b.reads.slice(-MAX_READS) : [])),
      quiz: cleanQuiz(b.quiz),
      labs: cleanLabs(b.labs),
      clockMode: cleanMode(b.clockMode),
      shots: b.shots === undefined ? EMPTY_SHOTS : parseShots(JSON.stringify(b.shots)),
      ...(parseTally(JSON.stringify(b.tally ?? null)) ? { tally: parseTally(JSON.stringify(b.tally ?? null))! } : {}),
    },
  };
}

// Put a backup together with what is already on the device. Nothing is thrown away: for each
// concept the fuller record wins, answers from both are kept once each, and scores keep the best.
// `today` only decides which makes are old enough to fold before the two records are put together.
export function mergeProgress(here: Progress, file: Progress, today: string = dayKey(new Date())): Progress {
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
    shots: mergeShots(foldOld(here.shots, today), foldOld(file.shots, today)),
    // counted from each side's own history first, so reads this merge is about to drop are not lost from the count
    tally: mergeTally(mergeTally(here.tally ?? null, null, here.reads), mergeTally(file.tally ?? null, null, file.reads), reads),
  };
}

export const hasProgress = (p: Progress) => Object.keys(p.mastery.concepts).length > 0 || p.reads.length > 0 || p.quiz.xp > 0 || Object.keys(p.quiz.stars).length > 0 || p.shots.entries.length > 0 || Object.values(p.labs).some((l) => l.length > 0);

// ---- browser storage, for the athlete using the device now ----

export function loadProgress(): Progress {
  const json = (k: string): unknown => {
    try {
      return JSON.parse(device.get(k) ?? "null");
    } catch {
      return null;
    }
  };
  const labs: Record<string, unknown> = {};
  for (const k of device.names(LAB_KEY)) labs[k] = json(k);
  return { mastery: parseStore(device.get(MASTERY_KEY)), reads: parseReads(device.get(READS_KEY)), quiz: cleanQuiz(json(QUIZ_KEY)), labs: cleanLabs(labs), clockMode: cleanMode(device.get(MODE_KEY)), shots: loadShots(), ...(parseTally(device.get(TALLY_KEY)) ? { tally: parseTally(device.get(TALLY_KEY))! } : {}) };
}

// Returns false when the device would not save (private browsing, storage full).
// All or nothing (Codex review of 875816f): a browser saves each of these on its own, so one
// could fail after others had gone in. Every old value is remembered first, and if any one write
// fails they are all put back, so a failed load leaves the device exactly as it was.
export function saveProgress(p: Progress): boolean {
  const keys = [MASTERY_KEY, READS_KEY, QUIZ_KEY, ...Object.keys(p.labs), MODE_KEY, SHOTS_KEY, TALLY_KEY];
  const was = keys.map((k) => [k, device.get(k)] as const);
  // the IQ Game keeps a few fields of its own in this entry. Keep them, change only the scores.
  let old: Record<string, unknown> = {};
  try {
    old = JSON.parse(device.get(QUIZ_KEY) ?? "{}") ?? {};
  } catch {
    old = {};
  }
  const ok = [
    device.set(MASTERY_KEY, JSON.stringify(p.mastery)),
    device.set(READS_KEY, JSON.stringify(p.reads)),
    device.set(QUIZ_KEY, JSON.stringify({ ...old, ...p.quiz })),
    ...Object.entries(p.labs).map(([k, list]) => device.set(k, JSON.stringify(list))),
    p.clockMode ? device.set(MODE_KEY, p.clockMode) : true,
    saveShots(p.shots),
    p.tally ? device.set(TALLY_KEY, JSON.stringify(p.tally)) : true,
  ].every(Boolean);
  if (!ok) for (const [k, old] of was) if (old === null) device.remove(k); else device.set(k, old);
  window.dispatchEvent(new Event("btc-reads-changed"));
  return ok;
}

export const backupFileName = (now: number) => `btc-ballers-progress-${new Date(now).toISOString().slice(0, 10)}.json`;
