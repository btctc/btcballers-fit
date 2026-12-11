import { conceptKeyFor } from "@/lib/conceptIds";
import { EMPTY_STORE, parseStore, record, storeFromReads, withOldQuizProgress, type MasteryStore } from "@/lib/mastery";
import { device } from "@/lib/device";
// Training settings and the athlete's read history. Everything stays in this browser.
// No names, no accounts, nothing is sent anywhere.

export type ClockModeId = "study" | "rookie" | "sixth" | "starter" | "captain" | "allstar" | "hof";
export type ClockMode = { id: ClockModeId; name: string; seconds: number | null; purpose: string };

// Starting points from Coach T's directive of 2026-11-29. They are meant to be tuned with real athletes.
export const CLOCK_MODES: ClockMode[] = [
  { id: "study", name: "Study", seconds: null, purpose: "No clock. Understand the concept." },
  { id: "rookie", name: "Rookie", seconds: 12, purpose: "Learn to recognize it." },
  { id: "sixth", name: "Sixth Man", seconds: 10, purpose: "Build familiarity." },
  { id: "starter", name: "Starter", seconds: 8, purpose: "Recognize it faster." },
  { id: "captain", name: "Captain", seconds: 6, purpose: "Quicker reads." },
  { id: "allstar", name: "All-Star", seconds: 4, purpose: "See the advantage right away." },
  { id: "hof", name: "Hall of Fame", seconds: 3, purpose: "Game speed decisions." },
];
export const DEFAULT_MODE: ClockModeId = "rookie";
// Answers written as sentences have to be read first, so the clock never goes below this for them.
export const TEXT_FLOOR = 5;

// The labs run on a shot clock. Coach T, 2026-11-29: the first lab clock was too fast, give a
// 24 or 30 second shot clock. So Rookie gets the 30, Sixth Man the 24, Starter the 14 a team
// gets after an offensive rebound, and it tightens from there. Still his to tune.
export const TAP_SECONDS: Partial<Record<ClockModeId, number>> = { rookie: 30, sixth: 24, starter: 14, captain: 10, allstar: 6, hof: 4 };

export const modeById = (id: string): ClockMode => CLOCK_MODES.find((m) => m.id === id) ?? CLOCK_MODES.find((m) => m.id === DEFAULT_MODE)!;
// "text" answers are sentences to read. "tap" answers are places on the court.
export const secondsFor = (id: string, kind: "text" | "tap"): number | null => {
  const s = modeById(id).seconds;
  if (s === null) return null;
  return kind === "text" ? Math.max(TEXT_FLOOR, s) : TAP_SECONDS[modeById(id).id] ?? s;
};

// One decision an athlete made. Accuracy and speed are kept apart on purpose:
// a fast wrong answer is not better than a slower right one.
export type ReadRecord = {
  game: "5on5" | "lab" | "iq" | "film";
  play: string; // play, lab or level id
  concepts?: string[]; // the terms this decision tests, by name
  conceptIds?: string[]; // the same terms by permanent ID, so a renamed term keeps its history. Added 2026-11-30.
  read: string; // which coverage or read was shown
  correct: boolean; // kept so old records still read. New code asks succeeded() and failed() instead.
  // --- added in version 2. Old records do not have these. ---
  v?: 2;
  id?: string; // one per attempt
  action?: string; // what the athlete chose: a lab choice, an answer, a term
  grade?: DecisionGrade; // labs only. A tactical decision is not just right or wrong.
  score?: number; // 0 to 1. See GRADE_SCORE.
  kind?: AttemptKind; // a replay is the athlete exploring, and never counts for or against them
  format?: "tap" | "choice" | "vocab";
  timedOut: boolean;
  ms: number | null; // time from the freeze to the answer. null when there was no way to measure it
  mode: ClockModeId;
  at: number; // when, in ms since 1970
};

// A tactical decision has five grades. Vocabulary stays right or wrong.
export type DecisionGrade = "Optimal" | "Strong" | "Acceptable" | "Risky" | "Poor";
// DRAFT for Coach T to approve: how much each grade is worth, and where success and failure sit.
export const GRADE_SCORE: Record<DecisionGrade, number> = { Optimal: 1, Strong: 0.8, Acceptable: 0.5, Risky: 0.25, Poor: 0 };
export const SUCCESS_AT = 0.8; // Optimal and Strong count as getting it right
export const FAIL_AT = 0.25; // Risky and Poor count as a miss. Acceptable is neither: it does not move mastery either way.
// assessment: the first answer to a question. replay: trying another choice to see what happens.
export type AttemptKind = "assessment" | "replay";

