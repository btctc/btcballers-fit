import { describe, expect, it } from "vitest";
import { achievements } from "@/lib/achievements";
import { makeBackup, mergeProgress, readBackup, type Progress } from "@/lib/backup";
import { EMPTY_STORE } from "@/lib/mastery";
import { EMPTY_SHOTS } from "@/lib/shots";
import { addRead, growTally, lifetime, MAX_READS, mergeTally, parseTally, SHARED, TALLY_TARGETS, tallyTotal, type ReadRecord, type Tally } from "@/lib/training";

// Codex finding 8, 2026-12-02: a badge earned from right reads was lost once 1,500 later
// answers pushed those reads out of the history.

const DAY_MS = 86_400_000;
const START = Date.UTC(2026, 0, 10, 18); // an evening, so the local day is the same day in any US time zone
const read = (game: ReadRecord["game"], i: number, over: Partial<ReadRecord> = {}): ReadRecord => ({ v: 2, id: `${game}-${i}`, game, play: "x", read: "x", correct: true, score: 1, kind: "assessment", timedOut: false, ms: null, mode: "study", at: START + i * 60_000, ...over });
const progress = (reads: ReadRecord[], tally?: Tally): Progress => ({ mastery: EMPTY_STORE, reads, quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots: EMPTY_SHOTS, ...(tally ? { tally } : {}) });
const badge = (p: Progress, id: string) => achievements(p).find((a) => a.id === id)!;
// play through a list of reads the way the app saves them: count first, then cut the history
const play = (list: ReadRecord[], start: { reads: ReadRecord[]; tally: Tally | null } = { reads: [], tally: null }, device = "phone01") => {
  let { reads, tally } = start;
  for (const r of list) {
    tally = growTally(tally, reads, r, device);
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
    expect([tallyTotal(t, "film"), tallyTotal(t, "court")]).toEqual([1, 2]);
  });
  it("an athlete who was training before this existed starts from what their history shows", () => {
    const old = Array.from({ length: 30 }, (_, i) => read("film", i));
    const t = growTally(null, old);
    expect(t.by).toEqual({ [SHARED]: { film: 30, court: 30 } });
    expect(t.marks["film:25"]).toBe("2026-01-10");
    // and with no saved counts at all, the badge still reads from the history as it always did
    expect(badge(progress(old), "film-25")).toMatchObject({ earned: true, earnedOn: "2026-01-10" });
    expect(lifetime(null, old, "film")).toBe(30);
  });
  it("the counts never go down", () => {
    const t: Tally = { v: 2, by: { [SHARED]: { film: 40, court: 120 } }, marks: { "film:25": "2026-01-10" } };
    const both = (x: Tally) => [tallyTotal(x, "film"), tallyTotal(x, "court")];
    expect(both(growTally(t, []))).toEqual([40, 120]);
    expect(both(growTally(t, [], read("film", 1), "phone01"))).toEqual([41, 121]);
    expect(growTally(t, [], read("film", 1), "phone01").by.phone01).toEqual({ film: 1, court: 1 }); // on this device's own line
    expect(both(growTally(t, [], read("iq", 2), "phone01"))).toEqual([40, 120]);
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
    expect([tallyTotal(once.tally, "film"), tallyTotal(once.tally, "court")]).toEqual([25, 25]);
    expect(mergeProgress(once, mine).tally).toEqual(once.tally);
  });
  it("a backup from before this existed still brings its right reads, even the ones the merge then drops", () => {
    const oldFile = progress(film); // no counts in the file, 25 film reads in its history
    const merged = mergeProgress(progress(gone.reads.slice(), undefined), oldFile);
    // the merged history is cut at 1,500 and the old film reads fall off the front, but they were counted first
    expect(merged.reads.some((r) => r.game === "film")).toBe(false);
    expect(badge(merged, "film-25")).toMatchObject({ earned: true, earnedOn: "2026-01-10" });
  });
  it("keeps the earlier date when two copies disagree", () => {
    const a: Tally = { v: 2, by: { [SHARED]: { film: 25, court: 25 } }, marks: { "film:25": "2026-03-01" } };
    const b: Tally = { v: 2, by: { [SHARED]: { film: 30, court: 30 } }, marks: { "film:25": "2026-01-10" } };
    expect(mergeTally(a, b, [])).toEqual({ v: 2, by: { [SHARED]: { film: 30, court: 30 } }, marks: { "film:25": "2026-01-10" } });
  });
  it("throws out counts that are not counts", () => {
    expect(parseTally("nonsense")).toBeNull();
    expect(parseTally(JSON.stringify({ v: 3, film: 9 }))).toBeNull();
    // the first version's single count becomes the shared line
    expect(parseTally(JSON.stringify({ v: 1, film: 25, court: 40, marks: { "film:25": "2026-01-10" } }))).toEqual({ v: 2, by: { [SHARED]: { film: 25, court: 40 } }, marks: { "film:25": "2026-01-10" } });
    expect(parseTally(JSON.stringify({ v: 1, film: -5, court: "many", marks: { "film:25": "yesterday", "rim:5": "2026-01-01", "court:100": "2026-02-02" } }))).toEqual({ v: 2, by: { [SHARED]: { film: 0, court: 0 } }, marks: { "court:100": "2026-02-02" } });
    // a line with a name that is not a device name is dropped, and so is a count that is not a count
    expect(parseTally(JSON.stringify({ v: 2, by: { phone01: { film: 3, court: 4 }, "<script>": { film: 9, court: 9 }, laptop02: { film: -1, court: "x" } }, marks: {} }))).toEqual({ v: 2, by: { phone01: { film: 3, court: 4 }, laptop02: { film: 0, court: 0 } }, marks: {} });
  });
});

