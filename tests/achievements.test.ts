// Achievements are worked out from the athlete's own records. STATUS: Draft, Coach review required.
import { describe, expect, it } from "vitest";
import { achievements, BIG_DAY, DEFS, factsFrom, LADDER, nextRung, nextUp, onALadder, sayDay, titleFor } from "@/lib/achievements";
import type { Progress } from "@/lib/backup";
import { EMPTY_STORE } from "@/lib/mastery";
import { longestStreak, addMakes, EMPTY_SHOTS, UNLOCK_AT, type ShotCat, type ShotStore } from "@/lib/shots";
import type { ReadRecord } from "@/lib/training";

const none: Progress = { mastery: EMPTY_STORE, reads: [], quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots: EMPTY_SHOTS };
let tick = 1;
const makes = (s: ShotStore, cat: ShotCat, n: number, day = "2026-11-30") => addMakes(s, day, cat, n, (tick += 1), `a${tick}`);
const earned = (p: Progress) => achievements(p).filter((a) => a.earned).map((a) => a.id);
const read = (game: ReadRecord["game"], correct: boolean, i: number): ReadRecord => ({ v: 2, id: `r${game}${i}${correct}`, game, play: "x", read: "x", correct, score: correct ? 1 : 0, kind: "assessment", timedOut: false, ms: null, mode: "study", at: i });
const concept = (box: number, correct: number) => ({ box, total: correct, correct, lastAt: 1, dueAt: 2 });

describe("the list itself", () => {
  it("every badge has its own id, a name, a plain way to earn it and a real target", () => {
    expect(new Set(DEFS.map((d) => d.id)).size).toBe(DEFS.length);
    for (const d of DEFS) {
      expect(d.name.length, d.id).toBeGreaterThan(2);
      expect(d.how.endsWith("."), d.id).toBe(true);
      expect(d.how, d.id).not.toMatch(/\u2014|log in|open the app/i); // nothing for just opening the app, and no em dashes
      expect(d.target, d.id).toBeGreaterThan(0);
    }
  });
  it("a new athlete has earned nothing and is a Tryout", () => {
    expect(earned(none)).toEqual([]);
    expect(titleFor(none)).toBe("Tryout");
    for (const a of achievements(none)) expect(a.have, a.id).toBe(0);
  });
});

describe("shooting badges", () => {
  it("the first makes earn First Bucket and nothing else", () => {
    expect(earned({ ...none, shots: makes(EMPTY_SHOTS, "rim", 5) })).toEqual(["first-bucket"]);
  });
  it("a big day is a fixed number, so lowering the daily goal earns nothing", () => {
    const short = { ...makes(EMPTY_SHOTS, "mid", BIG_DAY - 1), goal: 10 };
    expect(earned({ ...none, shots: short })).not.toContain("big-day");
    expect(earned({ ...none, shots: makes(short, "ft", 1) })).toContain("big-day");
  });
  it("ten big days means ten different days", () => {
    let s = EMPTY_SHOTS;
    for (let d = 1; d <= 9; d++) s = makes(s, "mid", BIG_DAY, `2026-11-${String(d).padStart(2, "0")}`);
    s = makes(s, "mid", BIG_DAY * 5, "2026-11-09"); // a huge day is still one day
    expect(earned({ ...none, shots: s })).not.toContain("big-days-10");
    expect(earned({ ...none, shots: makes(s, "mid", BIG_DAY, "2026-11-10") })).toContain("big-days-10");
  });
  it("layups and floaters never count toward the three-point line (Coach T)", () => {
    const s = makes(makes(EMPTY_SHOTS, "rim", 6000), "floater", 6000);
    expect(earned({ ...none, shots: s })).not.toContain("earned-the-line");
    expect(factsFrom({ ...none, shots: s }).road).toBe(0);
    const earnedIt = makes(makes(EMPTY_SHOTS, "mid", UNLOCK_AT - 500), "ft", 500);
    expect(earned({ ...none, shots: earnedIt })).toContain("earned-the-line");
  });
  it("a corrected total takes a badge back", () => {
    const typo = makes(EMPTY_SHOTS, "ft", 500);
    expect(earned({ ...none, shots: typo })).toContain("charity-stripe");
    expect(earned({ ...none, shots: makes(typo, "ft", -450) })).not.toContain("charity-stripe");
  });
});

