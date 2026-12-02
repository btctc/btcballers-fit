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
import type { DayMakes } from "@/lib/shots";
import { addMakes, threesUnlocked, career, changeShots, dayTotal, loadShots, makesOn, MAX_WORKOUTS, SHOT_CATS, type ShotCat, type ShotStore, type WorkoutDone } from "@/lib/shots";

export type Volume = "full" | "half";
export type Mode = "solo" | "rebounder";
// One rep, drawn on the court. Times run 0 to 1, like every other diagram in the app.
//   path  where the shooter moves
//   toss  a pass to yourself: the ball leaves at `at`, lands on `to` at `land`, and is caught at `catch`
//   shot  when the ball leaves for the rim
//   ms      how long the rep takes to play, when it covers more floor than the usual rep
//   passer  where the rebounder stands. With `pass` the ball starts with them and is thrown to the
//           shooter between `at` and `land`. With `give` first, the shooter starts with the ball
//           and throws it to them. With neither, the shooter keeps the ball and they only rebound.
//   screen  a screen the shooter comes off: where it stands and which way it faces, in degrees
//   sets    when the shooter sets a screen of their own, on the way to the shot
export type Clip = { path: Stop[]; shot: number; ms?: number; toss?: { at: number; to: Point; land: number; catch: number }; passer?: Point; pass?: { at: number; land: number }; give?: { at: number; land: number }; screen?: { at: Point; turn: number }; sets?: number };
// One part of a workout. `full` and `half` are makes. `spot` is where it sits on the court, in
// the same units the plays use (10 per foot, rim at 250,413). `clips` are the reps it shows.
// `three` is the same part moved back behind the line, for a workout that has a three-point version.
export type Stage = { id: string; name: string; cat: ShotCat; full: number; half: number; say: string; sayHalf?: string; spot: Point; clips: Clip[]; three?: { spot: Point; clips: Clip[] } };
// logo: the name is drawn as the BTC Ballers logo and this number (Coach T, 2026-12-01).
// ver: bump it when a workout's parts or numbers change. Every finished workout remembers the
// version it was done under. A workout with no ver is version 1.
export type Workout = { id: string; name: string; logo?: string; ver?: number; mode: Mode; focus: string; gear: string; intro: string; stages: Stage[] };

export const RIM: Point = [250, 413];
const stand = (at: Point): Clip => ({ path: [[at[0], at[1], 0], [at[0], at[1], 1]], shot: 0.3 });
// start, a beat, move, stop, shoot
const move = (from: Point, to: Point, shot = 0.6): Clip => ({ path: [[from[0], from[1], 0], [from[0], from[1], 0.1], [to[0], to[1], 0.5], [to[0], to[1], 1]], shot });
const flip = (c: Clip): Clip => ({
  ...c,
  path: c.path.map(([x, y, t]) => [500 - x, y, t] as Stop),
  ...(c.toss ? { toss: { ...c.toss, to: [500 - c.toss.to[0], c.toss.to[1]] as Point } } : {}),
  ...(c.passer ? { passer: [500 - c.passer[0], c.passer[1]] as Point } : {}),
  ...(c.screen ? { screen: { at: [500 - c.screen.at[0], c.screen.at[1]] as Point, turn: 180 - c.screen.turn } } : {}),
});
const bothSides = (c: Clip): Clip[] => [c, flip(c)];

// A pull-up spot: square to the rim, one or two dribbles to one side, stop and shoot. Then the
// other side. The drawing shows both ways and does not call either one left or right.
const pull = (id: string, name: string, spot: Point): Stage => {
  const [dx, dy] = [RIM[0] - spot[0], RIM[1] - spot[1]];
  const far = Math.hypot(dx, dy);
  const go = (side: number): Point => [spot[0] + (-dy / far) * 40 * side + (dx / far) * 14, spot[1] + (dx / far) * 40 * side + (dy / far) * 14];
  return { id, name, cat: "mid", full: 10, half: 5, say: "5 pull-ups going left, then 5 going right.", sayHalf: "5 pull-ups. Switch direction every make.", spot, clips: [move(spot, go(1)), move(spot, go(-1))] };
};

