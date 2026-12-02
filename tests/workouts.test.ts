import { describe, expect, it } from "vitest";
import { achievements, WORKOUT_LEVELS } from "@/lib/achievements";
import { EMPTY_STORE } from "@/lib/mastery";
import { addMakes, career, EMPTY_SHOTS, makesOn, mergeShots, parseShots, roadTo3, type ShotStore } from "@/lib/shots";
import { completeWorkout, completions, makesOf, markWorkout, partialWorkout, timesDone, totalOf, undoWorkout, RIM, workoutById, WORKOUTS } from "@/lib/workouts";

const DAY = "2026-12-01";
const pull = workoutById("pull-up-50")!;
const btc = workoutById("btc-150")!;
const progress = (shots: ShotStore) => ({ mastery: EMPTY_STORE, reads: [], quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots });
const badge = (shots: ShotStore, id: string) => achievements(progress(shots)).find((a) => a.id === id)!;
// the same workout finished many times, one a day
const many = (times: number, w = pull) => {
  let s: ShotStore = EMPTY_SHOTS;
  for (let i = 0; i < times; i += 1) s = completeWorkout(s, w, "full", `done${String(i).padStart(4, "0")}`, `2026-${String(1 + Math.floor(i / 28)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`, 1000 + i);
  return s;
};

describe("shooting workouts: Coach T's numbers", () => {
  it("Pull-Up 50 is five mid-range spots, 5 left and 5 right at each: 50 mid-range makes", () => {
    expect(pull.stages).toHaveLength(5);
    expect(pull.stages.every((s) => s.cat === "mid" && s.full === 10)).toBe(true);
    expect(makesOf(pull, "full")).toEqual({ rim: 0, floater: 0, mid: 50, ft: 0, three: 0 });
    expect(totalOf(pull, "half")).toBe(25);
  });
  it("BTC Ballers 150 is 20 rim, 20 floaters, 90 mid-range and 20 free throws: 150 makes, 110 toward the three-point line", () => {
    expect(btc.stages.map((s) => s.full)).toEqual([20, 20, 30, 30, 30, 20]);
    expect(makesOf(btc, "full")).toEqual({ rim: 20, floater: 20, mid: 90, ft: 20, three: 0 });
    expect(totalOf(btc, "full")).toBe(150);
    expect(makesOf(btc, "half")).toEqual({ rim: 10, floater: 10, mid: 45, ft: 10, three: 0 });
    expect(roadTo3(completeWorkout(EMPTY_SHOTS, btc, "full", "aaaaaa01", DAY, 1))).toBe(110);
    expect(btc.name).toBe("BTC Ballers 150");
    expect(btc.stages[4].say).toContain("reverse pivot");
  });
  it("Pull-Up 50 goes baseline, wing, free throw line, wing, baseline, the same on both sides of the floor", () => {
    expect(pull.stages.map((s) => s.name)).toEqual(["Baseline", "Wing", "Free throw line", "Wing", "Baseline"]);
    const [b1, w1, ft, w2, b2] = pull.stages.map((s) => s.spot);
    expect([500 - b2[0], b2[1]]).toEqual(b1);
    expect([500 - w2[0], w2[1]]).toEqual(w1);
    expect(ft[0]).toBe(250);
    // every spot is mid-range: outside the lane or at the line, and inside the three-point line
    for (const s of pull.stages) {
      const feet = Math.hypot(s.spot[0] - RIM[0], s.spot[1] - RIM[1]) / 10;
      expect(feet, s.id).toBeGreaterThanOrEqual(13);
      expect(feet, s.id).toBeLessThanOrEqual(19);
    }
    // each spot shows two reps, one to each side of the line to the rim
    for (const s of pull.stages) {
      expect(s.clips).toHaveLength(2);
      const side = (c: (typeof s.clips)[number]) => {
        const end = c.path[c.path.length - 1];
        return Math.sign((RIM[0] - s.spot[0]) * (end[1] - s.spot[1]) - (RIM[1] - s.spot[1]) * (end[0] - s.spot[0]));
      };
      expect(side(s.clips[0]) * side(s.clips[1]), s.id).toBe(-1);
    }
  });
  it("every rep that is drawn can really be done: in bounds, at a pace a player can move, and shot from where the part says", () => {
    for (const w of WORKOUTS) {
      for (const s of w.stages) {
        expect(s.clips.length, s.id).toBeGreaterThan(0);
        for (const c of s.clips) {
          for (const [x, y] of c.path) {
            expect(x, s.id).toBeGreaterThanOrEqual(15);
            expect(x, s.id).toBeLessThanOrEqual(485);
            expect(y, s.id).toBeLessThanOrEqual(447); // a whole player inside the baseline
          }
          const [sx, sy] = c.path[c.path.length - 1];
          const feet = Math.hypot(sx - RIM[0], sy - RIM[1]) / 10;
          if (s.cat === "rim") expect(feet, s.id).toBeLessThan(4);
          if (s.cat === "floater") expect(feet, s.id).toBeGreaterThan(5), expect(feet, s.id).toBeLessThan(12);
          if (s.cat === "mid") expect(feet, s.id).toBeGreaterThanOrEqual(12), expect(feet, s.id).toBeLessThan(21);
          if (s.cat === "ft") expect([sx, sy], s.id).toEqual([250, 272]);
          // the shooter has stopped before the ball leaves, and has the ball when it does
          const stopped = c.path[c.path.length - 2][2];
          expect(c.shot, s.id).toBeGreaterThanOrEqual(stopped);
          if (c.toss) expect(c.toss.at < c.toss.land && c.toss.land <= c.toss.catch && c.toss.catch <= c.shot, s.id).toBe(true);
          // no more than about 14 feet of movement in one rep
          const from = c.path[0];
          expect(Math.hypot(sx - from[0], sy - from[1]) / 10, s.id).toBeLessThan(14);
        }
      }
    }
  });
  it("every workout has an id a saved record can hold, and no workout asks for a three", () => {
    for (const w of WORKOUTS) {
      expect(w.id).toMatch(/^[a-z0-9-]{2,24}$/);
      expect(w.stages.every((s) => s.cat !== "three" && s.full > 0 && s.half > 0 && s.half < s.full)).toBe(true);
    }
  });
});