describe("knowledge badges", () => {
  it("a term counts when it is learned, not when it is only seen", () => {
    const seen = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`t${i}`, concept(0, 1)]));
    expect(earned({ ...none, mastery: { v: 1, concepts: seen } })).toEqual([]);
    const learned = Object.fromEntries(Array.from({ length: 25 }, (_, i) => [`t${i}`, concept(1, 2)]));
    expect(earned({ ...none, mastery: { v: 1, concepts: learned } })).toEqual(["terms-25"]);
  });
  it("mastered means the top boxes", () => {
    const top = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`t${i}`, concept(4, 6)]));
    expect(earned({ ...none, mastery: { v: 1, concepts: top } })).toContain("mastered-10");
  });
  it("the card title is the highest level cleared in order, and a skipped level stops it", () => {
    expect(titleFor({ ...none, quiz: { ...none.quiz, stars: { rookie: 2 } } })).toBe("Rookie");
    expect(titleFor({ ...none, quiz: { ...none.quiz, stars: { rookie: 3, "sixth-man": 2, starter: 2 } } })).toBe("Starter");
    expect(titleFor({ ...none, quiz: { ...none.quiz, stars: { rookie: 3, starter: 3 } } })).toBe("Rookie");
    expect(titleFor({ ...none, quiz: { ...none.quiz, stars: { rookie: 1 } } })).toBe("Tryout");
    const all = Object.fromEntries(LADDER.map((l) => [l, 2]));
    expect(titleFor({ ...none, quiz: { ...none.quiz, stars: all } })).toBe("Coach");
    expect(earned({ ...none, quiz: { ...none.quiz, stars: all } })).toEqual(["made-the-team", "depth-chart"]);
  });
});

describe("read badges", () => {
  it("only right decisions count, and term questions are not court reads", () => {
    const wrong = Array.from({ length: 200 }, (_, i) => read("film", false, i));
    const terms = Array.from({ length: 200 }, (_, i) => read("iq", true, i));
    expect(earned({ ...none, reads: [...wrong, ...terms] })).toEqual([]);
    const film = Array.from({ length: 25 }, (_, i) => read("film", true, i));
    expect(earned({ ...none, reads: film })).toEqual(["film-25"]);
    const court = [...film, ...Array.from({ length: 40 }, (_, i) => read("lab", true, i)), ...Array.from({ length: 35 }, (_, i) => read("5on5", true, i))];
    expect(earned({ ...none, reads: court })).toContain("reads-100");
  });
  it("lab coverages are counted across every lab", () => {
    const labs = { "btc-pnr-lab-v1": ["a", "b", "c", "d", "e", "f"], "btc-lab-side-pnr-v1": ["a", "b", "c", "d"] };
    expect(earned({ ...none, labs })).toEqual(["coverage-10"]);
  });
});

describe("the collection", () => {
  it("every badge has a tier and a picture, and the makes ladder goes past 10,000", () => {
    for (const d of DEFS) {
      expect([1, 2, 3, 4, 5], d.id).toContain(d.tier);
      expect(d.icon.length, d.id).toBeGreaterThan(2);
    }
    const p = { ...none, shots: makes(makes(none.shots, "mid", 13_000), "mid", 13_000, "2026-11-29") }; // a day tops out at 20,000
    expect(earned(p)).toEqual(expect.arrayContaining(["makes-10k", "makes-25k"]));
    expect(earned(p)).not.toContain("makes-50k");
  });
  it("names the badge closest to being earned", () => {
    const p = { ...none, shots: makes(makes(makes(none.shots, "ft", 160, "2026-11-10"), "ft", 160, "2026-11-15"), "ft", 160, "2026-11-20") };
    expect(nextUp(achievements(p))?.id).toBe("charity-stripe"); // 480 of 500
    expect(nextUp(achievements(none))).not.toBeNull();
    expect(nextUp(achievements(none).map((a) => ({ ...a, earned: true })))).toBeNull();
  });
});

