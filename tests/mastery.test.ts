// Mastery must reflect getting it right over time, not finishing a quiz.
import { describe, expect, it } from "vitest";
import { DAY, progressFor, toughest, trainToday, isLearned, missedLast } from "@/lib/mastery";
import type { ReadRecord } from "@/lib/training";

const read = (at: number, correct = true, concept = "Drop"): ReadRecord => ({ game: "lab", play: "pnr", read: "x", concepts: [concept], correct, timedOut: false, ms: 2000, mode: "rookie", at });
const one = (reads: ReadRecord[], now: number) => progressFor(reads, now)[0];

describe("mastery", () => {
  it("cannot be earned in one sitting", () => {
    const cram = Array.from({ length: 20 }, (_, i) => read(1000 + i));
    const p = one(cram, 2000);
    expect(p.box).toBe(1);
    expect(p.state).toBe("learning");
  });
  it("is earned by getting it right on four spaced occasions", () => {
    const p = one([read(0), read(1 * DAY), read(4 * DAY), read(11 * DAY)], 11 * DAY);
    expect(p.box).toBe(4);
    expect(p.state).toBe("mastered");
    expect(p.due).toBe(false);
  });
  it("comes back for review when enough time has passed", () => {
    const reads = [read(0), read(1 * DAY), read(4 * DAY), read(11 * DAY)];
    expect(one(reads, 24 * DAY).due).toBe(false);
    expect(one(reads, 26 * DAY).due).toBe(true);
  });
  it("a miss sends a concept back to the start and makes it due", () => {
    const p = one([read(0), read(1 * DAY), read(4 * DAY), read(5 * DAY, false)], 5 * DAY);
    expect(p.box).toBe(0);
    expect(p.due).toBe(true);
    expect(p.state).toBe("learning");
  });
  it("gives every concept on a read its credit, and ignores reads with none", () => {
    const both: ReadRecord = { ...read(5), concepts: ["Flare", "Ball screen"] };
    const none: ReadRecord = { ...read(6), concepts: undefined };
    expect(progressFor([both, none], 10).map((p) => p.concept).sort()).toEqual(["ball-screen", "flare"]);
  });
});

describe("what to train", () => {
  it("lists what is due, weakest first, and nothing when there is no history", () => {
    expect(trainToday(progressFor([], 0))).toEqual([]);
    const list = progressFor([read(0, true, "Ice"), read(1, false, "Drop"), read(0, true, "Hedge"), read(1 * DAY, true, "Hedge")], 2 * DAY);
    expect(trainToday(list).map((p) => p.concept)).toEqual(["drop", "ice"]); // Hedge is not due for 3 days
  });
  it("only calls a concept tough after three tries", () => {
    expect(toughest(progressFor([read(0, false), read(1, false)], 5))).toEqual([]);
    expect(toughest(progressFor([read(0, false), read(1, false), read(2, true)], 5)).map((p) => p.concept)).toEqual(["drop"]);
  });
});

// Coach T's platform grades a tactical decision on five levels. Mastery has to respect that.
import { GRADE_SCORE, summarize, type DecisionGrade } from "@/lib/training";
const graded = (at: number, grade: DecisionGrade, kind: "assessment" | "replay" = "assessment"): ReadRecord => ({
  ...read(at),
  v: 2,
  grade,
  score: GRADE_SCORE[grade],
  correct: GRADE_SCORE[grade] >= 0.8,
  kind,
});

describe("five grades, not right or wrong", () => {
  it("a Strong decision counts as getting it right", () => {
    expect(one([graded(0, "Strong")], 1).box).toBe(1);
  });
  it("an Acceptable decision is on the record but does not move mastery either way", () => {
    const p = one([graded(0, "Optimal"), graded(1 * DAY, "Optimal"), graded(4 * DAY, "Acceptable")], 4 * DAY);
    expect(p.box).toBe(2);
    expect(p.total).toBe(3);
    expect(p.correct).toBe(2);
  });
  it("a Risky or Poor decision sends the concept back to the start", () => {
    expect(one([graded(0, "Optimal"), graded(1 * DAY, "Risky")], 1 * DAY).box).toBe(0);
    expect(one([graded(0, "Optimal"), graded(1 * DAY, "Poor")], 1 * DAY).box).toBe(0);
  });
  it("trying another choice to see what happens is never held against the athlete", () => {
    const p = one([graded(0, "Optimal"), graded(10, "Poor", "replay"), graded(20, "Risky", "replay")], 30);
    expect(p.box).toBe(1);
    expect(p.total).toBe(1);
    expect(summarize([graded(0, "Optimal"), graded(10, "Poor", "replay")]).accuracy).toBe(1);
  });
  it("a record saved before grades existed still reads as right or wrong", () => {
    expect(one([read(0, true)], 1).box).toBe(1);
    expect(one([read(0, true), read(1 * DAY, false)], 1 * DAY).box).toBe(0);
  });
});

// Mastery is saved on its own, so it does not vanish when old history is dropped.
import { conceptKey, EMPTY_STORE, parseStore, progressFromStore, record, storeFromReads, withOldQuizProgress } from "@/lib/mastery";

