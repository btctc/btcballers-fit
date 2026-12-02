import { describe, expect, it } from "vitest";
import { achievements } from "@/lib/achievements";
import { makeBackup, mergeProgress, readBackup, type Progress } from "@/lib/backup";
import { EMPTY_STORE } from "@/lib/mastery";
import { EMPTY_SHOTS } from "@/lib/shots";
import { addRead, growTally, lifetime, MAX_READS, mergeTally, parseTally, TALLY_TARGETS, type ReadRecord, type Tally } from "@/lib/training";

// Codex finding 8, 2026-12-02: a badge earned from right reads was lost once 1,500 later
// answers pushed those reads out of the history.

const DAY_MS = 86_400_000;
const START = Date.UTC(2026, 0, 10, 18); // an evening, so the local day is the same day in any US time zone
const read = (game: ReadRecord["game"], i: number, over: Partial<ReadRecord> = {}): ReadRecord => ({ v: 2, id: `${game}-${i}`, game, play: "x", read: "x", correct: true, score: 1, kind: "assessment", timedOut: false, ms: null, mode: "study", at: START + i * 60_000, ...over });
const progress = (reads: ReadRecord[], tally?: Tally): Progress => ({ mastery: EMPTY_STORE, reads, quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots: EMPTY_SHOTS, ...(tally ? { tally } : {}) });
const badge = (p: Progress, id: string) => achievements(p).find((a) => a.id === id)!;
// play through a list of reads the way the app saves them: count first, then cut the history
const play = (list: ReadRecord[], start: { reads: ReadRecord[]; tally: Tally | null } = { reads: [], tally: null }) => {
  let { reads, tally } = start;
  for (const r of list) {
    tally = growTally(tally, reads, r);
    reads = addRead(reads, r);
  }
  return { reads, tally: tally! };
};

describe("read badges are for life", () => {
  it("Film Study stays earned, with its date, after 1,500 later answers push the film reads out of the history", () => {
    const film = Array.from({ length: 25 }, (_, i) => read("film", i));
    const earned = play(film);
    expect(badge(progress(earned.reads, earned.tally), "film-25")).toMatchObject({ earned: true, have: 25, earnedOn: "2026-01-10" });

    const later = Array.from({ length: MAX_READS }, (_, i) => read("iq", 1000 + i, { at: START + 30 * DAY_MS + i * 1000 }));
    const now = play(later, earned);
    expect(now.reads).toHaveLength(MAX_READS);
    expect(now.reads.some((r) => r.game === "film")).toBe(false); // every film read is gone from the history
    // without the lifetime count this badge is lost: that was the bug
    expect(badge(progress(now.reads), "film-25").earned).toBe(false);
    // with it, the badge and its date are kept
    expect(badge(progress(now.reads, now.tally), "film-25")).toMatchObject({ earned: true, have: 25, earnedOn: "2026-01-10" });
  });
  it("Sees the Floor keeps counting past the history limit, and is dated the day the 100th right read happened", () => {
    // 99 right court reads, then 1,500 vocabulary answers, then the 100th
    const first = play(Array.from({ length: 99 }, (_, i) => read("5on5", i)));
    const filler = play(Array.from({ length: MAX_READS }, (_, i) => read("iq", 5000 + i, { at: START + 5 * DAY_MS + i * 1000 })), first);
    expect(badge(progress(filler.reads, filler.tally), "reads-100")).toMatchObject({ earned: false, have: 99 });
    const done = play([read("lab", 9000, { at: START + 40 * DAY_MS })], filler);
    expect(badge(progress(done.reads, done.tally), "reads-100")).toMatchObject({ earned: true, have: 100, earnedOn: "2026-02-19" });
  });
  it("only right reads count: never a wrong one, a timed-out one, a replay, or vocabulary on the court count", () => {
    const t = play([read("film", 1), read("film", 2, { correct: false, score: 0 }), read("film", 3, { kind: "replay" }), read("5on5", 4), read("iq", 5), read("lab", 6, { timedOut: true, correct: false, score: 0 })]).tally;
    expect(t).toMatchObject({ film: 1, court: 2 });
  });
  it("an athlete who was training before this existed starts from what their history shows", () => {
    const old = Array.from({ length: 30 }, (_, i) => read("film", i));
    const t = growTally(null, old);
    expect(t).toMatchObject({ film: 30, court: 30 });
    expect(t.marks["film:25"]).toBe("2026-01-10");
    // and with no saved counts at all, the badge still reads from the history as it always did
    expect(badge(progress(old), "film-25")).toMatchObject({ earned: true, earnedOn: "2026-01-10" });
    expect(lifetime(null, old, "film")).toBe(30);
  });
  it("the counts never go down", () => {
    const t: Tally = { v: 1, film: 40, court: 120, marks: { "film:25": "2026-01-10" } };
    expect(growTally(t, [])).toMatchObject({ film: 40, court: 120 });
    expect(growTally(t, [], read("film", 1))).toMatchObject({ film: 41, court: 121 });
    expect(growTally(t, [], read("iq", 2))).toMatchObject({ film: 40, court: 120 });
  });
  it("covers every badge that counts reads", () => {
    for (const m of ["film", "court"] as const) {
      const targets = achievements(progress([])).filter((a) => a.on === m).map((a) => a.target).sort((a, b) => a - b);
      expect(TALLY_TARGETS[m], m).toEqual(targets);
    }
  });
});