const scoreFor = (r: ReadRecord) => r.score ?? (r.correct ? 1 : 0);
export const counts = (r: ReadRecord) => r.kind !== "replay";
export const succeeded = (r: ReadRecord) => scoreFor(r) >= SUCCESS_AT;
export const failed = (r: ReadRecord) => r.timedOut || scoreFor(r) <= FAIL_AT;

export const MODE_KEY = "btc-clock-mode-v1";
export const READS_KEY = "btc-reads-v1";
export const MAX_READS = 1500; // the oldest are dropped past this, so storage never fills up

export function addRead(list: ReadRecord[], r: ReadRecord): ReadRecord[] {
  return [...list, r].slice(-MAX_READS);
}

// ---- lifetime counts (2026-12-02) ----
// The history above is cut at 1,500 answers so storage never fills. A badge that counts right
// reads was counting only what was still in that history, so an athlete who kept training could
// watch a badge they had earned go dark. These counts are kept on their own and never go down.
//
// Each device keeps its own count (Codex review of 875816f). A phone and a laptop that both
// train and only meet in a backup now and then each add to their own line, and the total is the
// lines added up. A device only ever adds to its own line, so putting two copies together is
// "the larger number on each line": nothing is counted twice and nothing either device did is
// lost. One count for the whole athlete could not do that: the larger one won and the other
// device's extra reads were dropped.
//   by      right reads for ever, a line per device: in the Film Room, and anywhere on the court.
//           "shared" is what was already counted before devices had lines of their own.
//   marks   the day a count first reached a badge's number, as "film:25" -> "2026-12-02"
// A replay never counts, here or anywhere.
export type TallyMeasure = "film" | "court";
export type Tally = { v: 2; by: Record<string, Record<TallyMeasure, number>>; marks: Record<string, string> };
export const TALLY_KEY = "btc-read-tally-v1";
export const ORIGIN_KEY = "btc-origin-v1";
export const SHARED = "shared";
export const EMPTY_TALLY: Tally = { v: 2, by: {}, marks: {} };
export const TALLY_OF: Record<TallyMeasure, (r: ReadRecord) => boolean> = { film: (r) => r.game === "film", court: (r) => r.game !== "iq" };
// the numbers the read badges are earned at. A test keeps this in step with the badge list.
export const TALLY_TARGETS: Record<TallyMeasure, number[]> = { film: [25], court: [100] };
const MEASURES = Object.keys(TALLY_OF) as TallyMeasure[];
const ORIGIN = /^[a-z0-9]{6,16}$/;
const MAX_ORIGINS = 64;
const SANE_AT = Date.UTC(2020, 0, 1); // a read with no real time on it cannot date anything
const dayOf = (at: number) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const rightReads = (list: ReadRecord[], m: TallyMeasure) => list.filter((r) => counts(r) && succeeded(r) && TALLY_OF[m](r)).sort((a, b) => a.at - b.at);
// every line added up
export const tallyTotal = (t: Tally | null | undefined, m: TallyMeasure) => Object.values(t?.by ?? {}).reduce((n, line) => n + (line[m] ?? 0), 0);
const lineOf = (t: Tally, k: string): Record<TallyMeasure, number> => t.by[k] ?? { film: 0, court: 0 };
const copy = (t: Tally | null): Tally => ({ v: 2, by: Object.fromEntries(Object.entries(t?.by ?? {}).map(([k, line]) => [k, { ...line }])), marks: { ...(t?.marks ?? {}) } });