describe("shooting workouts: one tap, one workout", () => {
  it("adds every kind of shot to the record the tracker already uses", () => {
    const s = completeWorkout(EMPTY_SHOTS, btc, "full", "aaaaaa01", DAY, 1);
    expect(makesOn(s, DAY)).toEqual({ rim: 20, floater: 20, mid: 90, ft: 20, three: 0 });
    expect(career(s).total).toBe(150);
    expect(s.workouts).toEqual([{ id: "aaaaaa01", w: "btc-150", vol: "full", kind: "full", day: DAY, at: 1, makes: 150 }]);
  });
  it("a double tap, a repeated call or the same backup twice is still one workout", () => {
    const once = completeWorkout(EMPTY_SHOTS, btc, "full", "aaaaaa01", DAY, 1);
    expect(completeWorkout(once, btc, "full", "aaaaaa01", DAY, 2)).toBe(once);
    const merged = mergeShots(once, parseShots(JSON.stringify(once)));
    expect(career(merged).total).toBe(150);
    expect(merged.workouts).toHaveLength(1);
    expect(career(mergeShots(EMPTY_SHOTS, mergeShots(once, once))).total).toBe(150);
  });
  it("doing it again on purpose is a second workout", () => {
    const twice = completeWorkout(completeWorkout(EMPTY_SHOTS, pull, "full", "aaaaaa01", DAY, 1), pull, "full", "aaaaaa02", DAY, 2);
    expect(career(twice).total).toBe(100);
    expect(timesDone(twice, "pull-up-50")).toBe(2);
  });
  it("survives being saved and read back, and a record with no workouts is saved as it always was", () => {
    const s = completeWorkout(EMPTY_SHOTS, pull, "half", "aaaaaa01", DAY, 1);
    expect(parseShots(JSON.stringify(s))).toEqual(s);
    expect("workouts" in parseShots(JSON.stringify(addMakes(EMPTY_SHOTS, DAY, "ft", 5, 1, "x1")))).toBe(false);
    expect(parseShots(JSON.stringify({ ...s, workouts: [{ id: "BAD ID" }, null, { ...s.workouts![0], vol: "double" }] })).workouts).toBeUndefined();
  });
});

