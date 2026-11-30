// Mastery must reflect getting it right over time, not finishing a quiz.
import { describe, expect, it } from "vitest";
import { DAY, progressFor, toughest, trainToday } from "@/lib/mastery";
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
    expect(progressFor([both, none], 10).map((p) => p.concept).sort()).toEqual(["Ball screen", "Flare"]);
  });
});

describe("what to train", () => {
  it("lists what is due, weakest first, and nothing when there is no history", () => {
    expect(trainToday(progressFor([], 0))).toEqual([]);
    const list = progressFor([read(0, true, "Ice"), read(1, false, "Drop"), read(0, true, "Hedge"), read(1 * DAY, true, "Hedge")], 2 * DAY);
    expect(trainToday(list).map((p) => p.concept)).toEqual(["Drop", "Ice"]); // Hedge is not due for 3 days
  });
  it("only calls a concept tough after three tries", () => {
    expect(toughest(progressFor([read(0, false), read(1, false)], 5))).toEqual([]);
    expect(toughest(progressFor([read(0, false), read(1, false), read(2, true)], 5)).map((p) => p.concept)).toEqual(["Drop"]);
  });
});