export function parseTally(raw: string | null): Tally | null {
  try {
    const t = JSON.parse(raw ?? "null");
    if (!t || typeof t !== "object" || (t.v !== 1 && t.v !== 2)) return null;
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.min(Math.floor(x), 10_000_000) : 0);
    const marks: Record<string, string> = {};
    if (t.marks && typeof t.marks === "object") for (const [k, v] of Object.entries(t.marks)) if (/^(film|court):\d{1,7}$/.test(k) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) marks[k] = v;
    const by: Tally["by"] = {};
    // the first version kept one count for the whole athlete. It becomes the shared line.
    if (t.v === 1) by[SHARED] = { film: n(t.film), court: n(t.court) };
    else if (t.by && typeof t.by === "object")
      for (const [k, line] of Object.entries(t.by).slice(0, MAX_ORIGINS)) if ((k === SHARED || ORIGIN.test(k)) && line && typeof line === "object") by[k] = { film: n((line as Record<string, unknown>).film), court: n((line as Record<string, unknown>).court) };
    return { v: 2, by, marks };
  } catch {
    return null;
  }
}
// The counts after one more read made on this device. `before` is the history as it stood
// before `r` was added. With no `r` it only brings the counts up to what the history shows,
// which is how an athlete who was training before this existed gets their start.
export function growTally(had: Tally | null, before: ReadRecord[], r?: ReadRecord, origin: string = SHARED): Tally {
  const next = copy(had);
  for (const m of MEASURES) {
    const live = rightReads(before, m);
    const base = tallyTotal(next, m);
    // right reads the history shows that no line has counted yet: they go on the shared line
    if (live.length > base) next.by[SHARED] = { ...lineOf(next, SHARED), [m]: lineOf(next, SHARED)[m] + live.length - base };
    const start = Math.max(base, live.length);
    const one = r && counts(r) && succeeded(r) && TALLY_OF[m](r) ? 1 : 0;
    if (one) next.by[origin] = { ...lineOf(next, origin), [m]: lineOf(next, origin)[m] + 1 };
    for (const t of TALLY_TARGETS[m]) {
      const key = `${m}:${t}`;
      if (next.marks[key] || start + one < t) continue;
      // reached just now: today's read is the one. Reached earlier: the read that did it, if it is still in the history.
      const at = one && start < t ? r!.at : live.length >= t ? live[t - 1].at : 0;
      if (at >= SANE_AT) next.marks[key] = dayOf(at);
    }
  }
  return next;
}
// Two copies of one athlete's counts, and the history they now share. On each device's line the
// larger number is the truth, because only that device ever adds to it.
export function mergeTally(a: Tally | null, b: Tally | null, reads: ReadRecord[]): Tally {
  const both: Tally = { v: 2, by: {}, marks: {} };
  for (const t of [a, b]) for (const [k, line] of Object.entries(t?.by ?? {})) both.by[k] = { film: Math.max(both.by[k]?.film ?? 0, line.film), court: Math.max(both.by[k]?.court ?? 0, line.court) };
  const out = growTally(both, reads);
  for (const t of [a, b]) for (const [k, day] of Object.entries(t?.marks ?? {})) if (!out.marks[k] || day < out.marks[k]) out.marks[k] = day;
  return out;
}
// The count to show: never less than the history holds, never less than what was counted before.
export const lifetime = (tally: Tally | null | undefined, reads: ReadRecord[], m: TallyMeasure) => Math.max(tallyTotal(tally, m), rightReads(reads, m).length);
export function loadTally(): Tally | null {
  try {
    return parseTally(device.get(TALLY_KEY));
  } catch {
    return null;
  }
}
// This device's own line. A random name made here once. It is not the athlete and not the phone:
// it only keeps two devices' counts apart, and it goes nowhere but the athlete's own backup file.
export function originId(): string {
  try {
    const had = device.get(ORIGIN_KEY);
    if (had && ORIGIN.test(had)) return had;
    const bytes = new Uint8Array(10);
    crypto.getRandomValues(bytes);
    const made = Array.from(bytes, (x) => (x % 36).toString(36)).join("");
    return device.set(ORIGIN_KEY, made) ? made : SHARED;
  } catch {
    return SHARED;
  }
}

// Only keep entries that look right. Stored data can be edited by hand or left over from an old version.
export function parseReads(raw: string | null): ReadRecord[] {
  try {
    const list: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(list)) return [];
    return list.filter(
      (r): r is ReadRecord =>
        !!r &&
        typeof r === "object" &&
        (r.game === "5on5" || r.game === "lab" || r.game === "iq" || r.game === "film") &&
        (r.concepts === undefined || (Array.isArray(r.concepts) && r.concepts.length <= 12 && r.concepts.every((c: unknown) => typeof c === "string" && c.length <= 60))) &&
        (r.conceptIds === undefined || (Array.isArray(r.conceptIds) && r.conceptIds.length <= 12 && r.conceptIds.every((c: unknown) => typeof c === "string" && c.length <= 60))) &&
        typeof r.play === "string" &&
        typeof r.read === "string" &&
        typeof r.correct === "boolean" &&
        (r.score === undefined || (typeof r.score === "number" && r.score >= 0 && r.score <= 1)) &&
        (r.grade === undefined || r.grade in GRADE_SCORE) &&
        (r.kind === undefined || r.kind === "assessment" || r.kind === "replay") &&
        (r.action === undefined || (typeof r.action === "string" && r.action.length <= 80)) &&
        typeof r.timedOut === "boolean" &&
        (r.ms === null || (typeof r.ms === "number" && r.ms >= 0)) &&
        CLOCK_MODES.some((m) => m.id === r.mode) &&
        typeof r.at === "number",
    );
  } catch {
    return [];
  }
}

