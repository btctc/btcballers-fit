// The Pick and Roll Lab must be fair: one best answer per coverage, every choice plays out,
// and the animation obeys the same rules as the Chalkboard.
import { describe, expect, it } from "vitest";
import { at } from "@/lib/courtMath";
import { bestChoice, choices, coverages, FREEZE_AFTER, grades, labStage, labSteps } from "@/lib/pnrLab";
import { plays } from "@/lib/plays";

const DASH = /—|–/;
const onFloor = ([x, y]: number[]) => x >= 0 && x <= 500 && y >= 100 && y <= 462;

describe("Pick and Roll Lab", () => {
  it("has the four coverages taught on the Chalkboard, with the same best answer", () => {
    const chalk = plays.find((p) => p.id === "cov-high-pnr")!;
    expect(coverages.map((c) => c.name)).toEqual(["Drop", "Blitz", "Switch", "Under"]);
    // Chalkboard shooter for each coverage: 1 shoots vs Drop and Under, 5 scores vs Blitz and Switch
    const shooter = (i: number) => chalk.reads!.options[i].shot ?? chalk.shot;
    coverages.forEach((c, i) => {
      const best = bestChoice(c);
      expect(shooter(i) === "5" ? best === "roller" : best === "shoot", c.name).toBe(true);
    });
  });

  for (const c of coverages) {
    describe(c.name, () => {
      it("has exactly one Optimal choice and a grade for every choice", () => {
        const g = choices.map((x) => c.outcomes[x.id].grade);
        expect(g.filter((x) => x === "Optimal").length).toBe(1);
        for (const x of g) expect(grades).toContain(x);
      });

      it("explains when, where and why in plain copy", () => {
        for (const s of [c.when, c.where, c.why, c.show.say]) {
          expect(s.length).toBeGreaterThan(20);
          expect(DASH.test(s)).toBe(false);
        }
        for (const x of choices) {
          const o = c.outcomes[x.id];
          expect(o.result.length).toBeGreaterThan(15);
          expect(DASH.test(o.result + o.steps.map((s) => s.say).join(" "))).toBe(false);
        }
      });

      it("looks the same up to the freeze no matter what is chosen", () => {
        const before = labStage(c);
        for (const x of choices) {
          const after = labStage(c, x.id);
          const n = labSteps(c, x.id).length;
          for (const a of before.actors) {
            const b = after.actors.find((y) => y.id === a.id)!;
            const p = at(a.path, 1);
            const q = at(b.path, FREEZE_AFTER / n);
            expect(Math.hypot(p[0] - q[0], p[1] - q[1]), `${a.id} jumps when ${x.id} is chosen`).toBeLessThan(0.5);
          }
        }
      });

      for (const x of choices) {
        it(`${x.label}: plays out cleanly`, () => {
          const stage = labStage(c, x.id);
          expect(stage.actors.length).toBe(10);
          for (const a of stage.actors) {
            for (let i = 0; i <= 30; i++) expect(onFloor(at(a.path, i / 30)), `${a.id} leaves the floor`).toBe(true);
          }
          const ends = stage.actors.filter((a) => a.team === "offense").map((a) => at(a.path, 1));
          for (let i = 0; i < ends.length; i++)
            for (let j = i + 1; j < ends.length; j++)
              expect(Math.hypot(ends[i][0] - ends[j][0], ends[i][1] - ends[j][1])).toBeGreaterThan(18);
          // the ball ends with the player the choice says it should
          const holder = stage.ball[stage.ball.length - 1].actor;
          expect(holder).toBe(x.id === "roller" ? "5" : x.id === "corner" ? "2" : "1");
        });
      }
    });
  }
});