describe("shooting workouts: part of one, already tracked, and taking it back", () => {
  it("a part adds only what was made, never more than the workout asks for, and is not a completion", () => {
    const s = partialWorkout(EMPTY_SHOTS, btc, "full", { rim: 20, floater: 5, mid: 500, three: 40 }, "aaaaaa01", DAY, 1);
    expect(makesOn(s, DAY)).toEqual({ rim: 20, floater: 5, mid: 90, ft: 0, three: 0 });
    expect(s.workouts![0]).toMatchObject({ kind: "partial", makes: 115 });
    expect(timesDone(s, "btc-150")).toBe(0);
    expect(partialWorkout(EMPTY_SHOTS, btc, "full", {}, "aaaaaa02", DAY, 1)).toBe(EMPTY_SHOTS);
  });
  it("already tracked: the workout counts and no makes are added a second time", () => {
    const tracked = addMakes(EMPTY_SHOTS, DAY, "mid", 50, 1, "q1");
    const s = markWorkout(tracked, pull, "full", "aaaaaa01", DAY, 2);
    expect(career(s).total).toBe(50);
    expect(timesDone(s, "pull-up-50")).toBe(1);
  });
  it("undo takes the makes back with correction entries, once, and the workout no longer counts", () => {
    const hand = addMakes(EMPTY_SHOTS, DAY, "mid", 7, 1, "q1");
    const done = completeWorkout(hand, btc, "full", "aaaaaa01", DAY, 2);
    const back = undoWorkout(done, "aaaaaa01", 3);
    expect(makesOn(back, DAY)).toEqual({ rim: 0, floater: 0, mid: 7, ft: 0, three: 0 });
    expect(back.entries.filter((e) => e.id.startsWith("u:aaaaaa01:")).every((e) => e.n < 0)).toBe(true);
    expect(timesDone(back, "btc-150")).toBe(0);
    expect(undoWorkout(back, "aaaaaa01", 4)).toBe(back);
    // a backup from before the undo cannot bring the makes back
    expect(career(mergeShots(back, done)).total).toBe(7);
    expect(career(mergeShots(done, back)).total).toBe(7);
    expect(timesDone(mergeShots(done, back), "btc-150")).toBe(0);
  });
  it("half volume adds its makes and does not count toward the badge", () => {
    const s = completeWorkout(EMPTY_SHOTS, btc, "half", "aaaaaa01", DAY, 1);
    expect(career(s).total).toBe(75);
    expect(timesDone(s, "btc-150")).toBe(0);
  });
});

describe("shooting workouts: one badge each, leveling up at 5, 10, 20, 50, 100, 150", () => {
  it("has the levels Coach T set", () => {
    expect(WORKOUT_LEVELS).toEqual([5, 10, 20, 50, 100, 150]);
  });
  it("is not earned before the fifth completion, and shows how far along it is", () => {
    const b = badge(many(4), "wk-pull-up-50");
    expect(b).toMatchObject({ earned: false, level: 0, have: 4, target: 5 });
  });
  it("levels up at each number, dated the day of the workout that got there", () => {
    for (const [times, level, target] of [[5, 1, 10], [9, 1, 10], [10, 2, 20], [20, 3, 50], [50, 4, 100], [100, 5, 150], [150, 6, 150], [170, 6, 150]] as const) {
      const s = many(times);
      const b = badge(s, "wk-pull-up-50");
      expect(b, `${times} times`).toMatchObject({ earned: true, level, target, levels: 6 });
      expect(b.earnedOn).toBe(completions(s, "pull-up-50")[WORKOUT_LEVELS[level - 1] - 1].day);
    }
  });
  it("one workout's completions never count toward the other's badge", () => {
    expect(badge(many(20, btc), "wk-pull-up-50")).toMatchObject({ earned: false, have: 0 });
    expect(badge(many(20, btc), "wk-btc-150")).toMatchObject({ earned: true, level: 3 });
  });
});
