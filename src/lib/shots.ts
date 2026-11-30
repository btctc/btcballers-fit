// The shot tracker: makes only. No attempts, no misses, no percentages.
//
// Five primary categories decide the count. Everything else an athlete might add later (how the
// shot was created, movement, moves, hand, a saved workout) is optional detail on a set, and a
// set of 25 makes adds exactly 25 to the total however many moves are tagged on it.
//
// Saved on the device only. The record is versioned, every category and feeling has a stable id,
// and a loaded file is checked field by field before any of it is kept.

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
export const DEFAULT_GOAL = 250;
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
// A detailed set, for the workout builder that comes later. Its makes count once, in `cat`.
export type ShotSet = { id: string; day: string; cat: ShotCat; makes: number; at: number; tags?: { creation?: string; movement?: string[]; moves?: string[]; hand?: "left" | "right"; workout?: string } };
export type ShotStore = { v: 1; days: Record<string, DayMakes>; sets: ShotSet[]; goal: number; checkins: Record<string, CheckIn[]> };
export const EMPTY_SHOTS: ShotStore = { v: 1, days: {}, sets: [], goal: DEFAULT_GOAL, checkins: {} };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const whole = (n: unknown, max: number) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.min(max, Math.floor(n)) : 0);
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const shiftDay = (day: string, by: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + by));
};

// ---- counting ----

export const dayTotal = (d: DayMakes | undefined) => (d ? SHOT_CATS.reduce((s, c) => s + (d[c.id] ?? 0), 0) : 0);
// Everything made on one day: quick taps plus detailed sets, each make once.
export function makesOn(store: ShotStore, day: string): Required<DayMakes> {
  const out = { rim: 0, floater: 0, mid: 0, ft: 0, three: 0 };
  for (const c of SHOT_CATS) out[c.id] = store.days[day]?.[c.id] ?? 0;
  for (const s of store.sets) if (s.day === day) out[s.cat] += s.makes;
  return out;
}
export function career(store: ShotStore): Required<DayMakes> & { total: number } {
  const out = { rim: 0, floater: 0, mid: 0, ft: 0, three: 0, total: 0 };
  for (const d of Object.values(store.days)) for (const c of SHOT_CATS) out[c.id] += d[c.id] ?? 0;
  for (const s of store.sets) out[s.cat] += s.makes;
  out.total = SHOT_CATS.reduce((n, c) => n + out[c.id], 0);
  return out;
}
export const roadTo3 = (store: ShotStore) => {
  const c = career(store);
  return UNLOCK_CATS.reduce((n, k) => n + c[k], 0);
};
export const threesUnlocked = (store: ShotStore) => roadTo3(store) >= UNLOCK_AT;
export const nextMilestone = (total: number) => MILESTONES.find((m) => m > total) ?? null;

const activeDays = (store: ShotStore) => new Set([...Object.entries(store.days).filter(([, d]) => dayTotal(d) > 0).map(([k]) => k), ...store.sets.filter((s) => s.makes > 0).map((s) => s.day)]);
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
export function bestDay(store: ShotStore): { day: string; makes: number } | null {
  let best: { day: string; makes: number } | null = null;
  for (const day of activeDays(store)) {
    const makes = dayTotal(makesOn(store, day));
    if (!best || makes > best.makes) best = { day, makes };
  }
  return best;
}

// ---- changing ----

