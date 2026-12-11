// Basketball content integrity: 5 on 5 plays.
// These tests check that the play data is well formed and physically possible on the court.
// They cannot judge whether an action is taught correctly. That is Coach T's review.
import { describe, expect, it } from "vitest";
import { plays, categories, stepsFor, shotFor, toStage, playIdFor } from "@/lib/plays";

const PLAYERS = ["1", "2", "3", "4", "5"];
// Legal floor for a player: inside the sidelines, between half court and just behind the baseline
// (a baseline inbounder stands at y=486).
const onFloor = ([x, y]: number[]) => x >= 0 && x <= 500 && y >= 100 && y <= 490;
const BANNED = /—|–/; // no em or en dashes in teaching copy

describe("5 on 5 plays", () => {
  it("has unique ids and names", () => {
    expect(new Set(plays.map((p) => p.id)).size).toBe(plays.length);
    expect(new Set(plays.map((p) => p.name)).size).toBe(plays.length);
  });

  it("every category has at least one play", () => {
    for (const c of Object.keys(categories)) expect(plays.some((p) => p.category === c), c).toBe(true);
  });

  for (const play of plays) {
    describe(play.id, () => {
      it("starts with five offensive players on the floor and a valid ballhandler", () => {
        expect(Object.keys(play.start).sort()).toEqual(PLAYERS);
        for (const spot of Object.values(play.start)) expect(onFloor(spot), `start ${spot}`).toBe(true);
        expect(PLAYERS).toContain(play.ball);
      });

      it("no two players start on top of each other", () => {
        const spots = Object.values(play.start);
        for (let i = 0; i < spots.length; i++)
          for (let j = i + 1; j < spots.length; j++)
            expect(Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1])).toBeGreaterThan(25);
      });

      it("marks how the ball comes in, and inbound plays start out of bounds", () => {
        expect(["Live ball", "BLOB", "SLOB"]).toContain(play.entry);
        if (play.category === "blob") expect(play.entry).toBe("BLOB");
        if (play.entry === "BLOB") expect(play.start[play.ball][1]).toBeGreaterThan(462);
      });

      it("has a goal, actions and a defense with at least three reads", () => {
        expect(play.goal.length).toBeGreaterThan(10);
        expect(play.actions.length).toBeGreaterThan(0);
        expect(play.reads, "every play shows the defense").toBeTruthy();
        expect(play.reads!.options.length).toBeGreaterThanOrEqual(3);
        expect(play.reads!.from).toBeGreaterThanOrEqual(0);
        expect(play.reads!.from).toBeLessThanOrEqual(play.steps.length);
      });

      it("reads are different from each other", () => {
        const sees = play.reads!.options.map((r) => r.see);
        expect(new Set(sees).size).toBe(sees.length);
      });

      play.reads?.options.forEach((read, option) => {
        it(`read ${option + 1}: steps, passes and the shot all make sense`, () => {
          const steps = stepsFor(play, option);
          expect(steps.length).toBeGreaterThanOrEqual(2);
          expect(steps.length).toBeLessThanOrEqual(7);
          let holder = play.ball;
          for (const step of steps) {
            expect(step.say.trim().length).toBeGreaterThan(5);
            expect(BANNED.test(step.say), `dash in "${step.say}"`).toBe(false);
            for (const [id, go] of Object.entries(step.go ?? {})) {
              expect([...PLAYERS, ...PLAYERS.map((p) => `x${p}`)]).toContain(id);
              expect(onFloor(go.slice(-2)), `${id} to ${go}`).toBe(true);
              if (go.length === 4) expect(onFloor(go.slice(0, 2)), `${id} via ${go}`).toBe(true);
            }
            for (const id of step.screen ?? []) expect(PLAYERS).toContain(id);
            if (step.pass) {
              expect(PLAYERS).toContain(step.pass);
              expect(step.pass, "a player cannot pass to themself").not.toBe(holder);
              holder = step.pass;
            }
          }
          expect(shotFor(play, option), "the shooter is the player holding the ball at the end").toBe(holder);
          expect(read.see.length).toBeGreaterThan(5);
          expect(read.open.length).toBeGreaterThan(5);
        });

        it(`read ${option + 1}: compiles to a clean animation`, () => {
          const stage = toStage(play, option);
          expect(stage.actors.length).toBe(10);
          for (const a of stage.actors) {
            expect(a.path[0][2]).toBe(0);
            expect(a.path[a.path.length - 1][2]).toBeCloseTo(1, 5);
            for (let i = 0; i < a.path.length; i++) {
              const [x, y, t] = a.path[i];
              expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
              if (i) expect(t, `${a.id} time goes forward`).toBeGreaterThanOrEqual(a.path[i - 1][2]);
            }
          }
          let last = 0;
          for (const b of stage.ball) {
            expect(b.until).toBeGreaterThanOrEqual(last);
            last = b.until;
          }
          expect(last).toBe(1);
        });

        it(`read ${option + 1}: nobody finishes standing on a teammate`, () => {
          const ends = toStage(play, option)
            .actors.filter((a) => a.team === "offense")
            .map((a) => a.path[a.path.length - 1]);
          for (let i = 0; i < ends.length; i++)
            for (let j = i + 1; j < ends.length; j++)
              expect(Math.hypot(ends[i][0] - ends[j][0], ends[i][1] - ends[j][1])).toBeGreaterThan(18);
        });
      });
    });
  }

  it("is not marked Coach-approved by code alone", () => {
    // `checked` may only be set after Coach T confirms a play. This list is the record of that.
    const approved: string[] = [];
    expect(plays.filter((p) => p.checked).map((p) => p.id).sort()).toEqual(approved);
  });

  it("Study hall links only point at plays that exist", () => {
    for (const term of ["Horns", "Spain", "Zoom", "Oklahoma", "Twist", "Flex", "Miami", "Veer", "Ram", "Hammer", "Elevator", "Zipper"]) {
      const id = playIdFor(term);
      if (id) expect(plays.some((p) => p.id === id), `${term} -> ${id}`).toBe(true);
    }
  });
});

