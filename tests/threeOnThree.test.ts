import { describe, expect, it } from "vitest";
import { actorFor, actors, choiceStage, firstMatch, playMatch, resultFor, scenes, setupStage, type Match } from "@/lib/threeOnThree";
import { at } from "@/lib/courtMath";
import { conceptById } from "@/lib/concepts";

describe("3v3 decision practice", () => {
  it("authors two choices per role at a valid freeze and connects each consequence back to it", () => {
    expect(new Set(scenes.map((scene) => scene.id)).size).toBe(scenes.length);
    expect(scenes.map((scene) => scene.side)).toEqual(["offense", "defense", "offense", "defense", "offense", "defense"]);
    for (const scene of scenes) {
      expect(conceptById(scene.conceptId), scene.id).toBeTruthy();
      const lead = setupStage(scene);
      const freeze = Object.fromEntries(lead.actors.map((actor) => [actor.id, at(actor.path, 1)]));
      expect(new Set(Object.keys(freeze))).toEqual(new Set(actors));
      for (const [role, read] of scene.reads.entries()) {
        expect(actors).toContain(actorFor(scene.side, role as 0 | 1 | 2));
        expect(read.choices.filter((choice) => choice.won)).toHaveLength(1);
        expect(read.choices[0].label).not.toBe(read.choices[1].label);
        for (const choice of read.choices) {
          const result = choiceStage(scene, choice);
          expect(result.ball[0].actor).toBe(lead.ball.at(-1)?.actor);
          expect(result.ball.at(-1)?.until).toBe(1);
          for (const actor of result.actors) {
            expect(at(actor.path, 0)).toEqual(freeze[actor.id]);
            for (const [x, y] of actor.path) {
              expect(x).toBeGreaterThanOrEqual(0);
              expect(x).toBeLessThanOrEqual(500);
              expect(y).toBeGreaterThanOrEqual(96);
              expect(y).toBeLessThanOrEqual(462);
            }
          }
        }
      }
    }
  });

  it("records a decision once, survives stale animation callbacks, and completes all six possessions", () => {
    let match: Match = playMatch(firstMatch, { type: "role", side: "defense", role: 2 });
    match = playMatch(match, { type: "start" });
    expect(playMatch(match, { type: "pick", choice: 0, turn: 0 })).toBe(match);
    for (let turn = 0; turn < scenes.length; turn++) {
      expect(match.phase).toBe("setup");
      const stale = playMatch(match, { type: "settle", phase: "setup", turn: turn - 1, replay: 0 });
      expect(stale).toBe(match);
      match = playMatch(match, { type: "settle", phase: "setup", turn, replay: 0 });
      const scene = scenes[turn];
      const choices = scene.reads[match.roles[scene.side]].choices;
      const preferred = choices[0].won ? 0 : 1;
      const answer = { type: "pick", turn, choice: preferred } as const;
      match = playMatch(match, answer);
      expect(playMatch(match, answer)).toBe(match);
      match = playMatch(match, { type: "settle", phase: "outcome", turn, replay: 0 });
      match = playMatch(match, { type: "replay" });
      expect(playMatch(match, { type: "settle", phase: "outcome", turn, replay: 0 })).toBe(match);
      match = playMatch(match, { type: "settle", phase: "outcome", turn, replay: 1 });
      expect(resultFor(match, turn).won).toBe(true);
      expect(match.picks).toHaveLength(turn + 1);
      match = playMatch(match, { type: "next" });
    }
    expect(match.phase).toBe("summary");
    expect(playMatch(match, { type: "restart" })).toMatchObject({ phase: "ready", picks: [], roles: { defense: 2 } });
  });
});
