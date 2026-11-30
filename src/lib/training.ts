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

export const modeById = (id: string): ClockMode => CLOCK_MODES.find((m) => m.id === id) ?? CLOCK_MODES.find((m) => m.id === DEFAULT_MODE)!;
// "text" answers are sentences to read. "tap" answers are places on the court.
export const secondsFor = (id: string, kind: "text" | "tap"): number | null => {
  const s = modeById(id).seconds;
  return s === null ? null : kind === "text" ? Math.max(TEXT_FLOOR, s) : s;
};

// One decision an athlete made. Accuracy and speed are kept apart on purpose:
// a fast wrong answer is not better than a slower right one.
export type ReadRecord = {
  game: "5on5" | "lab" | "iq";
  play: string; // play, lab or level id
  concepts?: string[]; // the terms this decision tests, by name
  read: string; // which coverage or read was shown
  correct: boolean;
  timedOut: boolean;
  ms: number | null; // time from the freeze to the answer. null when there was no way to measure it
  mode: ClockModeId;
  at: number; // when, in ms since 1970
};

export const MODE_KEY = "btc-clock-mode-v1";
export const READS_KEY = "btc-reads-v1";
export const MAX_READS = 1500; // the oldest are dropped past this, so storage never fills up

export function addRead(list: ReadRecord[], r: ReadRecord): ReadRecord[] {
  return [...list, r].slice(-MAX_READS);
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
        (r.game === "5on5" || r.game === "lab" || r.game === "iq") &&
        (r.concepts === undefined || (Array.isArray(r.concepts) && r.concepts.length <= 12 && r.concepts.every((c: unknown) => typeof c === "string" && c.length <= 60))) &&
        typeof r.play === "string" &&
        typeof r.read === "string" &&
        typeof r.correct === "boolean" &&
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
export function summarize(list: ReadRecord[]): ReadSummary {
  const right = list.filter((r) => r.correct);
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
    return parseReads(window.localStorage.getItem(READS_KEY));
  } catch {
    return [];
  }
}
export const readRaw = (): string => {
  try {
    return window.localStorage.getItem(READS_KEY) ?? "[]";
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
    window.localStorage.removeItem(READS_KEY);
  } catch {
    // nothing saved, nothing to erase
  }
  window.dispatchEvent(new Event(CHANGED));
}
export const rightNow = (): number => Date.now();
export function saveRead(r: ReadRecord) {
  try {
    window.localStorage.setItem(READS_KEY, JSON.stringify(addRead(loadReads(), r)));
    window.dispatchEvent(new Event(CHANGED));
  } catch {
    // private browsing: history just does not save
  }
}

// Timing helpers, so the games never read the clock while they are drawing.
export const stamp = (): number => performance.now();
export function logRead(r: Omit<ReadRecord, "ms" | "at">, since: number | null) {
  saveRead({ ...r, ms: since === null ? null : Math.round(performance.now() - since), at: Date.now() });
}
