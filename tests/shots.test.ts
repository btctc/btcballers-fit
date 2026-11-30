// The shot tracker counts makes, and every make counts once.
import { describe, expect, it } from "vitest";
import { addCheckIn, addMakes, bestDay, career, dayTotal, EMPTY_SHOTS, fromOldTracker, makesOn, mergeShots, nextMilestone, parseShots, removeCheckIn, roadTo3, setGoal, shiftDay, SHOT_CATS, streak, threesUnlocked, totalsByDay, UNLOCK_AT, type ShotStore } from "@/lib/shots";

const D = "2026-11-30";
let tick = 1000;
// each call is its own entry, with its own id and time, the way taps are
const add = (s: ShotStore, cat: Parameters<typeof addMakes>[2], n: number, day = D) => addMakes(s, day, cat, n, (tick += 1), `t${tick}`);

describe("counting makes", () => {
  it("has five primary categories", () => {
    expect(SHOT_CATS.map((c) => c.id)).toEqual(["rim", "floater", "mid", "ft", "three"]);
  });
  it("adds makes to one category on one day", () => {
    const s = add(add(add(EMPTY_SHOTS, "mid", 1), "mid", 10), "rim", 5);
    expect(makesOn(s, D)).toEqual({ rim: 5, floater: 0, mid: 11, ft: 0, three: 0 });
    expect(dayTotal(makesOn(s, D))).toBe(16);
    expect(career(s).total).toBe(16);
  });
  it("taking makes back never goes below zero", () => {
    const s = add(add(EMPTY_SHOTS, "ft", 3), "ft", -10);
    expect(makesOn(s, D).ft).toBe(0);
    expect(add(s, "ft", -1)).toBe(s); // nothing to take: nothing changes
  });
  it("turns away a bad day, a fraction or a zero", () => {
    expect(addMakes(EMPTY_SHOTS, "today", "mid", 5)).toBe(EMPTY_SHOTS);
    expect(addMakes(EMPTY_SHOTS, D, "mid", 2.5)).toBe(EMPTY_SHOTS);
    expect(addMakes(EMPTY_SHOTS, D, "mid", 0)).toBe(EMPTY_SHOTS);
  });
  it("a detailed set of 25 makes with three moves on it adds exactly 25", () => {
    const base = add(EMPTY_SHOTS, "mid", 10);
    const s: ShotStore = { ...base, entries: [...base.entries, { id: "s1", day: D, cat: "mid", n: 25, at: 1, tags: { moves: ["punch-dribble", "pullback", "side-step"] } }] };
    expect(makesOn(s, D).mid).toBe(35);
    expect(career(s).total).toBe(35);
  });
});

describe("the road to the three-point line", () => {
  it("threes are locked until 5,000 mid-range and free throw makes", () => {
    expect(add(EMPTY_SHOTS, "three", 1)).toBe(EMPTY_SHOTS);
    let s = add(add(EMPTY_SHOTS, "mid", 3000, "2026-11-01"), "ft", 1999, "2026-11-02");
    expect(roadTo3(s)).toBe(4999);
    expect(threesUnlocked(s)).toBe(false);
    s = add(s, "ft", 1, "2026-11-03");
    expect(threesUnlocked(s)).toBe(true);
    expect(makesOn(add(s, "three", 7), D).three).toBe(7);
  });
  it("layups and floaters do not count toward it", () => {
    const s = add(add(EMPTY_SHOTS, "rim", 6000), "floater", 6000);
    expect(career(s).total).toBe(12000);
    expect(roadTo3(s)).toBe(0);
    expect(threesUnlocked(s)).toBe(false);
  });
  it("the unlock number is 5,000", () => {
    expect(UNLOCK_AT).toBe(5000);
  });
});

