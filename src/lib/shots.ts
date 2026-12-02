// The shot tracker: makes only. No attempts, no misses, no percentages.
//
// Five primary categories decide the count. Everything else an athlete might add later (how the
// shot was created, movement, moves, hand, a saved workout) is optional detail on a set, and a
// set of 25 makes adds exactly 25 to the total however many moves are tagged on it.
//
// How it is saved: as a list of entries. Every tap is one entry with its own permanent id, the
// day, the category and how many. A correction is an entry too, with a minus number. Totals are
// always added up from the entries, so there is one source of truth and nothing to keep in step.
//
// Why a list and not a total per day: two copies of the record (this phone and a backup file)
// can be put together by keeping each entry once. Nothing is counted twice, and a number the
// athlete corrected stays corrected, because the correction is in the list too.
//
// Saved on the device only. The record is versioned, every category and feeling has a stable id,
// and a loaded file is checked field by field before any of it is kept.

import { device } from "@/lib/device";

export const SHOT_CATS = [
  { id: "rim", label: "Layups and rim finishes", short: "Rim" },
  { id: "floater", label: "Floaters", short: "Floaters" },
  { id: "mid", label: "Mid-range", short: "Mid-range" },
  { id: "ft", label: "Free throws", short: "Free throws" },
  { id: "three", label: "Three-pointers", short: "Threes" },
] as const;
export type ShotCat = (typeof SHOT_CATS)[number]["id"];
const CAT_IDS = SHOT_CATS.map((c) => c.id) as readonly string[];

// Coach T: threes unlock after 5,000 mid-range and free throw makes. Layups and floaters do not
// count toward it (ruled 2026-11-30).
export const UNLOCK_AT = 5000;
export const UNLOCK_CATS: ShotCat[] = ["mid", "ft"];
export const DEFAULT_GOAL = 150; // Coach T, 2026-11-30: start at 150 a day. The athlete can change it from there.
export const MAX_GOAL = 5000;
export const MAX_DAY = 20_000; // more than anyone makes in a day. Stops a typo or a bad file.
export const MILESTONES = [100, 500, 1000, 2500, 5000, 10_000, 25_000, 50_000, 100_000];

export const FEELS = ["angry", "anxious", "ashamed", "bored", "cautious", "confident", "confused", "depressed", "disgusted", "ecstatic", "embarrassed", "enraged", "exhausted", "frightened", "frustrated", "guilty", "happy", "hopeful", "hysterical", "jealous", "lonely", "lovestruck", "mischievous", "overwhelmed", "sad", "shocked", "shy", "smug", "surprised", "suspicious"] as const;
export type Feel = (typeof FEELS)[number];
export const MAX_WHY = 200;
export const MAX_CHECKINS_A_DAY = 6;