// Coach T: the pass has to match what the defense is doing.
describe("pass timing", () => {
  const posAt = (path: number[][], t: number) => {
    // straight-line position is close enough to tell "has not moved yet" from "has moved"
    let i = path.findIndex((s) => s[2] >= t);
    if (i < 0) return path[path.length - 1];
    if (i === 0) return path[0];
    const [a, b] = [path[i - 1], path[i]];
    const u = b[2] === a[2] ? 1 : (t - a[2]) / (b[2] - a[2]);
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  };
  for (const play of plays) {
    play.reads?.options.forEach((_, option) => {
      it(`${play.id} read ${option + 1}: defense commits before the ball leaves, and help reacts only after`, () => {
        const steps = stepsFor(play, option);
        const stage = toStage(play, option);
        const d = 1 / steps.length;
        let pass = 0;
        steps.forEach((step, k) => {
          if (!step.pass) return;
          const leaves = stage.ball[pass++].until;
          const lands = leaves + (stage.ball[pass].flight ?? stage.pass!);
          expect(lands, "the pass lands inside its own step").toBeLessThanOrEqual((k + 1) * d + 1e-9);
          for (const a of stage.actors.filter((a) => a.team === "defense")) {
            const start = posAt(a.path, k * d);
            const atLeave = posAt(a.path, leaves);
            const end = posAt(a.path, (k + 1) * d);
            const ordered = a.id in (step.go ?? {});
            if (ordered) {
              // a defender showing a coverage is already where they are going when the ball leaves
              expect(Math.hypot(atLeave[0] - end[0], atLeave[1] - end[1]), `${a.id} still moving`).toBeLessThan(1);
            } else if (!(a.id.slice(1) in (step.go ?? {})) && !(step.handoff && step.pass === a.id.slice(1))) {
              // a defender whose player is standing still has not started reacting to a pass that is still in the passer's hands
              expect(Math.hypot(atLeave[0] - start[0], atLeave[1] - start[1]), `${a.id} moved early`).toBeLessThan(1);
            }
          }
        });
      });
    });
  }
});

// Coach T, 2026-11-29: if a player is supposed to shoot, he has to look open.
import { at as spotAt } from "@/lib/courtMath";
import { plays as allPlays, shotFor as shooterOf, toStage as stageOf } from "@/lib/plays";
describe("the open shooter looks open", () => {
  for (const p of allPlays.filter((x) => x.reads)) {
    p.reads!.options.forEach((read, r) => {
      // a post-up or a mismatch is the exception: there the defender is meant to be on his back
      if (/\b(post|sealed|smaller)\b/i.test(read.open)) return;
      it(`${p.id}, read ${r + 1}: no defender within reach of the shooter at the end`, () => {
        const s = stageOf(p, r);
        const me = spotAt(s.actors.find((a) => a.id === shooterOf(p, r))!.path, 1);
        for (const a of s.actors.filter((x) => x.team === "defense")) {
          const e = spotAt(a.path, 1);
          expect(Math.hypot(e[0] - me[0], e[1] - me[1]), `${a.id} is on the shooter`).toBeGreaterThanOrEqual(60);
        }
      });
    });
  }
});
