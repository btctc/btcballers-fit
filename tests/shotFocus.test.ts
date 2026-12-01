// Today's focus has to be earned by what the athlete did, and can never stand in for the goal.
import { describe, expect, it } from "vitest";
import { addMakes, EMPTY_SHOTS, type ShotStore } from "@/lib/shots";
import { focusLine, focusSize, LAB_SHOTS, suggestFocus } from "@/lib/shotFocus";
import type { ReadRecord } from "@/lib/training";

const TODAY = "2026-11-30";
const NOW = Date.UTC(2026, 10, 30, 18);
const DAY = 86_400_000;
let tick = 1;
const add = (s: ShotStore, cat: Parameters<typeof addMakes>[2], n: number, day: string) => addMakes(s, day, cat, n, (tick += 1), `f${tick}`);
const lab = (read: string, grade: ReadRecord["grade"], at: number, more: Partial<ReadRecord> = {}): ReadRecord => ({ game: "lab", play: "pnr", read, grade, score: grade === "Optimal" ? 1 : 0, correct: grade === "Optimal", kind: "assessment", timedOut: false, ms: 900, mode: "rookie", at, ...more });
// every category touched in the last few days
const fresh = ["rim", "floater", "mid", "ft"].reduce((s, c) => add(s, c as "rim", 30, "2026-11-29"), EMPTY_SHOTS);

describe("which lab reads point at a shot", () => {
  it("comes from the grades Coach T approved: only a coverage whose best answer is a shot is used", () => {
    expect(LAB_SHOTS.find((x) => x.play === "pnr" && x.read === "low-drop")?.cat).toBeDefined();
    for (const x of LAB_SHOTS) expect(["rim", "floater", "mid"], `${x.play} ${x.read}`).toContain(x.cat);
    expect(LAB_SHOTS.some((x) => x.read === "blitz")).toBe(false); // the best answer to a blitz is a pass
  });
});

describe("today's focus", () => {
  it("with no history says so and offers a starter, without inventing a weakness", () => {
    const f = suggestFocus(EMPTY_SHOTS, [], TODAY, NOW);
    expect(f).toMatchObject({ cat: "ft", makes: 25, from: "starter" });
    expect(f.why).toMatch(/No makes tracked yet/);
  });
  it("turns a read missed lately into reps of the shot that was the right answer", () => {
    const shot = LAB_SHOTS.find((x) => x.play === "pnr")!;
    const f = suggestFocus(fresh, [lab(shot.read, "Poor", NOW - 2 * DAY)], TODAY, NOW);
    expect(f.from).toBe("read");
    expect(f.cat).toBe(shot.cat);
    expect(f.why).toContain(shot.coverage);
  });
  it("lets a missed read go once they get it right, when it is old, or when it was only a replay", () => {
    const shot = LAB_SHOTS.find((x) => x.play === "pnr")!;
    expect(suggestFocus(fresh, [lab(shot.read, "Poor", NOW - 3 * DAY), lab(shot.read, "Optimal", NOW - DAY)], TODAY, NOW).from).not.toBe("read");
    expect(suggestFocus(fresh, [lab(shot.read, "Poor", NOW - 30 * DAY)], TODAY, NOW).from).not.toBe("read");
    expect(suggestFocus(fresh, [lab(shot.read, "Poor", NOW - DAY, { kind: "replay" })], TODAY, NOW).from).not.toBe("read");
  });
  it("names a kind of shot left alone, with the real number of days", () => {
    let s = fresh;
    for (let d = 0; d < 9; d++) for (const c of ["rim", "mid", "ft"] as const) s = add(s, c, 10, `2026-11-${String(30 - d).padStart(2, "0")}`);
    s = add(add(s, "floater", -30, "2026-11-29"), "floater", 20, "2026-11-21");
    const f = suggestFocus(s, [], TODAY, NOW);
    expect(f).toMatchObject({ cat: "floater", from: "neglected" });
    expect(f.why).toBe("No floaters in 9 days.");
  });
  it("says when a kind of shot has never been logged", () => {
    const f = suggestFocus(add(EMPTY_SHOTS, "mid", 40, "2026-11-29"), [], TODAY, NOW);
    expect(f.why).toMatch(/^You have not tracked any /);
  });
  it("never suggests threes before the 5,000 unlock", () => {
    const stores = [EMPTY_SHOTS, fresh, add(EMPTY_SHOTS, "rim", 9000, "2026-11-01"), add(add(EMPTY_SHOTS, "mid", 4000, "2026-11-01"), "ft", 999, "2026-11-02")];
    for (const s of stores) expect(suggestFocus(s, [], TODAY, NOW).cat).not.toBe("three");
    const unlocked = add(add(fresh, "mid", 3000, "2026-11-28"), "ft", 3000, "2026-11-28");
    expect(suggestFocus(unlocked, [], TODAY, NOW)).toMatchObject({ cat: "three" }); // never logged, and now allowed
  });
  it("asks for less from a beginner and more from a veteran", () => {
    expect([0, 499, 500, 4999, 5000, 90000].map((t) => focusSize(t))).toEqual([25, 25, 50, 50, 100, 100]);
    // never more than half of the goal the athlete set
    expect(focusSize(90000, 150)).toBe(75);
    expect(focusSize(90000, 60)).toBe(30);
    expect(focusSize(0, 150)).toBe(25);
    expect(focusSize(90000, 10)).toBe(5);
    // small and unusual goals: never over half, whatever the goal is
    for (const goal of [2, 3, 7, 9, 11, 19, 23, 37, 61, 149, 151, 333, 5000]) for (const total of [0, 600, 90000]) expect(focusSize(total, goal), `goal ${goal}`).toBeLessThanOrEqual(goal / 2);
    expect(focusSize(90000, 23)).toBe(10);
    expect(focusSize(90000, 7)).toBe(3);
    expect(focusSize(90000, 1)).toBe(1); // a goal of 1 still asks for 1
  });
});

describe("the line the athlete reads", () => {
  const f = { cat: "floater" as const, makes: 50, why: "", from: "neglected" as const };
  it("frames the focus as part of the daily goal, never as enough", () => {
    expect(focusLine(f, 0, 0, 250)).toBe("Start with 50 floaters. That is part of your 250, not instead of it.");
  });
  it("after the focus is done it points straight at the rest of the goal", () => {
    expect(focusLine(f, 50, 50, 250)).toBe("Focus done. Keep going: 200 more to hit today's goal.");
  });
  it("only stops pushing the goal once the goal is met", () => {
    expect(focusLine(f, 60, 260, 250)).toBe("Focus done and goal done. Everything from here is extra work.");
  });
});