describe("two devices that both train (Codex review of 875816f)", () => {
  // The example from the review: 100 right reads in a shared history, then 40 more on a phone
  // and 30 more on a laptop, each with enough other answers that the shared reads are long gone.
  const shared = play(Array.from({ length: 100 }, (_, i) => read("5on5", i)), undefined, "phone01");
  const vocab = (from: number, day: number) => Array.from({ length: MAX_READS }, (_, i) => read("iq", from + i, { at: START + day * DAY_MS + i * 1000 }));
  const court = (tag: string, n: number, day: number) => Array.from({ length: n }, (_, i) => read("lab", i, { id: `${tag}-${i}`, at: START + day * DAY_MS + i * 1000 }));
  // the laptop starts from the phone's backup, so it has the shared history and counts
  const phone = play(vocab(100_000, 20), play(court("p", 40, 10), shared, "phone01"), "phone01");
  const laptop = play(vocab(200_000, 21), play(court("l", 30, 11), shared, "laptop02"), "laptop02");
  const asProgress = (x: { reads: ReadRecord[]; tally: Tally }) => progress(x.reads, x.tally);

  it("each device counts only its own new reads on its own line", () => {
    expect(tallyTotal(phone.tally, "court")).toBe(140);
    expect(tallyTotal(laptop.tally, "court")).toBe(130);
    expect(phone.tally.by.phone01.court).toBe(140);
    expect(laptop.tally.by).toMatchObject({ phone01: { court: 100 }, laptop02: { court: 30 } });
    // and the reads themselves are gone from both histories
    expect(phone.reads.some((r) => r.game !== "iq")).toBe(false);
    expect(laptop.reads.some((r) => r.game !== "iq")).toBe(false);
  });
  it("put together, the total is 170: nothing either device did is lost, in either direction", () => {
    for (const [here, file] of [[phone, laptop], [laptop, phone]] as const) {
      const merged = mergeProgress(asProgress(here), asProgress(file));
      expect(tallyTotal(merged.tally, "court")).toBe(170);
      expect(badge(merged, "reads-100")).toMatchObject({ earned: true, earnedOn: "2026-01-10" });
    }
  });
  it("putting the same two together again and again never counts anything twice", () => {
    const once = mergeProgress(asProgress(phone), asProgress(laptop));
    const again = mergeProgress(mergeProgress(once, asProgress(laptop)), asProgress(phone));
    expect(again.tally).toEqual(once.tally);
    expect(tallyTotal(again.tally, "court")).toBe(170);
  });
  it("one count for the whole athlete would have said 140", () => {
    expect(Math.max(tallyTotal(phone.tally, "court"), tallyTotal(laptop.tally, "court"))).toBe(140);
  });
});
