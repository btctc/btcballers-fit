// Today's Training has to be built from what the athlete actually needs.
import { describe, expect, it } from "vitest";
import { DAY, EMPTY_STORE, type MasteryStore } from "@/lib/mastery";
import { planTraining } from "@/lib/todaysTraining";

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
