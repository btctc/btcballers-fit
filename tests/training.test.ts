// The read clock and the athlete's read history.
import { describe, expect, it } from "vitest";
import { addRead, CLOCK_MODES, MAX_READS, modeById, parseReads, secondsFor, summarize, TEXT_FLOOR, type ReadRecord } from "@/lib/training";

const read = (over: Partial<ReadRecord> = {}): ReadRecord => ({ game: "5on5", play: "p", read: "0", correct: true, timedOut: false, ms: 3000, mode: "rookie", at: 1, ...over });

describe("clock modes", () => {
  it("are Coach T's seven settings, slowest to fastest", () => {
    expect(CLOCK_MODES.map((m) => [m.name, m.seconds])).toEqual([["Study", null], ["Rookie", 12], ["Sixth Man", 10], ["Starter", 8], ["Captain", 6], ["All-Star", 4], ["Hall of Fame", 3]]);
  });
  it("Study has no clock", () => {
    expect(secondsFor("study", "text")).toBeNull();
    expect(secondsFor("study", "tap")).toBeNull();
  });
  it("sentence answers never get less time than it takes to read them", () => {
    for (const m of CLOCK_MODES) if (m.seconds !== null) expect(secondsFor(m.id, "text")).toBeGreaterThanOrEqual(TEXT_FLOOR);
    expect(secondsFor("hof", "tap")).toBe(4);
    expect(secondsFor("rookie", "tap")).toBe(30); // the labs run on a shot clock
    expect(secondsFor("sixth", "tap")).toBe(24);
  });
  it("an unknown saved mode falls back to Rookie", () => {
    expect(modeById("nonsense").id).toBe("rookie");
  });
});

describe("read history", () => {
  it("keeps accuracy and speed apart", () => {
    const s = summarize([read({ ms: 2000 }), read({ ms: 4000 }), read({ correct: false, ms: 500 }), read({ correct: false, timedOut: true, ms: null })]);
    expect(s.total).toBe(4);
    expect(s.accuracy).toBe(0.5);
    expect(s.timedOut).toBe(1);
    expect(s.avgCorrectMs).toBe(3000); // the fast wrong answer does not make the athlete look quicker
  });
  it("shows nothing rather than a made-up number when there is no history", () => {
    expect(summarize([])).toEqual({ total: 0, correct: 0, accuracy: null, timedOut: 0, avgCorrectMs: null });
  });
  it("drops the oldest reads past the limit", () => {
    let list: ReadRecord[] = [];
    for (let i = 0; i < MAX_READS + 5; i++) list = addRead(list, read({ at: i }));
    expect(list.length).toBe(MAX_READS);
    expect(list[0].at).toBe(5);
  });
  it("throws away stored data that is broken or tampered with", () => {
    expect(parseReads("not json")).toEqual([]);
    expect(parseReads('{"a":1}')).toEqual([]);
    expect(parseReads(JSON.stringify([read(), { game: "x" }, null, read({ ms: -4 }), { ...read(), mode: "<script>" }]))).toHaveLength(1);
  });
});
