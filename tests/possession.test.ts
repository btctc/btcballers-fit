// A possession must say the same thing as the 2D court, in feet and beats.
import { describe, expect, it } from "vitest";
import { at } from "@/lib/courtMath";
import { plays, shotFor, stepsFor, toStage } from "@/lib/plays";
import { allPossessions, ballAt, COURT, positionAt, toFeet, toPossession } from "@/lib/possession";
import { possessionSchema } from "@/lib/possessionSchema";

const all = allPossessions();

describe("possessions", () => {
  it("there is one for every play against every coverage", () => {
    const reads = plays.reduce((n, p) => n + (p.reads?.options.length ?? 0), 0);
    expect(all.length).toBe(reads);
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
  });

  it("the court numbers are right", () => {
    expect(toFeet(250, 413)).toEqual(COURT.rim);
    expect(toFeet(0, 462)).toEqual({ x: 0, y: 0 });
    expect(toFeet(500, 462).x).toBe(COURT.width);
  });

  for (const p of all) {
    describe(p.id, () => {
      it("passes the schema", () => {
        expect(() => possessionSchema.parse(p)).not.toThrow();
      });

      it("has five on offense, and five defenders each guarding one of them", () => {
        const offense = p.players.filter((x) => x.team === "offense").map((x) => x.id).sort();
        expect(offense).toEqual(["1", "2", "3", "4", "5"]);
        expect(p.players.filter((x) => x.team === "defense").map((x) => x.guards).sort()).toEqual(offense);
        expect(Object.keys(p.tracks).sort()).toEqual(p.players.map((x) => x.id).sort());
      });

      it("time only moves forward and ends when the play ends", () => {
        for (const track of Object.values(p.tracks)) {
          expect(track[0].t).toBe(0);
          expect(track[track.length - 1].t).toBeCloseTo(p.beats, 6);
          for (let i = 1; i < track.length; i++) expect(track[i].t).toBeGreaterThanOrEqual(track[i - 1].t);
        }
      });

      it("the ball goes hand to hand and ends with the shooter", () => {
        let holder = p.ball.start;
        let last = 0;
        for (const pass of p.ball.passes) {
          expect(pass.from).toBe(holder);
          expect(pass.to).not.toBe(pass.from);
          expect(pass.leave).toBeGreaterThanOrEqual(last);
          expect(pass.arrive).toBeGreaterThan(pass.leave);
          expect(pass.arrive).toBeLessThanOrEqual(p.beats);
          holder = pass.to;
          last = pass.arrive;
        }
        expect(p.shot.by).toBe(holder);
        expect(p.decision.answer).toBe(holder);
        expect(ballAt(p, p.beats).holder).toBe(holder);
        expect(ballAt(p, 0).holder).toBe(p.ball.start);
      });

      it("the question is asked while the play is still running", () => {
        expect(p.decision.freezeAt).toBeGreaterThan(0);
        expect(p.decision.freezeAt).toBeLessThanOrEqual(p.beats);
      });

      it("matches the 2D court at every moment", () => {
        const play = plays.find((x) => x.id === p.playId)!;
        const stage = toStage(play, p.read);
        expect(p.steps.map((s) => s.say)).toEqual(stepsFor(play, p.read).map((s) => s.say));
        expect(p.shot.by).toBe(shotFor(play, p.read));
        for (const a of stage.actors)
          for (let i = 0; i <= 40; i++) {
            const t = i / 40;
            const [x, y] = at(a.path, t);
            const want = toFeet(x, y);
            const got = positionAt(p, a.id, t * p.beats);
            expect(Math.hypot(got.x - want.x, got.y - want.y), `${a.id} at ${t}`).toBeLessThan(0.05);
          }
      });
    });
  }
});