export type DayMakes = Partial<Record<ShotCat, number>>;
// A session check-in. It never leaves the device except inside a backup file the athlete saves.
export type CheckIn = { f: Feel; why: string; at: number; makes: number };
export type ShotTags = { creation?: string; movement?: string[]; moves?: string[]; hand?: "left" | "right"; workout?: string };
// One entry. n is how many makes it adds. A correction has a minus n. tags are for the detailed
// workout builder that comes later: a set of 25 with three moves tagged is still n = 25.
// fold: this entry stands for many older ones, folded into one (see foldOld). k is how many
// entries it stands for and x is a fingerprint of their ids, so two copies of the same folded
// day can be told apart from two different ones.
export type ShotEntry = { id: string; day: string; cat: ShotCat; n: number; at: number; tags?: ShotTags; fold?: { k: number; x: number } };
// One finished shooting workout (Coach T, 2026-12-01). It holds no makes of its own. The makes are
// ordinary entries whose ids start with "w:" and this record's id, so every total still comes
// from the entries and there is no second count to keep in step.
//   kind    "full": the whole workout was credited. "partial": only what the athlete typed in.
//           "marked": the makes were already tracked by hand, so none were added.
//   makes   how many makes this workout added to the record. 0 for "marked".
//   undone  the athlete took it back. The makes were corrected with minus entries ("u:" ids).
// What was done is written down as it was on the day, so changing a workout later can never
// rewrite an old one (Codex review, 2026-12-02):
//   by      the makes it added in each kind of shot
//   deep    it was the three-point version
//   ver     which version of the workout it was
export type WorkoutDone = { id: string; w: string; vol: "full" | "half"; kind: "full" | "partial" | "marked"; day: string; at: number; makes: number; undone?: boolean; by?: DayMakes; deep?: boolean; ver?: number };
export const MAX_WORKOUTS = 5000;
export type ShotStore = { v: 2; entries: ShotEntry[]; goal: number; checkins: Record<string, CheckIn[]>; workouts?: WorkoutDone[] };
export const EMPTY_SHOTS: ShotStore = { v: 2, entries: [], goal: DEFAULT_GOAL, checkins: {} };
export const MAX_ENTRIES = 60_000;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ENTRY_ID = /^[a-z0-9:-]{1,48}$/;
const whole = (n: unknown, max: number) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.min(max, Math.floor(n)) : 0);
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shiftDay = (day: string, by: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + by));
};
// One month as the calendar draws it: blank cells first so day 1 lands under its weekday
// (Sunday first), then every day of the month. `month` is "YYYY-MM".
export const monthOf = (day: string) => day.slice(0, 7);
export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  return dayKey(new Date(y, m - 1 + by, 1)).slice(0, 7);
};
export function monthDays(month: string): { blanks: number; days: string[] } {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(y, m, 0).getDate();
  return { blanks: new Date(y, m - 1, 1).getDay(), days: Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`) };
}
export const newEntryId = (at: number) => `${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// ---- counting ----

const ZERO = (): Required<DayMakes> => ({ rim: 0, floater: 0, mid: 0, ft: 0, three: 0 });
const floor0 = (d: Required<DayMakes>) => {
  for (const c of SHOT_CATS) d[c.id] = Math.max(0, d[c.id]);
  return d;
};
export const dayTotal = (d: DayMakes | undefined) => (d ? SHOT_CATS.reduce((s, c) => s + (d[c.id] ?? 0), 0) : 0);
// Every day that has entries, with its makes per category. A day can never go below zero.
export function totalsByDay(store: ShotStore): Record<string, Required<DayMakes>> {
  const out: Record<string, Required<DayMakes>> = {};
  for (const e of store.entries) (out[e.day] ??= ZERO())[e.cat] += e.n;
  for (const d of Object.values(out)) floor0(d);
  return out;
}
export function makesOn(store: ShotStore, day: string): Required<DayMakes> {
  const out = ZERO();
  for (const e of store.entries) if (e.day === day) out[e.cat] += e.n;
  return floor0(out);
}
export function career(store: ShotStore): Required<DayMakes> & { total: number } {
  const out = { ...ZERO(), total: 0 };
  for (const d of Object.values(totalsByDay(store))) for (const c of SHOT_CATS) out[c.id] += d[c.id];
  out.total = SHOT_CATS.reduce((n, c) => n + out[c.id], 0);
  return out;
}
export const roadTo3 = (store: ShotStore) => {
  const c = career(store);
  return UNLOCK_CATS.reduce((n, k) => n + c[k], 0);
};
export const threesUnlocked = (store: ShotStore) => roadTo3(store) >= UNLOCK_AT;
export const nextMilestone = (total: number) => MILESTONES.find((m) => m > total) ?? null;

const activeDays = (store: ShotStore) => new Set(Object.entries(totalsByDay(store)).filter(([, d]) => dayTotal(d) > 0).map(([k]) => k));
// Days in a row with at least one make, ending today. A day not logged yet today does not break it.
export function streak(store: ShotStore, today: string): number {
  const days = activeDays(store);
  let at = days.has(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (days.has(at)) {
    n += 1;
    at = shiftDay(at, -1);
  }
  return n;
}
// The longest run of days in a row with makes logged, ever. A day off ends the run that is
// going, but never takes away the best one.
export function longestStreak(store: ShotStore): number {
  const days = [...activeDays(store)].sort();
  let best = 0;
  let run = 0;
  let last = "";
  for (const d of days) {
    run = last && shiftDay(last, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    last = d;
  }
  return best;
}
export function bestDay(store: ShotStore): { day: string; makes: number } | null {
  let best: { day: string; makes: number } | null = null;
  for (const [day, d] of Object.entries(totalsByDay(store))) {
    const makes = dayTotal(d);
    if (makes > 0 && (!best || makes > best.makes)) best = { day, makes };
  }
  return best;
}

// ---- changing ----

// Add makes for one category on one day, or take some back with a minus number. Either way it
// is a new entry. Returns the same store when nothing may change: a locked three, a day already
// at zero, or a full record.
export function addMakes(store: ShotStore, day: string, cat: ShotCat, n: number, at = 0, id = newEntryId(at)): ShotStore {
  if (!DAY.test(day) || !Number.isInteger(n) || n === 0 || store.entries.length >= MAX_ENTRIES) return store;
  if (cat === "three" && n > 0 && !threesUnlocked(store)) return store;
  const had = makesOn(store, day)[cat];
  const next = Math.max(0, Math.min(MAX_DAY, had + n));
  if (next === had) return store;
  return { ...store, entries: [...store.entries, { id, day, cat, n: next - had, at }] };
}
export const setGoal = (store: ShotStore, goal: number): ShotStore => ({ ...store, goal: whole(goal, MAX_GOAL) || DEFAULT_GOAL });

export function addCheckIn(store: ShotStore, day: string, f: Feel, why: string, at: number): ShotStore {
  const text = why.trim().slice(0, MAX_WHY);
  if (!DAY.test(day) || !FEELS.includes(f) || text.length < 2) return store;
  const list = store.checkins[day] ?? [];
  if (list.length >= MAX_CHECKINS_A_DAY) return store;
  return { ...store, checkins: { ...store.checkins, [day]: [...list, { f, why: text, at, makes: dayTotal(makesOn(store, day)) }] } };
}
export function removeCheckIn(store: ShotStore, day: string, at: number): ShotStore {
  const list = (store.checkins[day] ?? []).filter((c) => c.at !== at);
  const checkins = { ...store.checkins };
  if (list.length) checkins[day] = list;
  else delete checkins[day];
  return { ...store, checkins };
}

// ---- reading saved or loaded data ----

function cleanCheckins(raw: unknown): Record<string, CheckIn[]> {
  const out: Record<string, CheckIn[]> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [day, v] of Object.entries(raw as Record<string, unknown>).slice(0, 5000)) {
    if (!DAY.test(day) || !Array.isArray(v)) continue;
    const list: CheckIn[] = [];
    for (const c of v.slice(0, MAX_CHECKINS_A_DAY)) {
      if (!c || typeof c !== "object") continue;
      const { f, why, at, makes } = c as Record<string, unknown>;
      // an older file saved the time as text
      const when = typeof at === "string" ? Date.parse(at) : at;
      if (typeof f !== "string" || !FEELS.includes(f as Feel) || typeof why !== "string" || typeof when !== "number" || !Number.isFinite(when) || when <= 0) continue;
      list.push({ f: f as Feel, why: why.trim().slice(0, MAX_WHY), at: Math.floor(when), makes: whole(makes, MAX_DAY * 5) });
    }
    if (list.length) out[day] = list;
  }
  return out;
}
function cleanEntries(raw: unknown): ShotEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: ShotEntry[] = [];
  const seen = new Set<string>();
  for (const e of raw.slice(0, MAX_ENTRIES)) {
    if (!e || typeof e !== "object") continue;
    const { id, day, cat, n, at, fold } = e as Record<string, unknown>;
    if (typeof id !== "string" || !ENTRY_ID.test(id) || seen.has(id) || typeof day !== "string" || !DAY.test(day) || typeof cat !== "string" || !CAT_IDS.includes(cat)) continue;
    // a folded entry is the only kind that may stand at zero, and it must be named for its own day and kind of shot
    const f = fold && typeof fold === "object" ? (fold as Record<string, unknown>) : null;
    const folded = id === foldId(day, cat as ShotCat) && !!f && Number.isInteger(f.k) && (f.k as number) >= 1 && (f.k as number) <= 10_000_000 && Number.isInteger(f.x) && (f.x as number) >= 0 && (f.x as number) <= 0xffffffff;
    if (isFoldId(id) && !folded) continue;
    if (typeof n !== "number" || !Number.isInteger(n) || (n === 0 && !folded) || Math.abs(n) > MAX_DAY) continue;
    seen.add(id);
    out.push({ id, day, cat: cat as ShotCat, n, at: typeof at === "number" && Number.isFinite(at) && at >= 0 ? Math.floor(at) : 0, ...(folded ? { fold: { k: f!.k as number, x: f!.x as number } } : {}) }); // tags are added with the workout builder
  }
  return out;
}
// A record from before entries existed kept one total per day and category. Each of those
// becomes one entry with an id made from the day and category, so the same old total arriving
// twice is still one entry.
function entriesFromDays(raw: unknown, prefix: string): ShotEntry[] {
  const out: ShotEntry[] = [];
  if (!raw || typeof raw !== "object") return out;
  for (const [day, v] of Object.entries(raw as Record<string, unknown>).slice(0, 5000)) {
    if (!DAY.test(day) || !v || typeof v !== "object") continue;
    for (const c of SHOT_CATS) {
      const n = whole((v as Record<string, unknown>)[c.id], MAX_DAY);
      if (n) out.push({ id: `${prefix}:${day}:${c.id}`, day, cat: c.id, n, at: 0 });
    }
  }
  return out;
}

const DONE_ID = /^[a-z0-9]{6,20}$/;
const WORKOUT_ID = /^[a-z0-9-]{2,24}$/;
function cleanWorkouts(raw: unknown): WorkoutDone[] {
  if (!Array.isArray(raw)) return [];
  const out: WorkoutDone[] = [];
  const seen = new Set<string>();
  for (const x of raw.slice(0, MAX_WORKOUTS)) {
    if (!x || typeof x !== "object") continue;
    const { id, w, vol, kind, day, at, makes, undone, by, deep, ver } = x as Record<string, unknown>;
    const split: DayMakes = {};
    if (by && typeof by === "object") for (const c of SHOT_CATS) if (whole((by as Record<string, unknown>)[c.id], MAX_DAY)) split[c.id] = whole((by as Record<string, unknown>)[c.id], MAX_DAY);
    if (typeof id !== "string" || !DONE_ID.test(id) || seen.has(id) || typeof w !== "string" || !WORKOUT_ID.test(w) || typeof day !== "string" || !DAY.test(day)) continue;
    if ((vol !== "full" && vol !== "half") || (kind !== "full" && kind !== "partial" && kind !== "marked")) continue;
    seen.add(id);
    out.push({ id, w, vol, kind, day, at: typeof at === "number" && Number.isFinite(at) && at >= 0 ? Math.floor(at) : 0, makes: whole(makes, MAX_DAY), ...(undone === true ? { undone: true } : {}), ...(Object.keys(split).length ? { by: split } : {}), ...(deep === true ? { deep: true } : {}), ...(whole(ver, 1000) ? { ver: whole(ver, 1000) } : {}) });
  }
  return out;
}
// a record with no workouts is saved exactly as it was before workouts existed
const withWorkouts = (store: ShotStore, list: WorkoutDone[]): ShotStore => (list.length ? { ...store, workouts: list } : store);

export function parseShots(raw: string | null): ShotStore {
  try {
    const s = JSON.parse(raw ?? "null");
    if (!s || typeof s !== "object") return EMPTY_SHOTS;
    const goal = whole(s.goal, MAX_GOAL) || DEFAULT_GOAL;
    if (s.v === 2) return withWorkouts({ v: 2, entries: cleanEntries(s.entries), goal, checkins: cleanCheckins(s.checkins) }, cleanWorkouts(s.workouts));
    // version 1, used for a few hours on 2026-11-30: totals per day, plus detailed sets
    if (s.v === 1) {
      const sets = Array.isArray(s.sets) ? s.sets.map((x: Record<string, unknown>) => ({ ...x, n: x?.makes })) : [];
      return { v: 2, entries: [...entriesFromDays(s.days, "v1"), ...cleanEntries(sets)], goal, checkins: cleanCheckins(s.checkins) };
    }
    return EMPTY_SHOTS;
  } catch {
    return EMPTY_SHOTS;
  }
}

// ---- folding old entries (2026-12-02) ----
// Every tap is its own entry, so a record only ever grows. Measured: at about 19,000 entries the
// backup file passed the size the app will load, and well before the 60,000 limit one player
// would fill the storage a browser gives the whole site.
//
// So once a record is big, entries older than FOLD_AFTER_DAYS are folded: for each day and each
// kind of shot, the entries become one entry holding their sum. Every total, streak, badge and
// calendar day is worked out per day, so none of them change. What goes is the tap-by-tap detail
// of a day months ago, which nothing shows.
//
// Never folded: a shooting workout's own entries and their corrections ("w:" and "u:" ids).
// Undo and the workout history read those one by one.
export const FOLD_AFTER_DAYS = 90;
export const FOLD_ABOVE = 1500; // a record smaller than this is left exactly as it is
const foldId = (day: string, cat: ShotCat) => `f:${day}:${cat}`;
const isFoldId = (id: string) => id.startsWith("f:");
const isWorkoutId = (id: string) => id.startsWith("w:") || id.startsWith("u:");
// a 32-bit fingerprint of one id (FNV-1a). Fingerprints add up, so a fold can absorb more later.
function mark(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}
type Print = { k: number; x: number; total: number };
// what a set of plain entries for one day and kind of shot stands for
const printOf = (list: ShotEntry[]): Print => list.reduce((p, e) => ({ k: p.k + (e.fold ? e.fold.k : 1), x: (p.x + (e.fold ? e.fold.x : mark(e.id))) >>> 0, total: p.total + e.n }), { k: 0, x: 0, total: 0 });

export function foldOld(store: ShotStore, today: string): ShotStore {
  if (!DAY.test(today) || store.entries.length <= FOLD_ABOVE) return store;
  const cutoff = shiftDay(today, -FOLD_AFTER_DAYS);
  const groups = new Map<string, ShotEntry[]>();
  for (const e of store.entries) {
    if (e.day >= cutoff || isWorkoutId(e.id)) continue;
    const key = foldId(e.day, e.cat);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  // nothing to gain where a day is already one entry
  const work = [...groups].filter(([, list]) => list.length > 1 || !list[0].fold);
  if (!work.length) return store;
  const gone = new Set(work.flatMap(([, list]) => list.map((e) => e.id)));
  const folded: ShotEntry[] = work.map(([id, list]) => {
    const p = printOf(list);
    return { id, day: list[0].day, cat: list[0].cat, n: p.total, at: Math.max(...list.map((e) => e.at)), fold: { k: p.k, x: p.x } };
  });
  return { ...store, entries: [...store.entries.filter((e) => !gone.has(e.id)), ...folded].sort((a, b) => a.at - b.at) };
}

// What a merge had to decide, so the screen can say it instead of doing it quietly.
//   over       the two records together are more than one record may hold. Nothing was merged.
//   disagreed  old, folded days where the two copies were not the same. The fuller copy was kept.
//   checkins   check-ins left out because their day already held the most a day may hold
export type MergeReport = { store: ShotStore; over: boolean; disagreed: number; checkins: number };

// Put two records together. Each entry is kept once, by its id. Corrections are entries, so a
// total the athlete fixed stays fixed, and loading the same backup twice changes nothing.
//
// A folded day has no ids left to match one by one. So for a day and kind of shot that is folded
// in either copy, one copy's entries are taken whole: the same one if their fingerprints match
// (they are the same makes), otherwise the copy that stands for more entries, which is the fuller
// history. Adding the two together would count every make twice.
export function mergeShotsChecked(here: ShotStore, file: ShotStore): MergeReport {
  const plainKey = (e: ShotEntry) => (isWorkoutId(e.id) ? "" : foldId(e.day, e.cat));
  const foldedKeys = new Set([...here.entries, ...file.entries].filter((e) => e.fold).map((e) => e.id));
  const by = (list: ShotEntry[]) => {
    const m = new Map<string, ShotEntry[]>();
    for (const e of list) if (foldedKeys.has(plainKey(e))) m.set(plainKey(e), [...(m.get(plainKey(e)) ?? []), e]);
    return m;
  };
  const [mine, theirs] = [by(here.entries), by(file.entries)];
  let disagreed = 0;
  const whole: ShotEntry[] = [];
  for (const key of foldedKeys) {
    const [a, b] = [mine.get(key) ?? [], theirs.get(key) ?? []];
    if (!a.length || !b.length) {
      whole.push(...(a.length ? a : b));
      continue;
    }
    const [pa, pb] = [printOf(a), printOf(b)];
    if (pa.k === pb.k && pa.x === pb.x) {
      whole.push(...a);
      continue;
    }
    disagreed += 1;
    whole.push(...(pb.k > pa.k || (pb.k === pa.k && pb.total > pa.total) ? b : a));
  }
  const loose = (e: ShotEntry) => !foldedKeys.has(plainKey(e));
  const seen = new Set(here.entries.filter(loose).map((e) => e.id));
  const entries = [...here.entries.filter(loose), ...file.entries.filter((e) => loose(e) && !seen.has(e.id)), ...whole].sort((a, b) => a.at - b.at);
  const checkins: Record<string, CheckIn[]> = { ...here.checkins };
  let left = 0;
  for (const [day, list] of Object.entries(file.checkins)) {
    const had = new Set((checkins[day] ?? []).map((c) => c.at));
    const all = [...(checkins[day] ?? []), ...list.filter((c) => !had.has(c.at))].sort((a, b) => a.at - b.at);
    left += Math.max(0, all.length - MAX_CHECKINS_A_DAY);
    checkins[day] = all.slice(0, MAX_CHECKINS_A_DAY);
  }
  // A finished workout is kept once, by its id. If either copy says it was taken back, it stays
  // taken back: the minus entries that undid it are in the merged list too.
  const done = new Map((here.workouts ?? []).map((x) => [x.id, x]));
  for (const x of file.workouts ?? []) {
    const had = done.get(x.id);
    done.set(x.id, had ? (x.undone && !had.undone ? { ...had, undone: true } : had) : x);
  }
  const workouts = [...done.values()].sort((a, b) => a.at - b.at);
  // Too many to hold: say so and change nothing. It used to cut the list, newest makes first, without a word.
  if (entries.length > MAX_ENTRIES || workouts.length > MAX_WORKOUTS) return { store: here, over: true, disagreed: 0, checkins: 0 };
  return { store: withWorkouts({ v: 2, entries, goal: here.goal !== DEFAULT_GOAL ? here.goal : file.goal, checkins }, workouts), over: false, disagreed, checkins: left };
}
export const mergeShots = (here: ShotStore, file: ShotStore): ShotStore => mergeShotsChecked(here, file).store;

// The first shot tracker saved a simpler file: days of { mid, ft, three } (or one number, which
// meant mid-range), a goal and check-ins. This reads that file into today's record.
export function fromOldTracker(text: string): ShotStore | null {
  try {
    const d = JSON.parse(text);
    if (!d || typeof d !== "object" || !d.days || typeof d.days !== "object") return null;
    const days: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(d.days as Record<string, unknown>)) days[k] = typeof v === "number" ? { mid: v } : v;
    const store: ShotStore = { v: 2, entries: entriesFromDays(days, "old"), goal: whole(d.goal, MAX_GOAL) || DEFAULT_GOAL, checkins: cleanCheckins(d.moods) };
    return store.entries.length ? store : null;
  } catch {
    return null;
  }
}

// ---- browser storage ----

export const SHOTS_KEY = "btc-shots-v1";
const CHANGED = "btc-shots-changed";
export const shotsRaw = (): string => device.get(SHOTS_KEY) ?? "";
export const loadShots = (): ShotStore => parseShots(shotsRaw() || null);
// false means the device would not save, and the screen must say so.
export function saveShots(store: ShotStore): boolean {
  // a big record has its old entries folded on the way to storage. Every total stays the same.
  if (!device.set(SHOTS_KEY, JSON.stringify(foldOld(store, dayKey(new Date()))))) return false;
  window.dispatchEvent(new Event(CHANGED));
  return true;
}
// Change the record as it is saved right now, not as some screen last saw it. Two fast taps each
// read the latest record, so neither one is lost.
export function changeShots(change: (now: ShotStore) => ShotStore): { store: ShotStore; saved: boolean; changed: boolean } {
  const before = loadShots();
  const after = change(before);
  if (after === before) return { store: before, saved: true, changed: false };
  return { store: after, saved: saveShots(after), changed: true };
}
export const onShotsChange = (fn: () => void) => {
  window.addEventListener(CHANGED, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(CHANGED, fn);
    window.removeEventListener("storage", fn);
  };
};