// ---- with a rebounder (Coach T, 2026-12-02) ----
// Every action is drawn from one side and mirrored, so it is shot from both sides of the floor.
// Each has a mid-range version and the same action moved back behind the three-point line.
const UNDER: Point = [272, 404]; // the rebounder: under the rim, a step to the side, in front of the backboard so every pass has a clear line
type Floor = { corner: Point; wing: Point; top: Point; slot: Point };
const MID: Floor = { corner: [396, 392], wing: [378, 292], top: [250, 245], slot: [325, 240] };
const DEEP: Floor = { corner: [480, 420], wing: [428, 250], top: [250, 150], slot: [335, 164] };
const mirror = (p: Point): Point => [500 - p[0], p[1]];
// stand, catch, shoot
const catchAt = (at: Point, passer: Point): Clip => ({ path: [[at[0], at[1], 0], [at[0], at[1], 1]], passer, pass: { at: 0.12, land: 0.3 }, shot: 0.46 });
// move to a spot, catch as you get there, shoot
const cutTo = (from: Point, to: Point, passer: Point, ms?: number): Clip => ({ path: [[from[0], from[1], 0], [from[0], from[1], 0.08], [to[0], to[1], 0.5], [to[0], to[1], 1]], passer, pass: { at: 0.36, land: 0.52 }, shot: 0.66, ...(ms ? { ms } : {}) });
const fiveSpots = (f: Floor): Clip[] => [mirror(f.corner), mirror(f.wing), f.top, f.wing, f.corner].map((p) => catchAt(p, UNDER));
// the angle a screen faces when the shooter runs past it from a to b
const across = (a: Point, b: Point) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 90;

