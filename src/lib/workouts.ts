// Suggested shooting workouts (Coach T, 2026-12-01).
//
// The app guides the workout and stays out of the way. The athlete reads it, puts the phone down,
// shoots, and taps one button. That one tap adds the workout's makes to the same record Quick
// Track writes to, as ordinary entries. There is no second count anywhere.
//
// Makes only. No attempts, no misses, no percentages.
//
// Adding a workout later is one more object in WORKOUTS. Nothing else has to change.

import type { Point, Stop } from "@/lib/courtMath";
import { addMakes, career, changeShots, dayTotal, loadShots, makesOn, MAX_WORKOUTS, SHOT_CATS, type ShotCat, type ShotStore, type WorkoutDone } from "@/lib/shots";

export type Volume = "full" | "half";
export type Mode = "solo" | "rebounder";
// One rep, drawn on the court. Times run 0 to 1, like every other diagram in the app.
//   path  where the shooter moves
//   toss  a pass to yourself: the ball leaves at `at`, lands on `to` at `land`, and is caught at `catch`
//   shot  when the ball leaves for the rim
export type Clip = { path: Stop[]; shot: number; toss?: { at: number; to: Point; land: number; catch: number } };
// One part of a workout. `full` and `half` are makes. `spot` is where it sits on the court, in
// the same units the plays use (10 per foot, rim at 250,413). `clips` are the reps it shows.
export type Stage = { id: string; name: string; cat: ShotCat; full: number; half: number; say: string; sayHalf?: string; spot: Point; clips: Clip[] };
// logo: the name is drawn as the BTC Ballers logo and this number (Coach T, 2026-12-01).
export type Workout = { id: string; name: string; logo?: string; mode: Mode; focus: string; gear: string; intro: string; stages: Stage[] };

export const RIM: Point = [250, 413];
const stand = (at: Point): Clip => ({ path: [[at[0], at[1], 0], [at[0], at[1], 1]], shot: 0.3 });
// start, a beat, move, stop, shoot
const move = (from: Point, to: Point, shot = 0.6): Clip => ({ path: [[from[0], from[1], 0], [from[0], from[1], 0.1], [to[0], to[1], 0.5], [to[0], to[1], 1]], shot });
const flip = (c: Clip): Clip => ({ ...c, path: c.path.map(([x, y, t]) => [500 - x, y, t] as Stop), ...(c.toss ? { toss: { ...c.toss, to: [500 - c.toss.to[0], c.toss.to[1]] as Point } } : {}) });
const bothSides = (c: Clip): Clip[] => [c, flip(c)];

// A pull-up spot: square to the rim, one or two dribbles to one side, stop and shoot. Then the
// other side. The drawing shows both ways and does not call either one left or right.
const pull = (id: string, name: string, spot: Point): Stage => {
  const [dx, dy] = [RIM[0] - spot[0], RIM[1] - spot[1]];
  const far = Math.hypot(dx, dy);
  const go = (side: number): Point => [spot[0] + (-dy / far) * 40 * side + (dx / far) * 14, spot[1] + (dx / far) * 40 * side + (dy / far) * 14];
  return { id, name, cat: "mid", full: 10, half: 5, say: "5 pull-ups going left, then 5 going right.", sayHalf: "5 pull-ups. Switch direction every make.", spot, clips: [move(spot, go(1)), move(spot, go(-1))] };
};

