import { describe, expect, it } from "vitest";
import { achievements, WORKOUT_LEVELS } from "@/lib/achievements";
import { EMPTY_STORE } from "@/lib/mastery";
import { at } from "@/lib/courtMath";
import { addMakes, career, EMPTY_SHOTS, MAX_DAY, MAX_ENTRIES, makesOn, mergeShots, parseShots, roadTo3, type ShotStore } from "@/lib/shots";
import { completeWorkout, completions, makesOf, markWorkout, partialWorkout, timesDone, totalOf, undoWorkout, workoutIsWhole, RIM, workoutById, WORKOUTS } from "@/lib/workouts";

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
  it("every rep that is drawn can really be done: in bounds, at a pace a player can run, the ball in the right hands, shot from the right range", () => {
    for (const w of WORKOUTS) {
      for (const s of w.stages) {
        for (const [deep, clips] of [[false, s.clips], [true, s.three?.clips ?? []]] as const) {
          if (!deep) expect(clips.length, s.id).toBeGreaterThan(0);
          for (const c of clips) {
            const tag = `${w.id} ${s.id}${deep ? " (three)" : ""}`;
            for (const [x, y] of [...c.path, ...(c.passer ? [c.passer] : [])]) {
              expect(x, tag).toBeGreaterThanOrEqual(15);
              expect(x, tag).toBeLessThanOrEqual(485);
              expect(y, tag).toBeGreaterThanOrEqual(105);
              expect(y, tag).toBeLessThanOrEqual(447); // a whole player inside the baseline
            }
            const [sx, sy] = c.path[c.path.length - 1];
            const feet = Math.hypot(sx - RIM[0], sy - RIM[1]) / 10;
            if (deep) {
              // behind the line: 22 feet in the corners, 23 feet 9 inches above the break
              expect(sy > 322 ? Math.abs(sx - 250) > 220 : feet > 23.75, tag).toBe(true);
            } else {
              if (s.cat === "rim") expect(feet, tag).toBeLessThan(4);
              if (s.cat === "floater") expect(feet > 5 && feet < 12, tag).toBe(true);
              if (s.cat === "mid") expect(feet >= 12 && feet < 21, tag).toBe(true);
              if (s.cat === "ft") expect([sx, sy], tag).toEqual([250, 272]);
            }
            // the shooter has stopped before the ball leaves, and has the ball when it does
            expect(c.shot, tag).toBeGreaterThanOrEqual(c.path[c.path.length - 2][2]);
            expect(c.shot + 0.22, tag).toBeLessThanOrEqual(1);
            if (c.toss) expect(c.toss.at < c.toss.land && c.toss.land <= c.toss.catch && c.toss.catch <= c.shot, tag).toBe(true);
            if (c.pass) expect(!!c.passer && c.pass.at < c.pass.land && c.pass.land <= c.shot, tag).toBe(true);
            if (c.give) expect(!!c.pass && c.give.at < c.give.land && c.give.land <= c.pass!.at, tag).toBe(true);
            // no leg of the rep is faster than a player can run: 20 feet a second
            const seconds = (c.ms ?? 2600) / 1000;
            for (let i = 1; i < c.path.length; i += 1) {
              const [a, b] = [c.path[i - 1], c.path[i]];
              const run = Math.hypot(b[0] - a[0], b[1] - a[1]) / 10;
              if (run > 0) expect(run / ((b[2] - a[2]) * seconds), tag).toBeLessThan(20);
            }
            // a screen stands beside the shooter's path, never on it
            if (c.screen) for (let t = 0; t <= 1; t += 0.01) expect(Math.hypot(at(c.path, t)[0] - c.screen.at[0], at(c.path, t)[1] - c.screen.at[1]), tag).toBeGreaterThan(17);
          }
        }
      }
    }
  });
  it("Five-Spot 50 is corner, wing, top, wing, corner, 10 makes each, in mid-range or behind the line", () => {
    const five = workoutById("five-spot-50")!;
    expect(five.stages.map((s) => s.name)).toEqual(["Corner", "Wing", "Top", "Wing", "Corner"]);
    expect(makesOf(five, "full")).toEqual({ rim: 0, floater: 0, mid: 50, ft: 0, three: 0 });
    expect(makesOf(five, "full", true)).toEqual({ rim: 0, floater: 0, mid: 0, ft: 0, three: 50 });
    expect(totalOf(five, "half")).toBe(25);
    expect(five.stages.every((s) => s.clips[0].passer)).toBe(true);
  });
  it("Game Action 100 has Coach T's nine actions and numbers, and his half: five-spot 11, jab 4, the rest 5", () => {
    const game = workoutById("game-action-100")!;
    expect(game.stages.map((s) => [s.id, s.full, s.half])).toEqual([["five-spot", 25, 11], ["lift", 10, 5], ["drift", 10, 5], ["relocate", 10, 5], ["transition", 10, 5], ["drag", 10, 5], ["jab", 5, 4], ["screen-the-screener", 10, 5], ["flare", 10, 5]]);
    expect(totalOf(game, "full")).toBe(100);
    expect(totalOf(game, "half")).toBe(50);
    expect(makesOf(game, "full", true).three).toBe(100);
    // every action but the five spots is shown from both sides of the floor
    for (const s of game.stages.slice(1)) {
      expect(s.clips, s.id).toHaveLength(2);
      expect(s.clips[1].path.map(([x, y]) => [500 - x, y]), s.id).toEqual(s.clips[0].path.map(([x, y]) => [x, y]));
    }
    // Coach T's passers: top of the key on the lift, the far slot on the relocate and the flare, the same-side dunker spot on screen the screener
    const first = (id: string) => game.stages.find((s) => s.id === id)!.clips[0];
    expect(first("lift").passer).toEqual([250, 150]);
    expect(first("screen-the-screener").passer).toEqual([368, 440]);
    expect(first("screen-the-screener").path[0][0]).toBeGreaterThan(250); // the same side as the passer
    for (const id of ["relocate", "flare"]) {
      const c = first(id);
      expect(Math.sign(c.passer![0] - 250) * Math.sign(c.path[c.path.length - 1][0] - 250), id).toBe(-1);
    }
    // pass and relocate: the shooter starts in a slot with the ball, the passer is in the other slot, and the shot is from the wing on the shooter's own side
    const relo = first("relocate");
    expect(relo.give).toBeTruthy();
    expect(relo.path[0].slice(0, 2)).toEqual([325, 240]);
    expect(relo.passer).toEqual([165, 168]);
    expect(Math.sign(relo.path[0][0] - 250)).toBe(Math.sign(relo.path[relo.path.length - 1][0] - 250));
    // the flare catch is higher up the floor than the other wing shots
    expect(first("flare").path[4][1]).toBeLessThan(first("lift").path[3][1]);
    expect(btc.stages[2].say).toBe("Catch and shoot from mid-range. Move around the floor.");
    // the drag is dribbled, not passed: slot to the far elbow, across the middle
    const drag = first("drag");
    expect(drag.pass).toBeUndefined();
    expect(Math.sign(drag.path[0][0] - 250) * Math.sign(drag.path[drag.path.length - 1][0] - 250)).toBe(-1);
    expect(drag.screen && first("flare").screen).toBeTruthy();
  });
  it("a workout with a screen in it tells the athlete to bring something to be the screen", () => {
    for (const w of WORKOUTS) {
      const screens = w.stages.some((s) => [...s.clips, ...(s.three?.clips ?? [])].some((c) => c.screen));
      expect(/screen/i.test(w.gear), w.id).toBe(screens);
    }
  });
  it("the three-point version cannot be credited before the line is earned", () => {
    const five = workoutById("five-spot-50")!;
    expect(completeWorkout(EMPTY_SHOTS, five, "full", "aaaaaa01", DAY, 1, true)).toBe(EMPTY_SHOTS);
    let earned: ShotStore = EMPTY_SHOTS;
    for (let i = 0; i < 2; i += 1) earned = addMakes(earned, `2026-11-0${i + 1}`, "mid", 2500, i + 1, `m${i}`);
    expect(makesOn(completeWorkout(earned, five, "full", "aaaaaa01", DAY, 9, true), DAY).three).toBe(50);
  });
  it("every workout has an id a saved record can hold, and no workout asks for a three", () => {
    for (const w of WORKOUTS) {
      expect(w.id).toMatch(/^[a-z0-9-]{2,24}$/);
      expect(w.stages.every((s) => s.cat !== "three" && s.full > 0 && s.half > 0 && s.half < s.full)).toBe(true); // threes are only ever the moved-back version
    }
  });
});

