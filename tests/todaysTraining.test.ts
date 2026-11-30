// Today's Training has to be built from what the athlete actually needs.
import { describe, expect, it } from "vitest";
import { DAY, EMPTY_STORE, type MasteryStore } from "@/lib/mastery";
import { courtRoundsFor, mixRounds, pickCourt, planTraining, type CourtItem } from "@/lib/todaysTraining";
import type { ReadRecord } from "@/lib/training";

const terms = Array.from({ length: 30 }, (_, i) => ({ term: `T${i}`, like: i === 1 || i === 2 ? "twins" : undefined }));
const store = (c: MasteryStore["concepts"]): MasteryStore => ({ v: 1, concepts: c });
const now = 100 * DAY;

describe("Today's Training", () => {
  it("a brand new athlete gets new material, in teaching order", () => {
    const p = planTraining(terms, EMPTY_STORE, now, 5);
    expect(p.picks.map((x) => x.term)).toEqual(["T0", "T1", "T3", "T4", "T5"]); // T2 means nearly the same as T1
    expect(p).toMatchObject({ due: 0, weak: 0, fresh: 5 });
  });
  it("puts what is due first, weakest first, and still leaves room for something new", () => {
    const due = (box: number) => ({ box, total: 2, correct: 1, lastAt: 0, dueAt: now - DAY });
    const p = planTraining(terms, store({ t10: due(3), t11: due(0), t12: due(1), t13: { box: 2, total: 2, correct: 2, lastAt: 0, dueAt: now + DAY } }), now, 5);
    expect(p.picks.slice(0, 3).map((x) => x.term)).toEqual(["T11", "T12", "T10"]);
    expect(p.due).toBe(3);
    expect(p.fresh).toBe(2);
    expect(p.picks.map((x) => x.term)).not.toContain("T13"); // not due and not weak
  });
  it("brings back what the athlete keeps missing even when it is not due yet", () => {
    const p = planTraining(terms, store({ t20: { box: 1, total: 5, correct: 1, lastAt: 0, dueAt: now + DAY } }), now, 5);
    expect(p.picks[0].term).toBe("T20");
    expect(p.weak).toBe(1);
  });
  it("a session is all review when there is nothing new left", () => {
    const all = Object.fromEntries(terms.map((x) => [x.term.toLowerCase(), { box: 1, total: 1, correct: 1, lastAt: 0, dueAt: 0 }]));
    const p = planTraining(terms, store(all), now, 10);
    expect(p.picks).toHaveLength(10);
    expect(p.fresh).toBe(0);
  });
  it("never repeats a term and never goes over the size asked for", () => {
    const p = planTraining(terms, EMPTY_STORE, now, 15);
    expect(new Set(p.picks).size).toBe(p.picks.length);
    expect(p.picks.length).toBeLessThanOrEqual(15);
  });
});

// Court rounds: Film Room reads and lab decisions inside a session.
const items: CourtItem[] = [
  { game: "film", play: "f1", read: "f1" },
  { game: "film", play: "f2", read: "f2" },
  { game: "film", play: "f3", read: "f3" },
  { game: "lab", play: "pnr", read: "drop" },
  { game: "lab", play: "pnr", read: "blitz" },
];
const rec = (x: CourtItem, at: number, more: Partial<ReadRecord>): ReadRecord => ({ ...x, correct: false, timedOut: false, ms: null, mode: "study", at, ...more });

describe("court rounds in Today's Training", () => {
  it("a session is mostly terms, with some of it on a court", () => {
    expect([5, 10, 15].map(courtRoundsFor)).toEqual([1, 3, 4]);
  });
  it("a new athlete gets both kinds, and neither takes more than half", () => {
    const p = pickCourt(items, [], 3);
    expect(p.filter((x) => x.game === "film")).toHaveLength(2);
    expect(p.filter((x) => x.game === "lab")).toHaveLength(1);
  });
  it("what was missed last time comes back first", () => {
    const p = pickCourt(items, [rec(items[4], 5, { score: 0, grade: "Poor" }), rec(items[0], 6, { score: 1, correct: true })], 1);
    expect(p).toEqual([items[4]]);
  });
  it("what was answered well goes to the back of the line", () => {
    const p = pickCourt(items, [rec(items[0], 6, { score: 1, correct: true }), rec(items[3], 7, { score: 1, correct: true, grade: "Optimal" })], 5);
    expect(p.slice(-2)).toEqual([items[0], items[3]]);
  });
  it("trying another choice in the lab is exploring and does not change the order", () => {
    const p = pickCourt(items, [rec(items[4], 5, { score: 0, grade: "Poor", kind: "replay" })], 1);
    expect(p).toEqual([items[0]]);
  });
  it("fills with the other kind when one runs out", () => {
    expect(pickCourt(items.slice(0, 3), [], 3)).toHaveLength(3);
  });
  it("spreads court rounds through the session and never opens with one", () => {
    expect(mixRounds(["a", "b", "c", "d"], ["X"])).toEqual(["a", "b", "c", "X", "d"]);
    const ten = mixRounds(["a", "b", "c", "d", "e", "f", "g"], ["X", "Y", "Z"]);
    expect(ten).toHaveLength(10);
    expect([ten.indexOf("X"), ten.indexOf("Y"), ten.indexOf("Z")]).toEqual([2, 5, 8]);
  });
});