// Coach T's four workout concepts. The two Solo ones are here. The two With rebounder ones wait
// for his word on each action.
export const WORKOUTS: Workout[] = [
  {
    id: "pull-up-50",
    name: "Pull-Up 50",
    mode: "solo",
    focus: "Mid-range pull-ups, both directions",
    gear: "A ball and a hoop",
    intro: "Five mid-range spots. At each one, pull up going left and pull up going right. Makes only: stay at a spot until the makes are in.",
    // Coach T, 2026-12-01: baseline, wing, free throw line, wing, baseline.
    stages: [pull("baseline-1", "Baseline", [104, 392]), pull("wing-1", "Wing", [122, 292]), pull("free-throw-line", "Free throw line", [250, 268]), pull("wing-2", "Wing", [378, 292]), pull("baseline-2", "Baseline", [396, 392])],
  },
  {
    id: "btc-150",
    name: "BTC Ballers 150",
    logo: "150",
    mode: "solo",
    focus: "The whole inside-out game, rim to free throw line",
    gear: "A ball and a hoop",
    intro: "Six parts, in order, from the rim out. Makes only: move on when the makes for that part are in.",
    stages: [
      { id: "rim", name: "Rim finishes", cat: "rim", full: 20, half: 10, say: "Finish at the rim. Use both hands and both sides.", spot: [250, 384], clips: bothSides(move([168, 282], [234, 394], 0.56)) },
      { id: "floaters", name: "Floaters", cat: "floater", full: 20, half: 10, say: "Floaters in the lane. Both hands.", spot: [250, 332], clips: bothSides(move([212, 208], [240, 330], 0.56)) },
      { id: "mid-set", name: "Mid-range, stationary", cat: "mid", full: 30, half: 15, say: "Set shots from mid-range. Move around the floor.", spot: [122, 292], clips: [stand([122, 292]), stand([378, 292]), stand([104, 392])] },
      { id: "mid-dribble", name: "Mid-range, off the dribble", cat: "mid", full: 30, half: 15, say: "One or two dribbles into a mid-range shot. Go both ways.", spot: [334, 286], clips: bothSides(move([362, 212], [334, 286])) },
      // Coach T, 2026-12-01: it is a reverse pivot.
      { id: "mid-move", name: "Mid-range, on the move", cat: "mid", full: 30, half: 15, say: "Pass to yourself, catch, reverse pivot, shoot.", spot: [182, 262], clips: bothSides({ path: [[250, 198, 0], [250, 198, 0.14], [182, 262, 0.5], [182, 262, 1]], toss: { at: 0.08, to: [182, 262], land: 0.3, catch: 0.5 }, shot: 0.7 }) },
      { id: "free-throws", name: "Free throws", cat: "ft", full: 20, half: 10, say: "Finish at the line.", spot: [250, 272], clips: [stand([250, 272])] },
    ],
  },
];
export const workoutById = (id: string) => WORKOUTS.find((w) => w.id === id) ?? null;

// ---- how many makes a workout is worth ----

export type ByCat = Record<ShotCat, number>;
const ZERO = (): ByCat => ({ rim: 0, floater: 0, mid: 0, ft: 0, three: 0 });
export function makesOf(w: Workout, vol: Volume): ByCat {
  const out = ZERO();
  for (const s of w.stages) out[s.cat] += s[vol];
  return out;
}
export const sum = (m: Partial<ByCat>) => SHOT_CATS.reduce((n, c) => n + (m[c.id] ?? 0), 0);
export const totalOf = (w: Workout, vol: Volume) => sum(makesOf(w, vol));

// ---- finishing a workout ----

// A permanent id for one finished workout: lower-case letters and digits only.
export const newDoneId = (at: number) => `${at.toString(36)}${Math.random().toString(36).slice(2, 6).padEnd(4, "0")}`.replace(/[^a-z0-9]/g, "0");
const entryId = (done: string, cat: ShotCat) => `w:${done}:${cat}`;
const undoId = (done: string, cat: ShotCat) => `u:${done}:${cat}`;
const has = (store: ShotStore, id: string) => (store.workouts ?? []).some((x) => x.id === id);

