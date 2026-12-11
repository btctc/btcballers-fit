import { describe, expect, it } from "vitest";
import { holderAt, spotAt } from "../src/lib/decisions";
import { drawScene, levelFor, nextRating, playPossession, possessionsPerMatch, scoreOf, type Match, type PossessionResult } from "../src/lib/threeOnThreeOpponent";

const base: Match = { seed: 8, level: "Rookie", seats: { offense: 2, defense: 1 } };

describe("local 3 on 3 opponent", () => {
  it("plays alternating possessions and keeps the actual shooter and ball continuous", () => {
    for (const level of ["Rookie", "Varsity", "Elite"] as const) {
      const match = { ...base, level };
      const results: PossessionResult[] = [];
      for (let turn = 0; turn < possessionsPerMatch; turn++) {
        const { setup, actor } = drawScene(match, turn, results);
        const result = playPossession(match, turn, results, 0);
        expect(actor).toBe(turn % 2 ? "x2" : "3");
        expect(result).toEqual(playPossession(match, turn, results, 0));
        expect(result.points).toBe(result.made ? result.shotValue : 0);
        expect(holderAt(result.finish, 1)).toBe(result.shooter);
        expect(holderAt(setup, 1)).toBe(holderAt(result.play, 0));
        expect(holderAt(result.play, 1)).toBe(holderAt(result.finish, 0));
        for (const { id } of setup.actors) {
          expect(spotAt(setup, id, 1)).toEqual(spotAt(result.play, id, 0));
          expect(spotAt(result.play, id, 1)).toEqual(spotAt(result.finish, id, 0));
        }
        results.push(result);
      }
      const { you, cpu } = scoreOf(results);
      expect(you + cpu).toBe(results.reduce((sum, result) => sum + result.points, 0));
      expect(you).toBeLessThanOrEqual(6);
      expect(cpu).toBeLessThanOrEqual(6);
    }
  });

  it("calls a successful action again at Elite and draws a different play after a stop", () => {
    const match = { ...base, level: "Elite" as const };
    const first = playPossession(match, 1, [], 0);
    expect(drawScene(match, 3, [{ ...first, points: 1 }]).scene.id).toBe(first.scene);
    expect(drawScene(match, 3, [{ ...first, points: 0 }]).scene.id).not.toBe(first.scene);
    expect(drawScene(base, 3, [{ ...first, points: 1 }]).scene.id).not.toBe(first.scene);
  });

  it("can switch the ball screen at Elite and never calls the switch on Rookie", () => {
    let switched = false;
    for (let seed = 0; seed < 20; seed++) {
      for (const turn of [0, 2, 4]) {
        const match = { ...base, seed };
        expect(drawScene(match, turn, []).scene.id).not.toBe("pnr-cpu-switch");
        if (drawScene({ ...match, level: "Elite" }, turn, []).scene.id === "pnr-cpu-switch") switched = true;
      }
    }
    expect(switched).toBe(true);
  });

  it("makes the opponent tougher as a player's local rating climbs", () => {
    let rating = 900;
    expect(levelFor(rating)).toBe("Rookie");
    for (let i = 0; i < 24; i++) rating = nextRating(rating, levelFor(rating), 1);
    expect(levelFor(rating)).toBe("Elite");
    expect(nextRating(rating, "Elite", 0)).toBeLessThan(rating);
    expect(nextRating(100, "Rookie", 0)).toBe(100);
  });
});