const ACTIONS: { id: string; name: string; full: number; half: number; say: string; sayHalf?: string; at: (f: Floor, deep: boolean) => { spot: Point; clips: Clip[] } }[] = [
  { id: "five-spot", name: "Five-spot catch and shoot", full: 25, half: 11, say: "Corner, wing, top, wing, corner. 5 makes at each spot.", sayHalf: "Corner, wing, top, wing, corner. 11 makes in all.", at: (f) => ({ spot: [f.top[0], f.top[1]], clips: fiveSpots(f) }) },
  { id: "lift", name: "Lift", full: 10, half: 5, say: "Start in the corner. Lift to the wing, catch and shoot. The pass comes from the top of the key.", at: (f) => ({ spot: f.wing, clips: bothSides(cutTo(f.corner, f.wing, [250, 150])) }) },
  { id: "drift", name: "Drift", full: 10, half: 5, say: "Start on the wing. Drift to the corner, catch and shoot. The pass comes from under the rim, like a drive and kick.", at: (f) => ({ spot: mirror(f.corner), clips: bothSides(cutTo(mirror(f.wing), mirror(f.corner), UNDER)) }) },
  {
    id: "relocate",
    name: "Pass and relocate",
    full: 10,
    half: 5,
    // Coach T, 2026-12-02: the shooter starts in one slot with the ball and the passer is in the
    // other. The shooter passes across, relocates to the wing on their own side, and gets it back.
    say: "Start in the slot with the ball. Pass to the other slot, relocate to the wing on your side, catch it back and shoot.",
    at: (f) => ({ spot: f.wing, clips: bothSides({ path: [[f.slot[0], f.slot[1], 0], [f.slot[0], f.slot[1], 0.22], [f.wing[0], f.wing[1], 0.56], [f.wing[0], f.wing[1], 1]], passer: [165, 168], give: { at: 0.06, land: 0.22 }, pass: { at: 0.42, land: 0.6 }, shot: 0.72, ms: 3200 }) }),
  },
  { id: "transition", name: "Transition", full: 10, half: 5, say: "Run into the slot, catch and shoot. The pass comes out from under the rim.", at: (f) => ({ spot: f.slot, clips: bothSides(cutTo([352, 110], f.slot, UNDER)) }) },
  {
    id: "drag",
    name: "Drag screen",
    full: 10,
    half: 5,
    say: "Start in the slot with the ball. Dribble off the screen toward the middle and shoot. Your rebounder is under the rim.",
    at: (f, deep) => {
      const [from, by, to, screen]: Point[] = deep ? [[350, 128], [262, 146], [160, 166], [300, 164]] : [[335, 168], [268, 196], [170, 272], [292, 214]];
      return { spot: to, clips: bothSides({ path: [[from[0], from[1], 0], [from[0], from[1], 0.08], [by[0], by[1], 0.34], [to[0], to[1], 0.62], [to[0], to[1], 1]], passer: UNDER, screen: { at: screen, turn: across(from, by) }, shot: 0.7, ms: 3600 }) };
    },
  },
  {
    id: "jab",
    name: "Jab step",
    full: 5,
    half: 4,
    say: "On the wing. Catch, jab, shoot. Both wings.",
    sayHalf: "On the wing. Catch, jab, shoot. 2 makes from each wing.",
    at: (f) => {
      const [x, y] = f.wing;
      const far = Math.hypot(RIM[0] - x, RIM[1] - y);
      const [jx, jy] = [x + ((RIM[0] - x) / far) * 13, y + ((RIM[1] - y) / far) * 13];
      return { spot: f.wing, clips: bothSides({ path: [[x, y, 0], [x, y, 0.32], [jx, jy, 0.42], [x, y, 0.52], [x, y, 1]], passer: UNDER, pass: { at: 0.1, land: 0.28 }, shot: 0.64 }) };
    },
  },
  {
    id: "screen-the-screener",
    name: "Screen the screener",
    full: 10,
    half: 5,
    say: "Start in the corner. Set a back screen at the wing, then come to the top of the key, catch and shoot. The pass comes from the dunker spot on your side.",
    at: (f) => {
      const set: Point = [f.wing[0] - 8, f.wing[1] + 10];
      return { spot: [f.top[0] + 34, f.top[1]], clips: bothSides({ path: [[f.corner[0], f.corner[1], 0], [f.corner[0], f.corner[1], 0.04], [set[0], set[1], 0.28], [set[0], set[1], 0.42], [f.top[0], f.top[1], 0.68], [f.top[0], f.top[1], 1]], passer: [368, 440], sets: 0.29, pass: { at: 0.54, land: 0.7 }, shot: 0.78, ms: 4800 }) };
    },
  },
  {
    id: "flare",
    name: "Flare screen",
    full: 10,
    half: 5,
    say: "Start at the top of the key. Flare off the screen to the wing, catch the skip pass and shoot. The pass comes from the far slot.",
    // Coach T, 2026-12-02: the flare is out and a little higher than the other wing shots.
    at: (f, deep) => {
      const [by, screen, to]: Point[] = deep ? [[366, 162], [354, 186], [436, 234]] : [[340, 236], [328, 260], [388, 274]];
      return { spot: to, clips: bothSides({ path: [[f.top[0], f.top[1], 0], [f.top[0], f.top[1], 0.1], [by[0], by[1], 0.34], [to[0], to[1], 0.56], [to[0], to[1], 1]], passer: [165, 168], screen: { at: screen, turn: across(f.top, by) }, pass: { at: 0.4, land: 0.6 }, shot: 0.72, ms: 3200 }) };
    },
  },
];

