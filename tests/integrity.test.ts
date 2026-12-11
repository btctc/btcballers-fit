import { readFileSync } from "node:fs";
// Data integrity: whose backup is it, private notes in or out, athlete identity, and what
// happens when the device stops saving halfway through.
import { afterEach, describe, expect, it } from "vitest";
import { EMPTY_STORE } from "@/lib/mastery";
import { loadProgress, makeBackup, mergeProgress, readBackup, saveProgress, whoseBackup, withoutCheckins, type Progress } from "@/lib/backup";
import { addProfile, adoptUid, ensureUid, listProfiles, newUid, parseRegistry, UID } from "@/lib/device";
import { secondsLeft } from "@/components/ShotClock";
import { achievements } from "@/lib/achievements";
import { plays, toStage, NEWEST_PLAYS } from "@/lib/plays";
import { addCheckIn, addMakes, career, EMPTY_SHOTS } from "@/lib/shots";
import type { ReadRecord } from "@/lib/training";

const none: Progress = { mastery: EMPTY_STORE, reads: [], quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots: EMPTY_SHOTS };
const me = { uid: "aaaaaaaaaaaaaaaa", name: "Zain", number: "10", untouched: false, hasProgress: true };

// a pretend device: a plain store that can be told to stop saving after so many writes
function fakeDevice(failAfter = Infinity) {
  const data = new Map<string, string>();
  let writes = 0;
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      writes += 1;
      if (writes > failAfter) throw new Error("QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
    key: (i: number) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
  };
  (globalThis as Record<string, unknown>).window = { localStorage: storage, dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {} };
  return { data, stop: (n: number) => (failAfter = writes + n) };
}
afterEach(() => {
  delete (globalThis as Record<string, unknown>).window;
});

describe("whose backup is it", () => {
  it("the same athlete loads without being asked", () => {
    expect(whoseBackup({ id: "main", name: "Zain", number: "10", uid: me.uid }, me)).toBe("same");
    expect(whoseBackup({ id: "main", name: "Z", number: "1", uid: me.uid }, me)).toBe("same"); // renamed since, still them
  });
  it("another athlete's file is never added without a yes, even though both are the first player on their device", () => {
    expect(whoseBackup({ id: "main", name: "Mia", number: "3", uid: "bbbbbbbbbbbbbbbb" }, me)).toBe("other");
    expect(whoseBackup({ id: "main", name: "Zain", number: "10", uid: "bbbbbbbbbbbbbbbb" }, me)).toBe("other"); // same nickname, different athlete
  });
  it("a brand new, empty player takes the file as their own", () => {
    expect(whoseBackup({ id: "main", name: "Mia", number: "3", uid: "bbbbbbbbbbbbbbbb" }, { name: "Player 1", number: "", untouched: true, hasProgress: false })).toBe("new");
    expect(whoseBackup(undefined, { name: "Player 1", number: "", untouched: true, hasProgress: false })).toBe("new");
  });
  it("an older file with no identity matches on nickname and number, and anything else asks", () => {
    expect(whoseBackup({ id: "main", name: "zain", number: "10" }, { ...me, uid: undefined })).toBe("same");
    expect(whoseBackup({ id: "main", name: "Mia", number: "3" }, me)).toBe("other");
    expect(whoseBackup(undefined, me)).toBe("other"); // does not say whose it is, and there is work here
    expect(whoseBackup(undefined, { name: "Player 1", number: "", untouched: true, hasProgress: true })).toBe("other");
  });
});

describe("what a backup carries", () => {
  it("carries the athlete's identity and featured badges, and drops anything that is not one", () => {
    const text = JSON.stringify(makeBackup(none, 5, { id: "main", name: "Zain", number: "10", uid: me.uid, featured: ["makes-1k", "streak-7"] }));
    const got = readBackup(text);
    expect(got.ok && got.backup.athlete).toMatchObject({ uid: me.uid, featured: ["makes-1k", "streak-7"] });
    const bad = readBackup(JSON.stringify({ ...JSON.parse(text), athlete: { id: "main", name: "Zain", number: "10", uid: "<script>", featured: ["ok-1", "<img>", 7, "a", "b-2", "c-3", "d-4"] } }));
    expect(bad.ok && bad.backup.athlete?.uid).toBeUndefined();
    expect(bad.ok && bad.backup.athlete?.featured).toEqual(["ok-1", "b-2", "c-3"]);
  });
  it("leaves the private notes out when asked, and keeps every make", () => {
    const shots = addCheckIn(addMakes(EMPTY_SHOTS, "2026-11-30", "ft", 40, 1, "a1"), "2026-11-30", "happy", "good day", 2);
    const slim = withoutCheckins({ ...none, shots });
    expect(slim.shots.checkins).toEqual({});
    expect(career(slim.shots).total).toBe(40);
    expect(Object.keys(shots.checkins)).toHaveLength(1); // the record on the device is untouched
    expect(JSON.stringify(makeBackup(slim, 5))).not.toContain("good day");
  });
  it("two files with clashing records merge to the fuller one, in either order, and twice changes nothing", () => {
    const a: Progress = { ...none, quiz: { stars: { rookie: 3 }, xp: 50, bestStreak: 2 }, shots: addMakes(EMPTY_SHOTS, "2026-11-01", "ft", 100, 1, "x1") };
    const b: Progress = { ...none, quiz: { stars: { rookie: 1, starter: 2 }, xp: 90, bestStreak: 1 }, shots: addMakes(addMakes(EMPTY_SHOTS, "2026-11-01", "ft", 100, 1, "x1"), "2026-11-02", "mid", 30, 2, "x2") };
    const ab = mergeProgress(a, b);
    const ba = mergeProgress(b, a);
    expect(ab.quiz).toEqual({ stars: { rookie: 3, starter: 2 }, xp: 90, bestStreak: 2 });
    expect(career(ab.shots).total).toBe(130); // the shared entry counts once
    expect(career(ba.shots).total).toBe(130);
    expect(career(mergeProgress(ab, b).shots).total).toBe(130);
  });
});

