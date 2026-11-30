// A progress backup has to survive a round trip, and a file from anywhere else must not get in.
import { describe, expect, it } from "vitest";
import { BACKUP_APP, cleanLabs, cleanQuiz, makeBackup, MAX_BACKUP_BYTES, mergeProgress, readBackup, type Progress } from "@/lib/backup";
import type { ReadRecord } from "@/lib/training";

const read = (id: string, at: number): ReadRecord => ({ v: 2, id, game: "iq", play: "iq", read: "Drop", concepts: ["Drop"], conceptIds: ["drop"], correct: true, score: 1, kind: "assessment", timedOut: false, ms: null, mode: "study", at });
const s = (total: number, lastAt = 5) => ({ box: 1, total, correct: total, lastAt, dueAt: 9 });
const progress = (more: Partial<Progress> = {}): Progress => ({
  mastery: { v: 1, concepts: { drop: s(2) }, migrated: true },
  reads: [read("a", 1), read("b", 2)],
  quiz: { stars: { rookie: 2 }, xp: 40, bestStreak: 3 },
  labs: { "btc-pnr-lab-v1": ["low-drop"] },
  clockMode: "rookie",
  shots: { v: 2, entries: [{ id: "e1", day: "2026-11-29", cat: "mid", n: 40, at: 7 }, { id: "e2", day: "2026-11-29", cat: "ft", n: 10, at: 8 }], goal: 300, checkins: {} },
  ...more,
});

describe("progress backup", () => {
  it("comes back the same after being saved and read", () => {
    const made = makeBackup(progress(), 1234);
    const got = readBackup(JSON.stringify(made));
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.backup).toEqual(made);
  });
  it("carries the athlete's nickname, number and permanent id, cleaned on the way in", () => {
    const got = readBackup(JSON.stringify(makeBackup(progress(), 1, { id: "abc123", name: "Fuego <b>", number: "10" })));
    expect(got.ok && got.backup.athlete).toEqual({ id: "abc123", name: "Fuego b", number: "10" });
    const bad = readBackup(JSON.stringify({ ...makeBackup(progress(), 1), athlete: { id: "../../x", name: "x" } }));
    expect(bad.ok && bad.backup.athlete).toBeUndefined();
  });
  it("carries the player card, and a card that is not clean is dropped", () => {
    const look = { skin: 2, hair: "braids", hairColor: "#111111", band: true, c1: "#00AA00", c2: "#FFFFFF" };
    const logo = "data:image/png;base64,iVBORw0KGgo=";
    const got = readBackup(JSON.stringify(makeBackup(progress(), 1, { id: "abc123", name: "Mia", number: "3", look: look as never, logo })));
    expect(got.ok && got.backup.athlete).toMatchObject({ look, logo });
    const bad = readBackup(JSON.stringify({ ...makeBackup(progress(), 1), athlete: { id: "abc123", name: "Mia", number: "3", logo: "data:image/svg+xml;base64,PHN2Zz4=" } }));
    expect(bad.ok && bad.backup.athlete?.logo).toBeUndefined();
  });
  it("asks for nothing beyond that about who the athlete is", () => {
    expect(Object.keys(makeBackup(progress(), 1)).sort()).toEqual(["app", "clockMode", "labs", "mastery", "quiz", "reads", "savedAt", "shots", "v"]);
  });
  it("turns away a file that is not a backup, with a plain reason", () => {
    for (const bad of ["not json", "[]", "null", JSON.stringify({ app: "something-else", v: 1 }), JSON.stringify({ app: BACKUP_APP, v: 99 }), "x".repeat(MAX_BACKUP_BYTES + 1)]) {
      const got = readBackup(bad);
      expect(got.ok).toBe(false);
      if (!got.ok) expect(got.why.length).toBeGreaterThan(10);
    }
  });
  it("drops anything in a file that does not look right, and keeps the rest", () => {
    const got = readBackup(
      JSON.stringify({
        app: BACKUP_APP,
        v: 1,
        savedAt: "yesterday",
        mastery: { v: 1, concepts: { drop: s(2), liar: { box: 99, total: 1, correct: 1, lastAt: 1, dueAt: 1 } } },
        reads: [read("a", 1), { game: "hack", play: 5 }, "<script>alert(1)</script>"],
        quiz: { stars: { rookie: 999, "<b>": 3 }, xp: -5, bestStreak: "lots", terms: { Drop: 2 }, extra: "<img onerror=x>" },
        labs: { "btc-pnr-lab-v1": ["low-drop", 7, "<script>"], "some-other-key": ["x"], __proto__: ["x"] },
        clockMode: "god-mode",
        somethingElse: { nested: true },
      }),
    );
    expect(got.ok).toBe(true);
    if (!got.ok) return;
    expect(Object.keys(got.backup.mastery.concepts)).toEqual(["drop"]);
    expect(got.backup.reads.map((r) => r.id)).toEqual(["a"]);
    expect(got.backup.quiz).toEqual({ stars: { rookie: 3 }, xp: 0, bestStreak: 0 });
    expect(got.backup.labs).toEqual({ "btc-pnr-lab-v1": ["low-drop"] });
    expect(got.backup.clockMode).toBeNull();
    expect(got.backup.savedAt).toBe(0);
    expect(JSON.stringify(got.backup)).not.toContain("<");
  });
  it("cleans scores and lab lists on their own too", () => {
    expect(cleanQuiz(null)).toEqual({ stars: {}, xp: 0, bestStreak: 0 });
    expect(cleanLabs("nope")).toEqual({});
  });
});

describe("loading a backup onto a device that already has progress", () => {
  it("keeps the fuller record for each concept and loses nothing", () => {
    const here = progress({ mastery: { v: 1, concepts: { drop: s(2), ice: s(4) } } });
    const file = progress({ mastery: { v: 1, concepts: { drop: s(6), ice: s(1), blitz: s(1) } } });
    const m = mergeProgress(here, file).mastery.concepts;
    expect([m.drop.total, m.ice.total, m.blitz.total]).toEqual([6, 4, 1]);
  });
  it("keeps each answer once, in order", () => {
    const m = mergeProgress(progress(), progress({ reads: [read("b", 2), read("c", 3)] }));
    expect(m.reads.map((r) => r.id)).toEqual(["a", "b", "c"]);
  });
  it("keeps the best stars, XP and streak, and every solved coverage", () => {
    const m = mergeProgress(progress(), progress({ quiz: { stars: { rookie: 3, starter: 1 }, xp: 10, bestStreak: 9 }, labs: { "btc-pnr-lab-v1": ["blitz"], "btc-lab-side-pnr-v1": ["ice-low"] } }));
    expect(m.quiz).toEqual({ stars: { rookie: 3, starter: 1 }, xp: 40, bestStreak: 9 });
    expect(m.labs).toEqual({ "btc-pnr-lab-v1": ["low-drop", "blitz"], "btc-lab-side-pnr-v1": ["ice-low"] });
  });
  it("loading the same backup twice changes nothing the second time", () => {
    const once = mergeProgress(progress(), progress());
    expect(mergeProgress(once, progress())).toEqual(once);
  });
});