describe("lifetime counts in a backup", () => {
  const film = Array.from({ length: 25 }, (_, i) => read("film", i));
  const earned = play(film);
  const gone = play(Array.from({ length: MAX_READS }, (_, i) => read("iq", 1000 + i, { at: START + 30 * DAY_MS + i * 1000 })), earned);
  const mine = progress(gone.reads, gone.tally);

  it("go into the file and come back out", () => {
    const back = readBackup(JSON.stringify(makeBackup(mine, 1)));
    expect(back.ok && back.backup.tally).toEqual(gone.tally);
  });
  it("loading your own backup twice never counts a read twice", () => {
    const once = mergeProgress(mine, mine);
    expect(once.tally).toMatchObject({ film: 25, court: 25 });
    expect(mergeProgress(once, mine).tally).toMatchObject({ film: 25, court: 25 });
  });
  it("a backup from before this existed still brings its right reads, even the ones the merge then drops", () => {
    const oldFile = progress(film); // no counts in the file, 25 film reads in its history
    const merged = mergeProgress(progress(gone.reads.slice(), undefined), oldFile);
    // the merged history is cut at 1,500 and the old film reads fall off the front, but they were counted first
    expect(merged.reads.some((r) => r.game === "film")).toBe(false);
    expect(badge(merged, "film-25")).toMatchObject({ earned: true, earnedOn: "2026-01-10" });
  });
  it("keeps the earlier date when two copies disagree", () => {
    const a: Tally = { v: 1, film: 25, court: 25, marks: { "film:25": "2026-03-01" } };
    const b: Tally = { v: 1, film: 30, court: 30, marks: { "film:25": "2026-01-10" } };
    expect(mergeTally(a, b, [])).toEqual({ v: 1, film: 30, court: 30, marks: { "film:25": "2026-01-10" } });
  });
  it("throws out counts that are not counts", () => {
    expect(parseTally("nonsense")).toBeNull();
    expect(parseTally(JSON.stringify({ v: 2, film: 9 }))).toBeNull();
    expect(parseTally(JSON.stringify({ v: 1, film: -5, court: "many", marks: { "film:25": "yesterday", "rim:5": "2026-01-01", "court:100": "2026-02-02" } }))).toEqual({ v: 1, film: 0, court: 0, marks: { "court:100": "2026-02-02" } });
  });
});
