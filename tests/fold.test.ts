import { describe, expect, it } from "vitest";
import { achievements } from "@/lib/achievements";
import { makeBackup, MAX_BACKUP_BYTES, mergeProgress, readBackup, type Progress } from "@/lib/backup";
import { EMPTY_STORE } from "@/lib/mastery";
import { addCheckIn, addMakes, career, EMPTY_SHOTS, FOLD_ABOVE, FOLD_AFTER_DAYS, foldOld, longestStreak, MAX_ENTRIES, mergeShots, mergeShotsChecked, parseShots, roadTo3, shiftDay, threesUnlocked, totalsByDay, type ShotEntry, type ShotStore } from "@/lib/shots";
import { completeWorkout, timesDone, undoWorkout, workoutById, workoutIsWhole } from "@/lib/workouts";

// Codex finding 10, 2026-12-02. Old entries are folded into one per day and kind of shot.
// The whole point is that nothing an athlete can see changes, so that is what is checked.

const TODAY = "2026-12-02";
const CUTOFF = shiftDay(TODAY, -FOLD_AFTER_DAYS);
const CATS = ["rim", "floater", "mid", "ft"] as const;
const progress = (shots: ShotStore): Progress => ({ mastery: EMPTY_STORE, reads: [], quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots });
// a small random number maker that gives the same numbers every run
const dice = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0x100000000);

// A long, messy record: `days` days ending today, many taps a day, some days off, some fixes
// that take makes back, and shooting workouts along the way (one of them taken back).
function longRecord(days: number, taps: number, seed = 7): ShotStore {
  const roll = dice(seed);
  const entries: ShotEntry[] = [];
  let at = 1_700_000_000_000;
  for (let d = days - 1; d >= 0; d -= 1) {
    if (roll() < 0.15) continue; // a day off
    const day = shiftDay(TODAY, -d);
    const run: Record<string, number> = {};
    for (let i = 0; i < taps; i += 1) {
      const cat = CATS[Math.floor(roll() * 4)];
      const n = roll() < 0.08 && (run[cat] ?? 0) > 10 ? -Math.ceil(roll() * 10) : [5, 10, 25, 50][Math.floor(roll() * 4)];
      run[cat] = (run[cat] ?? 0) + n;
      entries.push({ id: `${(at += 1000).toString(36)}-${i}`, day, cat, n, at });
    }
  }
  let store: ShotStore = { ...EMPTY_SHOTS, entries };
  const [pull, btc] = [workoutById("pull-up-50")!, workoutById("btc-150")!];
  for (let i = 0; i < 12; i += 1) store = completeWorkout(store, i % 2 ? pull : btc, "full", `wk${String(i).padStart(4, "0")}`, shiftDay(TODAY, -(days - 5) + i * Math.floor(days / 14)), (at += 1000));
  return undoWorkout(store, "wk0003", (at += 1000));
}
const everythingAnAthleteSees = (s: ShotStore) => ({
  byDay: totalsByDay(s),
  career: career(s),
  road: roadTo3(s),
  streak: longestStreak(s),
  threes: threesUnlocked(s),
  badges: achievements(progress(s)),
  workouts: s.workouts,
  done: [timesDone(s, "pull-up-50"), timesDone(s, "btc-150")],
});

describe("folding old makes changes nothing an athlete can see", () => {
  const big = longRecord(400, 30);
  const folded = foldOld(big, TODAY);

  it("every day's totals, the career, the streak, the road to threes, every badge and its date, and every workout are the same", () => {
    expect(big.entries.length).toBeGreaterThan(9000);
    expect(everythingAnAthleteSees(folded)).toEqual(everythingAnAthleteSees(big));
  });
  it("makes the record much smaller", () => {
    expect(folded.entries.length).toBeLessThan(big.entries.length / 2); // 400 days: the last 90 are untouched, the other 310 are folded
    expect(JSON.stringify(folded).length).toBeLessThan(JSON.stringify(big).length / 2);
  });
  it("leaves the last 90 days exactly as they were, tap by tap", () => {
    const recent = (s: ShotStore) => s.entries.filter((e) => e.day >= CUTOFF);
    expect(recent(folded)).toEqual(recent(big));
    expect(recent(folded).some((e) => e.fold)).toBe(false);
  });
  it("never folds a shooting workout's entries or their corrections, so every workout is still whole and Undo still works", () => {
    const special = (s: ShotStore) => s.entries.filter((e) => e.id.startsWith("w:") || e.id.startsWith("u:"));
    expect(special(folded)).toEqual(special(big));
    for (const w of folded.workouts!) expect(workoutIsWhole(folded, w.id), w.id).toBe(true);
    const old = folded.workouts!.find((w) => !w.undone && w.day < CUTOFF)!;
    const back = undoWorkout(folded, old.id, 9e12);
    expect(career(back).total).toBe(career(folded).total - old.makes);
  });
  it("leaves one entry for each old day and kind of shot, and doing it again changes nothing", () => {
    const old = folded.entries.filter((e) => e.day < CUTOFF && !e.id.startsWith("w:") && !e.id.startsWith("u:"));
    expect(old.every((e) => e.fold && e.id === `f:${e.day}:${e.cat}`)).toBe(true);
    expect(new Set(old.map((e) => e.id)).size).toBe(old.length);
    expect(foldOld(folded, TODAY)).toBe(folded);
  });
  it("is saved and read back as it is", () => {
    expect(parseShots(JSON.stringify(folded))).toEqual(folded);
  });
  it("leaves a small record completely alone", () => {
    const small = longRecord(400, 3);
    expect(small.entries.length).toBeLessThanOrEqual(FOLD_ABOVE);
    expect(foldOld(small, TODAY)).toBe(small);
  });
  it("a fix made later to an old day is folded in too, and the fixed total stands", () => {
    const day = shiftDay(TODAY, -200);
    const had = totalsByDay(folded)[day]?.mid ?? 0;
    const fixed = foldOld(addMakes(folded, day, "mid", 40, 9e12, "latefix"), shiftDay(TODAY, 1));
    expect(totalsByDay(fixed)[day].mid).toBe(had + 40);
    expect(fixed.entries.some((e) => e.id === "latefix")).toBe(false);
  });
  it("keeps the backup loadable: three years of 60 taps a day", () => {
    const heavy = longRecord(365 * 3, 60, 11);
    expect(heavy.entries.length).toBeGreaterThan(50_000);
    const before = JSON.stringify(makeBackup(progress(heavy), 1));
    expect(before.length).toBeGreaterThan(MAX_BACKUP_BYTES); // unfolded, this file could be saved and never loaded again
    const text = JSON.stringify(makeBackup(progress(foldOld(heavy, TODAY)), 1));
    expect(text.length).toBeLessThan(1_500_000);
    const back = readBackup(text);
    expect(back.ok && career(back.backup.shots).total).toBe(career(heavy).total);
  });
});