// Add makes (or take some back with a negative number) for one category on one day.
// Returns the same store when nothing may change: a locked three, or a day already at zero.
export function addMakes(store: ShotStore, day: string, cat: ShotCat, n: number): ShotStore {
  if (!DAY.test(day) || !Number.isInteger(n) || n === 0) return store;
  if (cat === "three" && n > 0 && !threesUnlocked(store)) return store;
  const had = store.days[day]?.[cat] ?? 0;
  const next = Math.max(0, Math.min(MAX_DAY, had + n));
  if (next === had) return store;
  return { ...store, days: { ...store.days, [day]: { ...store.days[day], [cat]: next } } };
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

function cleanDays(raw: unknown): Record<string, DayMakes> {
  const out: Record<string, DayMakes> = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [day, v] of Object.entries(raw as Record<string, unknown>).slice(0, 5000)) {
    if (!DAY.test(day) || !v || typeof v !== "object") continue;
    const d: DayMakes = {};
    for (const c of SHOT_CATS) {
      const n = whole((v as Record<string, unknown>)[c.id], MAX_DAY);
      if (n) d[c.id] = n;
    }
    if (dayTotal(d)) out[day] = d;
  }
  return out;
}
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
function cleanSets(raw: unknown): ShotSet[] {
  if (!Array.isArray(raw)) return [];
  const out: ShotSet[] = [];
  for (const s of raw.slice(0, 20_000)) {
    if (!s || typeof s !== "object") continue;
    const { id, day, cat, makes, at } = s as Record<string, unknown>;
    if (typeof id !== "string" || !/^[a-z0-9-]{1,40}$/.test(id) || typeof day !== "string" || !DAY.test(day) || typeof cat !== "string" || !CAT_IDS.includes(cat)) continue;
    const n = whole(makes, MAX_DAY);
    if (n) out.push({ id, day, cat: cat as ShotCat, makes: n, at: whole(at, 8.64e15) }); // tags are added with the workout builder
  }
  return out;
}

export function parseShots(raw: string | null): ShotStore {
  try {
    const s = JSON.parse(raw ?? "null");
    if (!s || typeof s !== "object" || s.v !== 1) return EMPTY_SHOTS;
    return { v: 1, days: cleanDays(s.days), sets: cleanSets(s.sets), goal: whole(s.goal, MAX_GOAL) || DEFAULT_GOAL, checkins: cleanCheckins(s.checkins) };
  } catch {
    return EMPTY_SHOTS;
  }
}

// Put two records together without counting anything twice. For a day's quick taps the larger
// number wins, because the same day arriving from a backup is the same makes, not more makes.
export function mergeShots(here: ShotStore, file: ShotStore): ShotStore {
  const days: Record<string, DayMakes> = { ...here.days };
  for (const [day, d] of Object.entries(file.days)) {
    const merged: DayMakes = { ...days[day] };
    for (const c of SHOT_CATS) {
      const n = Math.max(merged[c.id] ?? 0, d[c.id] ?? 0);
      if (n) merged[c.id] = n;
    }
    days[day] = merged;
  }
  const seen = new Set(here.sets.map((s) => s.id));
  const sets = [...here.sets, ...file.sets.filter((s) => !seen.has(s.id))];
  const checkins: Record<string, CheckIn[]> = { ...here.checkins };
  for (const [day, list] of Object.entries(file.checkins)) {
    const had = new Set((checkins[day] ?? []).map((c) => c.at));
    checkins[day] = [...(checkins[day] ?? []), ...list.filter((c) => !had.has(c.at))].sort((a, b) => a.at - b.at).slice(0, MAX_CHECKINS_A_DAY);
  }
  return { v: 1, days, sets, goal: here.goal !== DEFAULT_GOAL ? here.goal : file.goal, checkins };
}

// The first shot tracker saved a simpler file: days of { mid, ft, three } (or one number, which
// meant mid-range), a goal and check-ins. This reads that file into today's record.
export function fromOldTracker(text: string): ShotStore | null {
  try {
    const d = JSON.parse(text);
    if (!d || typeof d !== "object" || !d.days || typeof d.days !== "object") return null;
    const days: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(d.days as Record<string, unknown>)) days[k] = typeof v === "number" ? { mid: v } : v;
    const store: ShotStore = { v: 1, days: cleanDays(days), sets: [], goal: whole(d.goal, MAX_GOAL) || DEFAULT_GOAL, checkins: cleanCheckins(d.moods) };
    return Object.keys(store.days).length ? store : null;
  } catch {
    return null;
  }
}

// ---- browser storage ----

export const SHOTS_KEY = "btc-shots-v1";
const CHANGED = "btc-shots-changed";
export const shotsRaw = (): string => {
  try {
    return window.localStorage.getItem(SHOTS_KEY) ?? "";
  } catch {
    return "";
  }
};
export const loadShots = (): ShotStore => parseShots(shotsRaw() || null);
export function saveShots(store: ShotStore): boolean {
  try {
    window.localStorage.setItem(SHOTS_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event(CHANGED));
    return true;
  } catch {
    return false;
  }
}
export const onShotsChange = (fn: () => void) => {
  window.addEventListener(CHANGED, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(CHANGED, fn);
    window.removeEventListener("storage", fn);
  };
};
