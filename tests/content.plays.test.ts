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