describe("shooting workouts: one tap, one workout", () => {
  it("adds every kind of shot to the record the tracker already uses", () => {
    const s = completeWorkout(EMPTY_SHOTS, btc, "full", "aaaaaa01", DAY, 1);
    expect(makesOn(s, DAY)).toEqual({ rim: 20, floater: 20, mid: 90, ft: 20, three: 0 });
    expect(career(s).total).toBe(150);
    expect(s.workouts).toEqual([{ id: "aaaaaa01", w: "btc-150", vol: "full", kind: "full", day: DAY, at: 1, makes: 150, by: { rim: 20, floater: 20, mid: 90, ft: 20 }, ver: 1 }]);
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

describe("shooting workouts: nothing is half saved (Codex review, 2026-12-02)", () => {
  const nearlyFull = addMakes(EMPTY_SHOTS, DAY, "mid", MAX_DAY - 40, 1, "big"); // the day has room for 40 more mid-range makes

  it("a full workout that cannot go in whole adds nothing and is not recorded", () => {
    // BTC Ballers 150 needs 90 mid-range. Only 40 fit. The rim, floater and free throw makes would fit, and still nothing is added.
    expect(completeWorkout(nearlyFull, btc, "full", "aaaaaa01", DAY, 2)).toBe(nearlyFull);
    expect(completeWorkout(nearlyFull, pull, "full", "aaaaaa02", DAY, 2)).toBe(nearlyFull);
    // the same workout on a day with room goes in whole
    expect(career(completeWorkout(nearlyFull, btc, "full", "aaaaaa03", "2026-12-02", 2)).total).toBe(MAX_DAY - 40 + 150);
    // a record with no room left for entries takes nothing
    const full: ShotStore = { ...EMPTY_SHOTS, entries: Array.from({ length: MAX_ENTRIES }, (_, i) => ({ id: `e${i}`, day: "2020-01-01", cat: "ft" as const, n: 1, at: i })) };
    expect(completeWorkout(full, pull, "full", "aaaaaa04", DAY, 2)).toBe(full);
  });
  it("a part that cannot go in whole adds nothing either", () => {
    expect(partialWorkout(nearlyFull, btc, "full", { rim: 5, mid: 60 }, "aaaaaa01", DAY, 2)).toBe(nearlyFull);
    expect(career(partialWorkout(nearlyFull, btc, "full", { rim: 5, mid: 40 }, "aaaaaa02", DAY, 2)).total).toBe(MAX_DAY + 5);
  });
  it("the record keeps what was done, as it was done: the split, the range and the version", () => {
    const five = workoutById("five-spot-50")!;
    let earned: ShotStore = EMPTY_SHOTS;
    for (let i = 0; i < 2; i += 1) earned = addMakes(earned, `2026-11-0${i + 1}`, "mid", 2500, i + 1, `m${i}`);
    const s = completeWorkout(completeWorkout(earned, btc, "full", "aaaaaa01", DAY, 5), five, "half", "aaaaaa02", DAY, 6, true);
    expect(s.workouts![0]).toMatchObject({ by: { rim: 20, floater: 20, mid: 90, ft: 20 }, ver: 1, makes: 150 });
    expect(s.workouts![0].deep).toBeUndefined();
    expect(s.workouts![1]).toMatchObject({ by: { three: 25 }, deep: true, ver: 1, vol: "half" });
    // it all survives being saved, read back and merged with a copy of itself
    expect(parseShots(JSON.stringify(s))).toEqual(s);
    expect(mergeShots(s, parseShots(JSON.stringify(s))).workouts).toEqual(s.workouts);
    // a bad split in a file is dropped, not trusted
    expect(parseShots(JSON.stringify({ ...s, workouts: [{ ...s.workouts![0], by: { rim: -4, mid: "lots", nope: 9 }, ver: "two" }] })).workouts![0]).toEqual({ ...s.workouts![0], by: undefined, ver: undefined });
  });
  it("is only called whole when every entry is there: the right id, day, kind and number", () => {
    const s = completeWorkout(EMPTY_SHOTS, btc, "full", "aaaaaa01", DAY, 1);
    expect(workoutIsWhole(s, "aaaaaa01")).toBe(true);
    expect(workoutIsWhole(s, "nope0000")).toBe(false);
    const swap = (fn: (e: ShotStore["entries"][number]) => ShotStore["entries"][number] | null) => ({ ...s, entries: s.entries.map(fn).filter((e): e is ShotStore["entries"][number] => !!e) });
    expect(workoutIsWhole(swap((e) => (e.cat === "ft" ? null : e)), "aaaaaa01")).toBe(false); // one entry missing
    expect(workoutIsWhole(swap((e) => (e.cat === "mid" ? { ...e, n: 89 } : e)), "aaaaaa01")).toBe(false); // wrong number
    expect(workoutIsWhole(swap((e) => (e.cat === "rim" ? { ...e, day: "2026-12-02" } : e)), "aaaaaa01")).toBe(false); // wrong day
    expect(workoutIsWhole(swap((e) => (e.cat === "floater" ? { ...e, cat: "rim" } : e)), "aaaaaa01")).toBe(false); // wrong kind of shot
    expect(workoutIsWhole(markWorkout(EMPTY_SHOTS, pull, "full", "aaaaaa02", DAY, 1), "aaaaaa02")).toBe(true); // already tracked: no entries, and none expected
    // a workout saved before the split was written down still counts as there
    const old: ShotStore = { ...s, workouts: [{ id: "aaaaaa01", w: "btc-150", vol: "full", kind: "full", day: DAY, at: 1, makes: 150 }] };
    expect(workoutIsWhole(old, "aaaaaa01")).toBe(true);
  });
  it("undo that cannot take every make back changes nothing, and the workout still counts", () => {
    const done = completeWorkout(EMPTY_SHOTS, btc, "full", "aaaaaa01", DAY, 1);
    // the athlete then fixed the day's mid-range down to 30, so 90 can no longer come off
    const fixed = addMakes(done, DAY, "mid", -60, 2, "fix1");
    expect(undoWorkout(fixed, "aaaaaa01", 3)).toBe(fixed);
    expect(timesDone(fixed, "btc-150")).toBe(1);
    // a clean undo is whole, corrections and all
    const back = undoWorkout(done, "aaaaaa01", 3);
    expect(workoutIsWhole(back, "aaaaaa01")).toBe(true);
    expect(workoutIsWhole({ ...back, entries: back.entries.filter((e) => e.id !== "u:aaaaaa01:ft") }, "aaaaaa01")).toBe(false);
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
