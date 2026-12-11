import { describe, expect, it } from "vitest";
import { holderAt, spotAt } from "../src/lib/decisions";
import { drawScene, levelFor, nextRating, nextRead, playPossession, possessionsPerMatch, scoreOf, type Match, type PossessionResult } from "../src/lib/threeOnThreeOpponent";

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
        if (result.rebound) {
          expect(holderAt(result.rebound.stage, 0)).toBe(result.shooter);
          expect(holderAt(result.rebound.stage, 1)).toBe(result.rebound.by);
          expect(result.rebound.by).toMatch(/^x[123]$/);
        } else {
          expect(result.made).toBe(true);
        }
        expect(holderAt(setup, 1)).toBe(holderAt(result.play, 0));
        expect(holderAt(result.play, 1)).toBe(holderAt(result.finish, 0));
        for (const { id } of setup.actors) {
          expect(spotAt(setup, id, 1)).toEqual(spotAt(result.play, id, 0));
          expect(spotAt(result.play, id, 1)).toEqual(spotAt(result.finish, id, 0));
          if (result.rebound) {
            expect(spotAt(result.finish, id, 1)).toEqual(spotAt(result.rebound.stage, id, 0));
          }
        }
        results.push(result);
      }
      const { you, cpu } = scoreOf(results);
      expect(you + cpu).toBe(results.reduce((sum, result) => sum + result.points, 0));
      expect(you).toBeLessThanOrEqual(6);
      expect(cpu).toBeLessThanOrEqual(6);
    }
  });

  it("keeps a good drop pull-up a correct read even if it misses, and contests the direct drive", () => {
    const match: Match = { ...base, seed: 0, seats: { offense: 0, defense: 0 } };
    expect(drawScene(match, 0, []).scene.id).toBe("pnr-drop");

    const pullUp = playPossession(match, 0, [], 1);
    expect(pullUp.read.won).toBe(true);
    expect(pullUp.made).toBe(false);
    expect(pullUp.action).toMatch(/pull-up/);

    const drive = playPossession(match, 0, [], 0);
    expect(drive.read.won).toBe(false);
    expect(drive.shooter).toBe("1");
    expect(drive.action).toMatch(/X2 contests/);
    expect(drive.chance).toBeLessThan(pullUp.chance);

    const make = playPossession({ ...match, seed: 20 }, 0, [], 1);
    expect(make.read.won).toBe(true);
    expect(make.made).toBe(true);
    expect(make.rebound).toBeNull();
  });

  it("gives up a defensive rebound and no points when X1 recovers on the handoff", () => {
    const match: Match = { ...base, seed: 16, seats: { offense: 0, defense: 0 } };
    const turn = 4;
    const { scene, choices } = drawScene(match, turn, []);
    expect(scene.id).toBe("dho-chase");
    const wideRoute = choices.findIndex(({ label }) => label === "Loop wide around the ball");
    const result = playPossession(match, turn, [], wideRoute);

    expect(result.read.result).toBe("Defender recovers");
    expect(result).toMatchObject({ read: { won: false }, made: false, points: 0 });
    expect(result.rebound?.by).toMatch(/^x[123]$/);
    expect(result.betterRead).toBe("Take it outside and turn downhill");
    expect(scoreOf([result])).toEqual({ you: 0, cpu: 0 });
  });

  it("rewards correct defensive reads across all roles with a stop, switched box-outs and a defensive rebound", () => {
    const distanceFromRim = ([x, y]: [number, number]) => Math.hypot(x - 250, y - 413);
    for (const role of [0, 1, 2] as const) {
      const match: Match = { ...base, level: "Elite", seats: { offense: 0, defense: role } };
      for (const turn of [1, 3, 5]) {
        const { scene, choices } = drawScene(match, turn, []);
        expect(choices).toHaveLength(3);
        expect(choices.filter(({ won }) => won)).toHaveLength(1);
        const result = playPossession(match, turn, [], choices.findIndex(({ won }) => won));
        expect(result.made).toBe(false);
        expect(result.points).toBe(0);
        expect(result.rebound).not.toBeNull();
        const { stage, by } = result.rebound!;
        expect(holderAt(stage, 1)).toBe(by);
        const assignments = scene.coverage === "Switch" ? ["2", "1", "3"] : ["1", "2", "3"];
        for (const [i, marked] of assignments.entries()) {
          const defender = `x${i + 1}`;
          const seal = spotAt(stage, defender, defender === by ? .5 : 1)!;
          expect(distanceFromRim(seal)).toBeLessThan(distanceFromRim(spotAt(stage, marked, 1)!));
        }
      }
    }
  });

  it("has an unambiguous right read and two different misses for every handoff defender", () => {
    for (const role of [0, 1, 2] as const) {
      const match: Match = { ...base, seed: 8, seats: { offense: 0, defense: role } };
      const { scene, choices } = drawScene(match, 1, []);
      expect(scene.id).toBe("dho-under");
      const plays = choices.map((_, i) => playPossession(match, 1, [], i));
      expect(plays.filter(({ read }) => read.won)).toHaveLength(1);
      expect(new Set(plays.map(({ read }) => read.result)).size).toBe(3);
      expect(plays.find(({ read }) => read.won)?.rebound?.by).toMatch(/^x[123]$/);
    }
  });

  it("finishes a handoff before the agent reads the weak-side backcut", () => {
    const match: Match = { ...base, seats: { offense: 0, defense: 2 } };
    expect(drawScene(match, 1, []).scene.id).toBe("dho-under");
    const play = playPossession(match, 1, [], 2);
    expect(play.play.ball.map(({ actor }) => actor)).toEqual(["2", "1"]);
    expect(play.finish.ball.map(({ actor }) => actor)).toEqual(["1", "3"]);
    expect(play.shooter).toBe("3");
  });

  it("keeps the baseline action live for a follow-up in all three offensive roles", () => {
    for (const role of [0, 1, 2] as const) {
      const match: Match = { ...base, seed: 8, seats: { offense: role, defense: 0 } };
      const draw = drawScene(match, 0, []);
      expect(draw.scene.id).toBe("baseline-drive");
      const first = draw.choices.findIndex(({ won }) => won);
      const second = nextRead(match, 0, [], first)!;
      expect(second.choices).toHaveLength(3);
      expect(second.choices.filter(({ won }) => won)).toHaveLength(1);
      const finish = playPossession(match, 0, [], first, second.choices.findIndex(({ won }) => won));
      expect(finish.read.won).toBe(true);
      expect(finish.opening).toEqual(second.stage);
      expect(holderAt(second.stage, 1)).toBe(holderAt(finish.play, 0));

      for (const [i, choice] of second.choices.entries()) {
        if (choice.won) continue;
        const missed = playPossession(match, 0, [], first, i);
        expect(missed).toMatchObject({ read: { won: false }, chance: 0, made: false, points: 0 });
        expect(missed.rebound).not.toBeNull();
      }
    }
  });

  it("varies the actions across the floor and reaches the new pindown on defense", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 16; seed++) {
      for (let turn = 0; turn < possessionsPerMatch; turn++) {
        seen.add(drawScene({ ...base, seed }, turn, []).scene.id);
      }
    }
    expect(seen).toEqual(new Set(["pnr-drop", "pnr-switch", "dho-chase", "dho-under", "give-go-overplay", "give-go-help", "baseline-drive", "wing-pindown"]));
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