describe("athlete identity", () => {
  it("makes ids that are long, plain and different every time", () => {
    const ids = new Set(Array.from({ length: 200 }, newUid));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(id).toMatch(UID);
  });
  it("gives the first player an identity without touching their records", () => {
    const dev = fakeDevice();
    dev.data.set("btc-shots-v1", JSON.stringify(addMakes(EMPTY_SHOTS, "2026-11-01", "ft", 100, 1, "x1")));
    expect(listProfiles().active.uid).toBeUndefined();
    const uid = ensureUid("main");
    expect(uid).toMatch(UID);
    expect(ensureUid("main")).toBe(uid); // made once
    expect(listProfiles().active).toMatchObject({ id: "main", uid });
    expect(career(loadProgress().shots).total).toBe(100); // still under the same record name
  });
  it("will not give two players on one device the same identity", () => {
    const dev = fakeDevice();
    dev.data.set("btc-profiles-v1", JSON.stringify({ v: 1, active: "main", profiles: [{ id: "main", name: "Zain", number: "10", createdAt: 0, uid: me.uid }, { id: "abc123xyz0", name: "Mia", number: "3", createdAt: 1 }] }));
    expect(adoptUid("abc123xyz0", me.uid)).toBe(false);
    expect(adoptUid("abc123xyz0", "cccccccccccccccc")).toBe(true);
    const twins = parseRegistry(JSON.stringify({ v: 1, active: "main", profiles: [{ id: "main", name: "A", number: "", createdAt: 0, uid: me.uid }, { id: "abc123xyz0", name: "B", number: "", createdAt: 0, uid: me.uid }] }));
    expect(twins.profiles.map((p) => p.uid)).toEqual([me.uid, undefined]);
  });
});

describe("a save that is cut off", () => {
  it("says it failed, and leaves every record readable", () => {
    const dev = fakeDevice();
    const first: Progress = { ...none, quiz: { stars: { rookie: 2 }, xp: 10, bestStreak: 1 }, shots: addMakes(EMPTY_SHOTS, "2026-11-01", "ft", 100, 1, "x1") };
    expect(saveProgress(first)).toBe(true);
    const more: Progress = mergeProgress(first, { ...none, quiz: { stars: { starter: 3 }, xp: 99, bestStreak: 4 }, shots: addMakes(EMPTY_SHOTS, "2026-11-02", "mid", 50, 2, "x2") });
    for (let cut = 0; cut < 4; cut += 1) {
      dev.stop(cut); // the device stops saving after `cut` more writes
      expect(saveProgress(more), `cut after ${cut}`).toBe(false);
      const now = loadProgress(); // nothing is half-written: every record still parses
      expect(career(now.shots).total, `cut after ${cut}`).toBeGreaterThanOrEqual(100);
      expect(now.quiz.stars.rookie, `cut after ${cut}`).toBe(2);
    }
    dev.stop(Infinity);
    expect(saveProgress(more)).toBe(true); // loading the file again finishes the job
    expect(career(loadProgress().shots).total).toBe(150);
    expect(loadProgress().quiz.stars).toEqual({ rookie: 2, starter: 3 });
  });
});

describe("plays Coach T has not checked", () => {
  it("are all real plays", () => {
    for (const id of NEWEST_PLAYS) expect(plays.some((p) => p.id === id), id).toBe(true);
    expect(NEWEST_PLAYS.size).toBe(16);
    // Coach T, 2026-12-10: no play is practice only. The Chalkboard saves these reads like any other.
    const board = readFileSync("src/components/PlayBoard.tsx", "utf8");
    expect(board).not.toMatch(/Practice only|practice-only|kind: "replay"/);
  });
  it("never earn a badge, however many are answered right", () => {
    const read = (i: number, kind?: "replay"): ReadRecord => ({ v: 2, id: `r${i}${kind ?? ""}`, game: "5on5", play: "hawk", read: "0", correct: true, score: 1, kind: kind ?? "assessment", timedOut: false, ms: null, mode: "study", at: i });
    const have = (reads: ReadRecord[]) => achievements({ ...none, reads }).find((a) => a.id === "reads-100")!.have;
    expect(have(Array.from({ length: 120 }, (_, i) => read(i, "replay")))).toBe(0);
    expect(have(Array.from({ length: 120 }, (_, i) => read(i)))).toBe(100);
  });
});