export type ReadSummary = { total: number; correct: number; accuracy: number | null; timedOut: number; avgCorrectMs: number | null };
export function summarize(all: ReadRecord[]): ReadSummary {
  const list = all.filter(counts); // replays are exploring, not answers
  const right = list.filter(succeeded);
  const timed = right.filter((r) => r.ms !== null);
  return {
    total: list.length,
    correct: right.length,
    accuracy: list.length ? right.length / list.length : null, // null means "no reads yet", never a made-up number
    timedOut: list.filter((r) => r.timedOut).length,
    avgCorrectMs: timed.length ? Math.round(timed.reduce((s, r) => s + (r.ms ?? 0), 0) / timed.length) : null,
  };
}

// ---- browser storage (safe to call anywhere; does nothing on the server or in private browsing) ----

export function loadReads(): ReadRecord[] {
  try {
    return parseReads(device.get(READS_KEY));
  } catch {
    return [];
  }
}
export const readRaw = (): string => {
  try {
    return device.get(READS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
};
const CHANGED = "btc-reads-changed";
export const onReadsChange = (fn: () => void) => {
  window.addEventListener(CHANGED, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(CHANGED, fn);
    window.removeEventListener("storage", fn);
  };
};
export function eraseReads() {
  try {
    device.remove(READS_KEY);
    device.remove(TALLY_KEY); // "Erase my progress" means all of it
    device.set(MASTERY_KEY, JSON.stringify({ ...EMPTY_STORE, migrated: true }));
  } catch {
    // nothing saved, nothing to erase
  }
  window.dispatchEvent(new Event(CHANGED));
}
export const rightNow = (): number => Date.now();

export const MASTERY_KEY = "btc-mastery-v1";
const OLD_QUIZ_KEY = "btc-playbook-quiz-v1";
export const masteryRaw = (): string => {
  try {
    return device.get(MASTERY_KEY) ?? "";
  } catch {
    return "";
  }
};
// The mastery record. The first time, it is built from the history already on the device and
// from the IQ Game's older progress, so nobody starts over.
export function loadMastery(): MasteryStore {
  try {
    const raw = device.get(MASTERY_KEY);
    let store = raw ? parseStore(raw) : storeFromReads(loadReads());
    if (!store.migrated) {
      let terms: Record<string, number> = {};
      try {
        terms = JSON.parse(device.get(OLD_QUIZ_KEY) ?? "{}").terms ?? {};
      } catch {
        // no older progress to carry over
      }
      store = withOldQuizProgress(store, terms, Date.now());
      device.set(MASTERY_KEY, JSON.stringify(store));
      window.dispatchEvent(new Event(CHANGED));
    }
    return store;
  } catch {
    return EMPTY_STORE;
  }
}
export function saveRead(r: ReadRecord) {
  try {
    const before = loadReads();
    // Mastery is read before the new answer is saved. A player with no mastery record gets one
    // built from the history, and that history must not hold this answer yet, or the answer is
    // counted twice (Codex review of 9341afb, 2026-12-10).
    const mastery = loadMastery();
    // counted before the history is cut, so a read that falls off the end is still counted
    device.set(TALLY_KEY, JSON.stringify(growTally(loadTally(), before, r, originId())));
    device.set(READS_KEY, JSON.stringify(addRead(before, r)));
    // mastery is kept on its own, so it survives when old history is dropped
    device.set(MASTERY_KEY, JSON.stringify(record(mastery, r)));
    window.dispatchEvent(new Event(CHANGED));
  } catch {
    // private browsing: history just does not save
  }
}

// Timing helpers, so the games never read the clock while they are drawing.
export const stamp = (): number => performance.now();
export function logRead(r: Omit<ReadRecord, "ms" | "at" | "v" | "id" | "correct" | "score"> & { correct?: boolean }, since: number | null) {
  const at = Date.now();
  // a lab decision is scored from its grade. Everything else is right or wrong.
  const score = r.timedOut ? 0 : r.grade ? GRADE_SCORE[r.grade] : r.correct ? 1 : 0;
  saveRead({
    ...r,
    v: 2,
    id: `${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    conceptIds: r.concepts?.map(conceptKeyFor),
    kind: r.kind ?? "assessment",
    score,
    correct: score >= SUCCESS_AT,
    ms: since === null ? null : Math.round(performance.now() - since),
    at,
  });
}