describe("merging when one copy, or both, is folded", () => {
  const big = longRecord(400, 30);
  const folded = foldOld(big, TODAY);
  const total = career(big).total;

  it("a folded record and its own unfolded backup: nothing is counted twice, either way round", () => {
    for (const [here, file] of [[folded, big], [big, folded], [folded, folded]] as const) {
      const r = mergeShotsChecked(here, file);
      expect(r).toMatchObject({ over: false, disagreed: 0 });
      expect(totalsByDay(r.store)).toEqual(totalsByDay(big));
      expect(r.store.workouts).toEqual(big.workouts);
    }
  });
  it("loading the full backup through the app's own merge gives the same record", () => {
    const merged = mergeProgress(progress(folded), progress(big), TODAY);
    expect(everythingAnAthleteSees(merged.shots)).toEqual(everythingAnAthleteSees(big));
    expect(merged.shots.entries.length).toBe(folded.entries.length);
  });
  it("makes added on the device since the backup are kept", () => {
    const more = addMakes(folded, TODAY, "ft", 30, 9e12, "today1");
    expect(career(mergeShots(more, big)).total).toBe(total + 30);
    expect(career(mergeShots(big, more)).total).toBe(total + 30);
  });
  it("a total fixed on the device after the backup stays fixed when the old backup is loaded", () => {
    const day = shiftDay(TODAY, -200);
    const had = totalsByDay(big)[day].mid;
    const fixed = foldOld(addMakes(folded, day, "mid", -5, 9e12, "latefix"), TODAY); // the fix is folded in
    const r = mergeShotsChecked(fixed, big);
    expect(totalsByDay(r.store)[day].mid).toBe(had - 5); // the fuller copy wins, not the larger number
    expect(r.disagreed).toBe(1);
  });
  it("refuses, and changes nothing, when the two together are more than a record can hold", () => {
    const filler = (tag: string, n: number): ShotStore => ({ ...EMPTY_SHOTS, entries: Array.from({ length: n }, (_, i) => ({ id: `${tag}${i}`, day: TODAY, cat: "ft" as const, n: 1, at: i })) });
    const here = filler("a", MAX_ENTRIES - 10);
    const r = mergeShotsChecked(here, filler("b", 50));
    expect(r.over).toBe(true);
    expect(r.store).toBe(here); // it used to keep 10 of the 50 and drop the other 40 without a word
    expect(mergeShotsChecked(here, filler("b", 10)).over).toBe(false);
  });
  it("says how many check-ins were left out", () => {
    let a: ShotStore = EMPTY_SHOTS;
    let b: ShotStore = EMPTY_SHOTS;
    for (let i = 0; i < 5; i += 1) a = addCheckIn(a, TODAY, "happy", "good day", 100 + i);
    for (let i = 0; i < 4; i += 1) b = addCheckIn(b, TODAY, "hopeful", "fine day", 200 + i);
    const r = mergeShotsChecked(a, b);
    expect(r.checkins).toBe(3);
    expect(r.store.checkins[TODAY]).toHaveLength(6);
    expect(mergeShotsChecked(a, a).checkins).toBe(0);
  });
});

describe("a folded entry in a file is checked like everything else", () => {
  const good = { id: "f:2026-01-05:mid", day: "2026-01-05", cat: "mid", n: 120, at: 5, fold: { k: 9, x: 12345 } };
  const read = (e: unknown) => parseShots(JSON.stringify({ v: 2, goal: 150, checkins: {}, entries: [e] })).entries;
  it("keeps a good one, and one that stands at zero", () => {
    expect(read(good)).toEqual([good]);
    expect(read({ ...good, n: 0 })).toHaveLength(1);
  });
  it("throws out one named for another day or kind of shot, one with no fingerprint, and a plain entry of zero", () => {
    expect(read({ ...good, day: "2026-01-06" })).toEqual([]);
    expect(read({ ...good, cat: "ft" })).toEqual([]);
    expect(read({ ...good, fold: undefined })).toEqual([]);
    expect(read({ ...good, fold: { k: 0, x: 1 } })).toEqual([]);
    expect(read({ ...good, fold: { k: 3, x: -1 } })).toEqual([]);
    expect(read({ id: "plain1", day: "2026-01-05", cat: "mid", n: 0, at: 5 })).toEqual([]);
    // a plain entry cannot smuggle a fingerprint in
    expect(read({ id: "plain2", day: "2026-01-05", cat: "mid", n: 5, at: 5, fold: { k: 99, x: 1 } })).toEqual([{ id: "plain2", day: "2026-01-05", cat: "mid", n: 5, at: 5 }]);
  });
});