describe("the saved mastery record", () => {
  it("adding answers one at a time gives the same result as replaying the whole history", () => {
    const reads = [read(0), read(1 * DAY), read(2 * DAY, false), read(3 * DAY), graded(4 * DAY, "Acceptable"), graded(5 * DAY, "Poor", "replay")];
    const stepwise = reads.reduce(record, EMPTY_STORE);
    expect(stepwise).toEqual(storeFromReads(reads));
    expect(progressFromStore(stepwise, 6 * DAY)[0]).toMatchObject({ concept: "drop", box: 1, total: 5, correct: 3 });
  });
  it("treats two spellings of a concept as one", () => {
    const s = [read(0, true, "Ball screen"), read(1 * DAY, true, "Ball Screen")].reduce(record, EMPTY_STORE);
    expect(Object.keys(s.concepts)).toEqual([conceptKey("BALL SCREEN")]);
    expect(s.concepts["ball-screen"].box).toBe(2);
  });
  it("carries over older IQ Game progress once, without handing out mastery", () => {
    const now = 50 * DAY;
    const s = withOldQuizProgress(EMPTY_STORE, { Drop: 2, Ice: 1, Hedge: -1 }, now);
    const by = Object.fromEntries(progressFromStore(s, now).map((p) => [p.concept, p]));
    expect(by.drop).toMatchObject({ box: 1, state: "learning", due: true }); // "mastered" under the old two-answer rule
    expect(by.ice.box).toBe(1);
    expect(by.hedge.box).toBe(0);
    expect(withOldQuizProgress(s, { Blitz: 2 }, now)).toBe(s); // only ever runs once
  });
  it("throws away a saved record that is broken or tampered with", () => {
    expect(parseStore("nope")).toEqual(EMPTY_STORE);
    expect(parseStore(JSON.stringify({ v: 9, concepts: {} }))).toEqual(EMPTY_STORE);
    const s = parseStore(JSON.stringify({ v: 1, concepts: { drop: { box: 2, total: 3, correct: 2, lastAt: 5, dueAt: 9 }, bad: { box: 99, total: 1, correct: 1, lastAt: 1, dueAt: 1 }, liar: { box: 1, total: 1, correct: 7, lastAt: 1, dueAt: 1 } } }));
    expect(Object.keys(s.concepts)).toEqual(["drop"]);
  });
  it("learned in the IQ Game is read from the same record: right twice and not missed last time", () => {
    const s = (box: number, total: number, correct: number) => ({ box, total, correct, lastAt: 1, dueAt: 1 });
    expect(isLearned(undefined)).toBe(false);
    expect(isLearned(s(1, 1, 1))).toBe(false); // right once
    expect(isLearned(s(1, 2, 2))).toBe(true); // right twice in one sitting: the box moved once, the count twice
    expect(isLearned(s(0, 3, 2))).toBe(false); // missed the last time
    expect(missedLast(s(0, 3, 2))).toBe(true);
    expect(missedLast(s(1, 2, 2))).toBe(false);
    expect(missedLast(undefined)).toBe(false);
  });
  it("progress saved under the old two-answer rule still counts as learned after it is carried over", () => {
    const carried = withOldQuizProgress(EMPTY_STORE, { Drop: 2, Ice: 1, Hedge: -1 }, 5);
    expect(isLearned(carried.concepts.drop)).toBe(true);
    expect(isLearned(carried.concepts.ice)).toBe(false);
    expect(missedLast(carried.concepts.hedge)).toBe(true);
  });
  it("a record saved by name before permanent IDs is moved to the ID, and nothing is lost", () => {
    const s = (total: number) => ({ box: 1, total, correct: total, lastAt: 5, dueAt: 9 });
    const moved = parseStore(JSON.stringify({ v: 1, concepts: { "ball screen": s(3), "deep drop": s(2), "low drop": s(5), wing: s(1) } }));
    expect(Object.keys(moved.concepts).sort()).toEqual(["ball-screen", "low-drop", "wing"]);
    expect(moved.concepts["low-drop"].total).toBe(5); // two spellings of one concept: the fuller record is kept
    expect(parseStore(JSON.stringify(moved))).toEqual(moved); // reading it again changes nothing
  });
  it("a new answer is saved under the permanent ID, whichever name the game used", () => {
    const base: ReadRecord = { game: "iq", play: "iq", read: "x", correct: true, timedOut: false, ms: null, mode: "study", at: 10 };
    const byAlias = record(EMPTY_STORE, { ...base, concepts: ["Deep Drop"] });
    const byName = record(EMPTY_STORE, { ...base, concepts: ["Low Drop"] });
    expect(Object.keys(byAlias.concepts)).toEqual(["low-drop"]);
    expect(byAlias).toEqual(byName);
    // a record that carries its ID keeps pointing at the concept even if the name on it is gone
    expect(Object.keys(record(EMPTY_STORE, { ...base, concepts: ["An Old Name"], conceptIds: ["low-drop"] }).concepts)).toEqual(["low-drop"]);
  });
});