const SPOT_NAMES = ["Corner", "Wing", "Top", "Wing", "Corner"];
const REBOUNDER: Workout[] = [
  {
    id: "five-spot-50",
    name: "Five-Spot 50",
    mode: "rebounder",
    focus: "Catch and shoot from five spots",
    gear: "A ball, a hoop and a rebounder",
    intro: "Five spots around the floor. Your rebounder passes from under the rim. Makes only: stay at a spot until the makes are in.",
    stages: SPOT_NAMES.map((name, i) => ({ id: `spot-${i + 1}`, name, cat: "mid" as ShotCat, full: 10, half: 5, say: "Catch and shoot.", spot: fiveSpots(MID)[i].path[0].slice(0, 2) as Point, clips: [fiveSpots(MID)[i]], three: { spot: fiveSpots(DEEP)[i].path[0].slice(0, 2) as Point, clips: [fiveSpots(DEEP)[i]] } })),
  },
  {
    id: "game-action-100",
    name: "Game Action 100",
    mode: "rebounder",
    focus: "Shots the way they come in a game",
    // Codex finding 9, 2026-12-02: two of the actions come off a screen, so the athlete needs
    // something to stand where the screen is drawn. STATUS: Draft wording, Coach T has not read it.
    gear: "A ball, a hoop, a rebounder, and a chair or cone to stand in as the screen",
    intro: "Nine game actions, shot from both sides of the floor. Makes only: move on when the makes for that action are in.",
    stages: ACTIONS.map((a) => ({ id: a.id, name: a.name, cat: "mid" as ShotCat, full: a.full, half: a.half, say: a.say, ...(a.sayHalf ? { sayHalf: a.sayHalf } : {}), ...a.at(MID, false), three: a.at(DEEP, true) })),
  },
];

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
      { id: "mid-set", name: "Mid-range, stationary", cat: "mid", full: 30, half: 15, say: "Catch and shoot from mid-range. Move around the floor.", spot: [122, 292], clips: [stand([122, 292]), stand([378, 292]), stand([104, 392])] },
      { id: "mid-dribble", name: "Mid-range, off the dribble", cat: "mid", full: 30, half: 15, say: "One or two dribbles into a mid-range shot. Go both ways.", spot: [334, 286], clips: bothSides(move([362, 212], [334, 286])) },
      // Coach T, 2026-12-01: it is a reverse pivot.
      { id: "mid-move", name: "Mid-range, on the move", cat: "mid", full: 30, half: 15, say: "Pass to yourself, catch, reverse pivot, shoot.", spot: [182, 262], clips: bothSides({ path: [[250, 198, 0], [250, 198, 0.14], [182, 262, 0.5], [182, 262, 1]], toss: { at: 0.08, to: [182, 262], land: 0.3, catch: 0.5 }, shot: 0.7 }) },
      { id: "free-throws", name: "Free throws", cat: "ft", full: 20, half: 10, say: "Finish at the line.", spot: [250, 272], clips: [stand([250, 272])] },
    ],
  },
  ...REBOUNDER,
];
export const workoutById = (id: string) => WORKOUTS.find((w) => w.id === id) ?? null;

// ---- how many makes a workout is worth ----