describe("streak, best day, goal and milestones", () => {
  it("counts days in a row, and a day not logged yet does not break it", () => {
    let s = EMPTY_SHOTS;
    for (const d of ["2026-11-27", "2026-11-28", "2026-11-29"]) s = add(s, "mid", 5, d);
    expect(streak(s, D)).toBe(3); // nothing today yet
    expect(streak(add(s, "ft", 1), D)).toBe(4);
    expect(streak(s, "2026-12-02")).toBe(0); // two days missed
    expect(streak(EMPTY_SHOTS, D)).toBe(0);
  });
  it("moves a day back and forward across a month", () => {
    expect(shiftDay("2026-12-01", -1)).toBe("2026-11-30");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("finds the best day, and says nothing when there is none", () => {
    expect(bestDay(EMPTY_SHOTS)).toBeNull();
    expect(bestDay(add(add(EMPTY_SHOTS, "mid", 40, "2026-11-01"), "mid", 90, "2026-11-02"))).toEqual({ day: "2026-11-02", makes: 90 });
  });
  it("keeps the daily goal sensible", () => {
    expect(setGoal(EMPTY_SHOTS, 400).goal).toBe(400);
    expect(setGoal(EMPTY_SHOTS, 999999).goal).toBe(5000);
    expect(setGoal(EMPTY_SHOTS, -5).goal).toBe(150);
    expect(setGoal(EMPTY_SHOTS, Number.NaN).goal).toBe(150);
  });
  it("names the next career milestone", () => {
    expect(nextMilestone(0)).toBe(100);
    expect(nextMilestone(100)).toBe(500);
    expect(nextMilestone(4999)).toBe(5000);
    expect(nextMilestone(10_000_000)).toBeNull();
  });
});

describe("session check-ins", () => {
  it("saves a feeling with a reason and the makes so far", () => {
    const s = addCheckIn(add(EMPTY_SHOTS, "mid", 30), D, "confident", "  shots felt smooth  ", 100);
    expect(s.checkins[D]).toEqual([{ f: "confident", why: "shots felt smooth", at: 100, makes: 30 }]);
    expect(removeCheckIn(s, D, 100).checkins).toEqual({});
  });
  it("needs a real feeling and a reason", () => {
    expect(addCheckIn(EMPTY_SHOTS, D, "confident", "", 1)).toBe(EMPTY_SHOTS);
    expect(addCheckIn(EMPTY_SHOTS, D, "made-up" as never, "because", 1)).toBe(EMPTY_SHOTS);
  });
  it("cuts a very long reason and caps check-ins in a day", () => {
    let s = addCheckIn(EMPTY_SHOTS, D, "happy", "x".repeat(900), 1);
    expect(s.checkins[D][0].why.length).toBe(200);
    for (let i = 2; i < 20; i++) s = addCheckIn(s, D, "happy", "again", i);
    expect(s.checkins[D].length).toBe(6);
  });
});

describe("saved and loaded records", () => {
  it("comes back the same after being saved and read", () => {
    const s = addCheckIn(setGoal(add(add(EMPTY_SHOTS, "mid", 40), "rim", 12), 300), D, "happy", "good day", 5);
    expect(parseShots(JSON.stringify(s))).toEqual(s);
  });
  it("every tap is its own entry with a permanent id", () => {
    const s = add(add(add(EMPTY_SHOTS, "mid", 5), "mid", 5), "ft", 10);
    expect(s.entries).toHaveLength(3);
    expect(new Set(s.entries.map((e) => e.id)).size).toBe(3);
    expect(s.entries.every((e) => e.day === D && e.at > 0)).toBe(true);
  });
  it("throws away anything that does not look right, and keeps the rest", () => {
    const s = parseShots(
      JSON.stringify({
        v: 2,
        goal: "lots",
        entries: [
          { id: "ok-1", day: D, cat: "mid", n: 40, at: 5 },
          { id: "ok-1", day: D, cat: "mid", n: 40, at: 5 }, // the same id twice
          { id: "BAD ID", day: D, cat: "mid", n: 5, at: 1 },
          { id: "x1", day: D, cat: "dunk", n: 5, at: 1 },
          { id: "x2", day: "not-a-day", cat: "mid", n: 5, at: 1 },
          { id: "x3", day: D, cat: "ft", n: 2.5, at: 1 },
          { id: "x4", day: D, cat: "ft", n: 0, at: 1 },
          { id: "<script>", day: D, cat: "rim", n: 9, at: 1 },
          "junk",
        ],
        checkins: { [D]: [{ f: "happy", why: "ok", at: 5, makes: 1 }, { f: "<img onerror=x>", why: "x", at: 6, makes: 1 }, "junk"] },
      }),
    );
    expect(s.entries.map((e) => e.id)).toEqual(["ok-1"]);
    expect(s.checkins[D].map((c) => c.f)).toEqual(["happy"]);
    expect(s.goal).toBe(150);
    expect(JSON.stringify(s)).not.toContain("<");
    for (const bad of ["nope", "null", "[]", JSON.stringify({ v: 9, entries: [] })]) expect(parseShots(bad)).toEqual(EMPTY_SHOTS);
  });
  it("a record saved before entries existed is read once, and reading it again adds nothing", () => {
    const old = JSON.stringify({ v: 1, goal: 300, days: { [D]: { mid: 40, ft: 10 } }, sets: [{ id: "s1", day: D, cat: "rim", makes: 25, at: 9 }], checkins: {} });
    const s = parseShots(old);
    expect(makesOn(s, D)).toMatchObject({ mid: 40, ft: 10, rim: 25 });
    expect(s.goal).toBe(300);
    expect(career(mergeShots(s, parseShots(old))).total).toBe(75);
  });
});

describe("putting two copies of the record together", () => {
  it("loading the same record twice never counts a make twice", () => {
    const s = add(add(EMPTY_SHOTS, "mid", 40), "ft", 10);
    const once = mergeShots(s, s);
    expect(career(once).total).toBe(50);
    expect(mergeShots(once, s)).toEqual(once);
  });
  it("two devices that logged different things end up with all of it", () => {
    const shared = add(EMPTY_SHOTS, "mid", 40, "2026-11-01");
    const phone = add(shared, "ft", 20, "2026-11-02");
    const tablet = add(shared, "mid", 15, "2026-11-01");
    const m = mergeShots(phone, tablet);
    expect(totalsByDay(m)["2026-11-01"].mid).toBe(55); // 40 they share, once, plus the tablet's 15
    expect(totalsByDay(m)["2026-11-02"].ft).toBe(20);
  });
  it("a total that was corrected stays corrected when an older backup is loaded", () => {
    const mistake = add(EMPTY_SHOTS, "mid", 50); // meant to tap 5
    const backup = mistake; // a backup saved before the fix
    const fixed = add(add(mistake, "mid", -50), "mid", 5);
    expect(makesOn(fixed, D).mid).toBe(5);
    expect(makesOn(mergeShots(fixed, backup), D).mid).toBe(5); // the 50 does not come back
    expect(makesOn(mergeShots(backup, fixed), D).mid).toBe(5); // whichever way round
  });
  it("undo travels with the record like any other entry", () => {
    const s = add(add(EMPTY_SHOTS, "ft", 25), "ft", -25);
    expect(s.entries).toHaveLength(2);
    expect(career(mergeShots(EMPTY_SHOTS, s)).total).toBe(0);
  });
});

describe("bringing in the first shot tracker's backup", () => {
  it("reads its days, goal and check-ins", () => {
    const s = fromOldTracker(JSON.stringify({ goal: 300, days: { "2026-10-01": { mid: 120, ft: 40, three: 0 }, "2026-10-02": 75 }, moods: { "2026-10-01": [{ f: "confident", why: "hit my goal", at: "2026-10-01T22:10:00.000Z", makes: 160 }] } }));
    expect(s).not.toBeNull();
    expect(totalsByDay(s!)).toMatchObject({ "2026-10-01": { mid: 120, ft: 40, three: 0 }, "2026-10-02": { mid: 75 } }); // a bare number was mid-range
    expect(career(mergeShots(s!, fromOldTracker(JSON.stringify({ days: { "2026-10-01": { mid: 120, ft: 40 }, "2026-10-02": 75 } }))!)).total).toBe(235); // the same file twice is still 235
    expect(s!.goal).toBe(300);
    expect(s!.checkins["2026-10-01"][0]).toMatchObject({ f: "confident", why: "hit my goal", makes: 160 });
    expect(career(s!).total).toBe(235);
  });
  it("turns away a file that is not one", () => {
    for (const bad of ["nope", "{}", JSON.stringify({ days: {} }), JSON.stringify({ app: "btc-ballers-playbook", v: 1 })]) expect(fromOldTracker(bad)).toBeNull();
  });
});
