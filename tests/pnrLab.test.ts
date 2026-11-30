// The Pick and Roll Lab must be fair: one best answer per coverage, every choice plays out,
// and the animation obeys the same rules as the Chalkboard.
import { describe, expect, it } from "vitest";
import { at } from "@/lib/courtMath";
import { bestChoices, choices, coverages, FREEZE_AFTER, grades, labStage, labSteps } from "@/lib/pnrLab";
import { plays } from "@/lib/plays";

const DASH = /—|–/;
const onFloor = ([x, y]: number[]) => x >= 0 && x <= 500 && y >= 100 && y <= 462;

describe("Pick and Roll Lab", () => {
  it("has the coverages Coach T teaches, with his best answers", () => {
    expect(coverages.map((c) => c.name)).toEqual(["Low Drop", "Drop, big steps up", "Drop, big in between", "Blitz", "Switch", "Under"]);
    const best = Object.fromEntries(coverages.map((c) => [c.id, bestChoices(c)]));
    // Coach T, 2026-11-29: how low the big is decides the play
    expect(best["low-drop"].sort()).toEqual(["floater", "shoot"]);
    expect(best["drop-up"]).toEqual(["lob"]);
    expect(best["drop-between"]).toEqual(["pocket"]);
  });

  it("agrees with the Chalkboard on Drop, Blitz, Switch and Under", () => {
    const chalk = plays.find((p) => p.id === "cov-high-pnr")!;
    const shooter = (i: number) => chalk.reads!.options[i].shot ?? chalk.shot;
    const by = Object.fromEntries(coverages.map((c) => [c.id, bestChoices(c)]));
    // Chalkboard order: Drop, Blitz, Switch, Under. 1 shoots against Drop and Under, 5 scores against Blitz and Switch.
    expect(shooter(0)).toBe("1");
    expect(by["low-drop"]).toContain("shoot");
    expect(shooter(1)).toBe("5");
    // Coach T, 2026-11-29: out of a trap, find the opening. 5 on the short roll or a teammate flashing to the middle.
    expect(by["blitz"].sort()).toEqual(["flash", "pocket"]);
    expect(shooter(2)).toBe("5");
    // Coach T, 2026-11-29: on a switch the guard attacking the big is just as right as feeding 5
    expect(by["switch"].sort()).toEqual(["drive", "lob", "pocket"]);
    expect(shooter(3)).toBe("1");
    expect(by["under"]).toEqual(["shoot"]);
  });

  for (const c of coverages) {
    describe(c.name, () => {
      it("has a best answer and a grade for every choice", () => {
        const g = choices.map((x) => c.outcomes[x.id].grade);
        expect(g.filter((x) => x === "Optimal").length).toBeGreaterThanOrEqual(1);
        expect(g.filter((x) => x === "Optimal").length).toBeLessThanOrEqual(3);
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
          expect(holder).toBe(x.id === "pocket" || x.id === "lob" ? "5" : x.id === "corner" ? "2" : x.id === "flash" ? "4" : "1");
        });
      }
    });
  }
});

// The 3D court draws the possession, the 2D court draws the stage. They must be the same play.
import { labPossession, labStage as stage2D } from "@/lib/pnrLab";
import { possessionSchema } from "@/lib/possessionSchema";
import { positionAt, toFeet } from "@/lib/possession";
import { at as spot } from "@/lib/courtMath";

describe("pick and roll lab in 3D", () => {
  for (const c of coverages)
    for (const choice of [undefined, ...choices.map((x) => x.id)]) {
      it(`${c.id} / ${choice ?? "lead"} is a valid possession that matches the 2D court`, () => {
        const p = labPossession(c, choice);
        expect(possessionSchema.safeParse(p).success).toBe(true);
        const s = stage2D(c, choice);
        for (const a of s.actors)
          for (const t of [0, 0.37, 0.8, 1]) {
            const [x, y] = spot(a.path, t);
            const flat = toFeet(x, y);
            const deep = positionAt(p, a.id, t * p.beats);
            expect(Math.hypot(flat.x - deep.x, flat.y - deep.y)).toBeLessThan(0.35);
          }
      });
    }
});