describe("days in a row", () => {
  it("counts the longest run ever, so a day off never takes a badge away", () => {
    let s = none.shots;
    for (const d of ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-06", "2026-11-07", "2026-11-20"]) s = makes(s, "ft", 10, d);
    const p = { ...none, shots: s };
    expect(factsFrom(p).streak).toBe(4);
    expect(factsFrom(p).days).toBe(7);
    expect(earned(p)).toContain("streak-3");
    expect(earned(p)).not.toContain("streak-7");
  });
  it("there is always a next badge for an athlete past 10,000 makes", () => {
    const p = { ...none, shots: makes(makes(none.shots, "mid", 13_000), "mid", 13_000, "2026-11-29") };
    const open = achievements(p).filter((a) => !a.earned && a.group === "Shooting");
    expect(open.map((a) => a.id)).toEqual(expect.arrayContaining(["makes-50k", "makes-100k", "makes-250k"]));
    expect(DEFS.length).toBeGreaterThanOrEqual(40);
  });
});

describe("the day a badge was earned", () => {
  const dayOf = (p: Progress, id: string) => achievements(p).find((a) => a.id === id)!.earnedOn;
  it("is the day the total got there, read from the makes themselves", () => {
    const s = makes(makes(makes(EMPTY_SHOTS, "ft", 600, "2026-11-28"), "ft", 300, "2026-11-29"), "mid", 100, "2026-11-30");
    const p = { ...none, shots: s };
    expect(dayOf(p, "first-bucket")).toBe("2026-11-28");
    expect(dayOf(p, "charity-stripe")).toBe("2026-11-28"); // 500 free throws were there on day one
    expect(dayOf(p, "makes-1k")).toBe("2026-11-30"); // 600 + 300 + 100
    expect(dayOf(p, "makes-2-5k")).toBeUndefined(); // not earned, so no day
  });
  it("moves when a wrong number is fixed", () => {
    const typo = makes(EMPTY_SHOTS, "ft", 1000, "2026-11-10");
    expect(dayOf({ ...none, shots: typo }, "makes-1k")).toBe("2026-11-10");
    const fixed = makes(makes(typo, "ft", -600, "2026-11-10"), "ft", 700, "2026-11-12");
    expect(dayOf({ ...none, shots: fixed }, "makes-1k")).toBe("2026-11-12");
  });
  it("a big day, a run of days and days of work each get the day they were reached", () => {
    let s = makes(EMPTY_SHOTS, "mid", BIG_DAY, "2026-11-05");
    for (const d of ["2026-11-01", "2026-11-02", "2026-11-07", "2026-11-08", "2026-11-09", "2026-11-20"]) s = makes(s, "ft", 10, d);
    const p = { ...none, shots: s };
    expect(dayOf(p, "big-day")).toBe("2026-11-05");
    expect(dayOf(p, "streak-3")).toBe("2026-11-09"); // the 7th, 8th and 9th. A later rest day does not move it.
    expect(dayOf(p, "streak-7")).toBeUndefined();
  });
  it("a reads badge gets the day of the read that earned it, and a replay never counts", () => {
    const at = (day: number) => new Date(2026, 10, day, 12).getTime();
    const film = (i: number, day: number, kind: "assessment" | "replay" = "assessment"): ReadRecord => ({ ...read("film", true, i), at: at(day), kind });
    const reads = [...Array.from({ length: 24 }, (_, i) => film(i, 10)), film(100, 11, "replay"), film(24, 14), film(25, 15)];
    expect(dayOf({ ...none, reads }, "film-25")).toBe("2026-11-14"); // the 25th real one
  });
  it("says nothing rather than make up a day when the record does not keep one", () => {
    const learned = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`t${i}`, concept(2, 3)]));
    const p = { ...none, mastery: { ...EMPTY_STORE, concepts: learned }, quiz: { stars: { rookie: 3 }, xp: 0, bestStreak: 0 }, labs: { "btc-pnr-lab-v1": Array.from({ length: 10 }, (_, i) => `c${i}`) } };
    for (const id of ["terms-25", "made-the-team", "coverage-10"]) {
      const a = achievements(p).find((x) => x.id === id)!;
      expect(a.earned, id).toBe(true);
      expect(a.earnedOn, id).toBeUndefined();
    }
  });
  it("every earned shooting and consistency badge has a day", () => {
    let s = EMPTY_SHOTS;
    for (let d = 1; d <= 28; d++) for (const cat of ["ft", "mid", "rim", "floater"] as ShotCat[]) s = makes(s, cat, 300, `2026-10-${String(d).padStart(2, "0")}`);
    const got = achievements({ ...none, shots: s }).filter((a) => a.earned);
    expect(got.length).toBeGreaterThan(15);
    for (const a of got) expect(a.earnedOn, a.id).toMatch(/^2026-10-\d\d$/);
  });
  it("reads as a plain date", () => {
    expect(sayDay("2026-12-01")).toBe("Dec 1, 2026");
    expect(sayDay("2027-01-15")).toBe("Jan 15, 2027");
  });
});

describe("the next badge up the same ladder", () => {
  const list = achievements(none);
  const by = (id: string) => list.find((a) => a.id === id)!;
  it("points at the next one that counts the same thing", () => {
    expect(nextRung(list, by("first-bucket"))?.id).toBe("makes-1k");
    expect(nextRung(list, by("makes-1k"))?.id).toBe("makes-2-5k");
    expect(nextRung(list, by("big-day"))?.id).toBe("day-500");
    expect(nextRung(list, by("streak-30"))?.id).toBe("streak-60");
    expect(nextRung(list, by("made-the-team"))?.id).toBe("depth-chart");
  });
  it("is empty at the top, and a badge on its own is not on a ladder", () => {
    expect(nextRung(list, by("makes-250k"))).toBeNull();
    expect(onALadder(list, by("makes-250k"))).toBe(true);
    expect(nextRung(list, by("floater-500"))).toBeNull();
    expect(onALadder(list, by("floater-500"))).toBe(false);
  });
  it("every ladder climbs: a higher number never has a lower tier", () => {
    for (const a of list) {
      const up = nextRung(list, a);
      if (up) expect(up.tier, `${a.id} -> ${up.id}`).toBeGreaterThanOrEqual(a.tier);
    }
  });
});