export type ByCat = Record<ShotCat, number>;
const ZERO = (): ByCat => ({ rim: 0, floater: 0, mid: 0, ft: 0, three: 0 });
// `deep` is the three-point version: every part that has one counts as threes.
export const hasThrees = (w: Workout) => w.stages.some((s) => s.three);
export function makesOf(w: Workout, vol: Volume, deep = false): ByCat {
  const out = ZERO();
  for (const s of w.stages) out[deep && s.three ? "three" : s.cat] += s[vol];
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
// All or nothing (Codex review, 2026-12-02): every kind of shot the workout calls for has to go
// in whole. If even one cannot (a day at its limit, a full record, a locked three), nothing is
// added and the workout is not recorded.
function finish(store: ShotStore, w: Workout, vol: Volume, kind: WorkoutDone["kind"], want: Partial<ByCat>, id: string, day: string, at: number, deep = false): ShotStore {
  if (has(store, id) || (store.workouts ?? []).length >= MAX_WORKOUTS) return store;
  let next = store;
  const by: DayMakes = {};
  for (const c of SHOT_CATS) {
    const n = Math.floor(want[c.id] ?? 0);
    if (n <= 0) continue;
    const had = makesOn(next, day)[c.id];
    next = addMakes(next, day, c.id, n, at, entryId(id, c.id));
    if (makesOn(next, day)[c.id] - had !== n || !next.entries.some((e) => e.id === entryId(id, c.id) && e.n === n)) return store;
    by[c.id] = n;
  }
  const makes = sum(by);
  if (kind !== "marked" && makes <= 0) return store;
  return { ...next, workouts: [...(next.workouts ?? []), { id, w: w.id, vol, kind, day, at, makes, ...(makes ? { by } : {}), ...(deep ? { deep: true } : {}), ver: w.ver ?? 1 }] };
}
// The whole workout, one tap.
export const completeWorkout = (store: ShotStore, w: Workout, vol: Volume, id: string, day: string, at: number, deep = false) => (deep && !threesUnlocked(store) ? store : finish(store, w, vol, "full", makesOf(w, vol, deep), id, day, at, deep));
// Only what the athlete really made. Never more than the workout asks for in any kind of shot.
export function partialWorkout(store: ShotStore, w: Workout, vol: Volume, made: Partial<ByCat>, id: string, day: string, at: number, deep = false): ShotStore {
  const cap = makesOf(w, vol, deep);
  const want = ZERO();
  for (const c of SHOT_CATS) want[c.id] = Math.max(0, Math.min(cap[c.id], Math.floor(Number(made[c.id]) || 0)));
  return sum(want) > 0 ? finish(store, w, vol, "partial", want, id, day, at, deep) : store;
}
// The makes are already in the record from Quick Track. Count the workout, add nothing.
export const markWorkout = (store: ShotStore, w: Workout, vol: Volume, id: string, day: string, at: number, deep = false) => finish(store, w, vol, "marked", {}, id, day, at, deep);

// Take a finished workout back. Each of its entries gets a correction entry with a minus number,
// the same way every other fix in the tracker works, and the record is marked as taken back.
// All or nothing here too: if any one correction cannot go in whole (the day's makes were already
// changed by hand, or the record is full), nothing changes and the workout still stands.
export function undoWorkout(store: ShotStore, id: string, at: number): ShotStore {
  const done = (store.workouts ?? []).find((x) => x.id === id);
  if (!done || done.undone) return store;
  let next = store;
  for (const c of SHOT_CATS) {
    const e = store.entries.find((x) => x.id === entryId(id, c.id));
    if (!e || store.entries.some((x) => x.id === undoId(id, c.id))) continue;
    next = addMakes(next, e.day, c.id, -e.n, at, undoId(id, c.id));
    if (!next.entries.some((x) => x.id === undoId(id, c.id) && x.n === -e.n)) return store;
  }
  return { ...next, workouts: (next.workouts ?? []).map((x) => (x.id === id ? { ...x, undone: true } : x)) };
}

// Is this finished workout really in the record, whole? The record has to be there, and every
// kind of shot it says it added has to be there as its own entry: the right id, day, kind and
// number. A taken-back workout also needs every one of its corrections.
export function workoutIsWhole(store: ShotStore, id: string): boolean {
  const done = (store.workouts ?? []).find((x) => x.id === id);
  if (!done) return false;
  const by = done.by ?? {};
  if (sum(by) !== done.makes) return done.by === undefined && store.entries.some((e) => e.id.startsWith(`w:${id}:`)); // saved before the split was written down
  for (const c of SHOT_CATS) {
    const n = by[c.id] ?? 0;
    const e = store.entries.find((x) => x.id === entryId(id, c.id));
    if (n ? !e || e.n !== n || e.day !== done.day || e.cat !== c.id : !!e) return false;
    if (done.undone && n && !store.entries.some((x) => x.id === undoId(id, c.id) && x.n === -n && x.day === done.day && x.cat === c.id)) return false;
  }
  return true;
}

// ---- reading the history ----

// A completion counts toward the workout's badge when the whole workout was done at full volume.
// Half volume and a part of a workout add their makes and stop there (Coach T, 2026-12-01).
export const countsAsDone = (x: WorkoutDone) => x.vol === "full" && x.kind !== "partial" && !x.undone;
export const completions = (store: ShotStore, workout: string) => (store.workouts ?? []).filter((x) => x.w === workout && countsAsDone(x)).sort((a, b) => a.at - b.at);
export const timesDone = (store: ShotStore, workout: string) => completions(store, workout).length;
// the last time this workout was finished at this volume and not taken back
// A part of a workout is not a finished one, so finishing it afterward is not a repeat.
export const lastDone = (store: ShotStore, workout: string, vol: Volume) => (store.workouts ?? []).filter((x) => x.w === workout && x.vol === vol && !x.undone && x.kind !== "partial").sort((a, b) => b.at - a.at)[0] ?? null;
// A finish this soon after the last one is more likely a second tap than a second workout.
export const JUST_NOW_MS = 10 * 60 * 1000;

// ---- saving ----

// Save a finished workout and check that it is really there before anyone is told it worked.
export function saveWorkout(change: (now: ShotStore) => ShotStore, id: string): { ok: boolean; added: number; store: ShotStore } {
  const before = career(loadShots()).total;
  const done = changeShots(change);
  const now = loadShots();
  const ok = done.saved && workoutIsWhole(now, id);
  return { ok, added: ok ? career(now).total - before : 0, store: now };
}