// Add the makes and the record of the workout in one step. The entry ids are made from the
// workout's id and the category, so the same finished workout arriving twice (a double tap, a
// repeated call, a backup loaded again) is still one workout and one set of makes.
function finish(store: ShotStore, w: Workout, vol: Volume, kind: WorkoutDone["kind"], want: Partial<ByCat>, id: string, day: string, at: number): ShotStore {
  if (has(store, id) || (store.workouts ?? []).length >= MAX_WORKOUTS) return store;
  let next = store;
  for (const c of SHOT_CATS) {
    const n = Math.floor(want[c.id] ?? 0);
    if (n > 0) next = addMakes(next, day, c.id, n, at, entryId(id, c.id));
  }
  const makes = dayTotal(makesOn(next, day)) - dayTotal(makesOn(store, day));
  if (kind !== "marked" && makes <= 0) return store; // nothing could be added: a locked three, or a day that is full
  return { ...next, workouts: [...(next.workouts ?? []), { id, w: w.id, vol, kind, day, at, makes }] };
}
// The whole workout, one tap.
export const completeWorkout = (store: ShotStore, w: Workout, vol: Volume, id: string, day: string, at: number) => finish(store, w, vol, "full", makesOf(w, vol), id, day, at);
// Only what the athlete really made. Never more than the workout asks for in any kind of shot.
export function partialWorkout(store: ShotStore, w: Workout, vol: Volume, made: Partial<ByCat>, id: string, day: string, at: number): ShotStore {
  const cap = makesOf(w, vol);
  const want = ZERO();
  for (const c of SHOT_CATS) want[c.id] = Math.max(0, Math.min(cap[c.id], Math.floor(Number(made[c.id]) || 0)));
  return sum(want) > 0 ? finish(store, w, vol, "partial", want, id, day, at) : store;
}
// The makes are already in the record from Quick Track. Count the workout, add nothing.
export const markWorkout = (store: ShotStore, w: Workout, vol: Volume, id: string, day: string, at: number) => finish(store, w, vol, "marked", {}, id, day, at);

// Take a finished workout back. Each of its entries gets a correction entry with a minus number,
// the same way every other fix in the tracker works, and the record is marked as taken back.
export function undoWorkout(store: ShotStore, id: string, at: number): ShotStore {
  const done = (store.workouts ?? []).find((x) => x.id === id);
  if (!done || done.undone) return store;
  let next = store;
  for (const c of SHOT_CATS) {
    const e = store.entries.find((x) => x.id === entryId(id, c.id));
    if (e && !store.entries.some((x) => x.id === undoId(id, c.id))) next = addMakes(next, e.day, c.id, -e.n, at, undoId(id, c.id));
  }
  return { ...next, workouts: (next.workouts ?? []).map((x) => (x.id === id ? { ...x, undone: true } : x)) };
}

// ---- reading the history ----

// A completion counts toward the workout's badge when the whole workout was done at full volume.
// Half volume and a part of a workout add their makes and stop there (Coach T, 2026-12-01).
export const countsAsDone = (x: WorkoutDone) => x.vol === "full" && x.kind !== "partial" && !x.undone;
export const completions = (store: ShotStore, workout: string) => (store.workouts ?? []).filter((x) => x.w === workout && countsAsDone(x)).sort((a, b) => a.at - b.at);
export const timesDone = (store: ShotStore, workout: string) => completions(store, workout).length;
// the last time this workout was finished at this volume and not taken back
export const lastDone = (store: ShotStore, workout: string, vol: Volume) => (store.workouts ?? []).filter((x) => x.w === workout && x.vol === vol && !x.undone).sort((a, b) => b.at - a.at)[0] ?? null;
// A finish this soon after the last one is more likely a second tap than a second workout.
export const JUST_NOW_MS = 10 * 60 * 1000;

// ---- saving ----

// Save a finished workout and check that it is really there before anyone is told it worked.
export function saveWorkout(change: (now: ShotStore) => ShotStore, id: string): { ok: boolean; added: number; store: ShotStore } {
  const before = career(loadShots()).total;
  const done = changeShots(change);
  const now = loadShots();
  const record = (now.workouts ?? []).find((x) => x.id === id);
  const ok = done.saved && !!record && (record.makes === 0 || now.entries.some((e) => e.id.startsWith(`w:${id}:`)));
  return { ok, added: ok ? career(now).total - before : 0, store: now };
}