describe("how players move", () => {
  // Coach T, 2026-11-30: in a DHO the player with the ball dribbles toward the teammate.
  // A handoff where the passer stands still is a handoff, not a DHO.
  it("every step that calls itself a dribble handoff comes after the passer dribbled", () => {
    let found = 0;
    for (const play of plays) {
      const lists = [play.steps, ...(play.reads?.options.map((o) => o.steps ?? []) ?? [])];
      for (const steps of lists) {
        steps.forEach((s, i) => {
          if (!/dribble handoff|DHO/.test(s.say) || !s.pass) return;
          found += 1;
          const holder = [...steps.slice(0, i)].reverse().find((b) => b.pass)?.pass ?? play.ball;
          const dribbled = [s, steps[i - 1]].some((b) => b?.go && holder in b.go);
          expect(dribbled, `${play.id}: ${s.say}`).toBe(true);
        });
      }
    }
    expect(found).toBeGreaterThanOrEqual(2);
  });
  it("a player the step says dribbles really moves, at least four feet", () => {
    for (const play of plays) {
      const lists = play.reads ? play.reads.options.map((_, i) => i) : [0];
      for (const option of lists) {
        const at: Record<string, [number, number]> = Object.fromEntries(Object.entries(play.start).map(([k, v]) => [k, [v[0], v[1]]]));
        const steps = play.reads?.options[option].steps ? [...play.steps.slice(0, play.reads.from), ...play.reads.options[option].steps!] : play.steps;
        for (const s of steps) {
          const before = { ...at };
          for (const [id, go] of Object.entries(s.go ?? {})) if (id in at) at[id] = [go[go.length - 2], go[go.length - 1]];
          for (const m of s.say.matchAll(/\b(\d) dribbles\b/g)) {
            const id = m[1];
            const go = s.go?.[id];
            const far = go ? Math.hypot(at[id][0] - before[id][0], at[id][1] - before[id][1]) + (go.length === 4 ? 40 : 0) : 0;
            expect(far, `${play.id}: ${s.say}`).toBeGreaterThanOrEqual(40);
          }
        }
      }
    }
  });
  it("a long run is an arc, not a dead straight line", () => {
    for (const id of NEWEST_PLAYS) {
      const play = plays.find((p) => p.id === id)!;
      const bent = toStage(play, 0).actors.filter((a) => !a.id.startsWith("x")).some((a) => {
        for (let i = 2; i < a.path.length; i += 1) {
          const [p, q, r] = [a.path[i - 2], a.path[i - 1], a.path[i]];
          const cross = (q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]);
          if (Math.abs(cross) > 40) return true;
        }
        return false;
      });
      expect(bent, id).toBe(true);
    }
  });
});

describe("identity from the start", () => {
  it("a new player has a permanent identity the moment they are added, and no two match", () => {
    fakeDevice();
    const a = addProfile("Mia", "3", 1)!;
    const b = addProfile("Zain", "10", 2)!;
    const all = listProfiles().all;
    expect(all).toHaveLength(3);
    for (const p of all) expect(p.uid, p.name).toMatch(UID); // the first player too
    expect(new Set(all.map((p) => p.uid)).size).toBe(3);
    expect(all.find((p) => p.id === a.id)!.uid).toBe(a.uid);
    expect(b.uid).not.toBe(a.uid);
  });
});

describe("one clock", () => {
  it("the number shown and the deadline come from the same start", () => {
    const start = 5000;
    expect(secondsLeft(30, start, start)).toBe(30);
    expect(secondsLeft(30, start, start + 999)).toBe(30);
    expect(secondsLeft(30, start, start + 1000)).toBe(29);
    expect(secondsLeft(30, start, start + 29_999)).toBe(1);
    expect(secondsLeft(30, start, start + 30_000)).toBe(0); // zero exactly when the game's own timer fires
    expect(secondsLeft(30, start, start + 99_000)).toBe(0);
    expect(secondsLeft(30, start, start - 500)).toBe(30); // never shows more than the full clock
  });
});

// 2026-12-10: only a replay is left out of the count. A first answer counts, whatever play it is on.
import { counts } from "@/lib/training";
describe("what counts toward mastery, the title and badges", () => {
  const read = (kind?: "assessment" | "replay") => ({ v: 2, id: "r", game: "5on5", play: "spread-pnr", read: "0", correct: true, score: 1, at: 1, ms: 1, ...(kind ? { kind } : {}) }) as unknown as ReadRecord;
  it("a first answer counts and a replay does not, on a newest play like any other", () => {
    expect(counts(read("assessment"))).toBe(true);
    expect(counts(read())).toBe(true); // an older record with no kind was always a first answer
    expect(counts(read("replay"))).toBe(false); // a replay saved while the note was up still does not count
  });
});
