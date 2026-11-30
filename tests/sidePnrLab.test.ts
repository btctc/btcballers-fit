// The Side Pick and Roll Lab must match the reads Coach T approved, and every choice must play out.
import { describe, expect, it } from "vitest";
import { at } from "@/lib/courtMath";
import { bestOf } from "@/lib/pnrLab";
import { sidePnrLab as lab } from "@/lib/sidePnrLab";

const DASH = /—|–/;
const onFloor = ([x, y]: number[]) => x >= 0 && x <= 500 && y >= 100 && y <= 462;

describe("Side Pick and Roll Lab", () => {
  it("has Coach T's five looks and his best plays (docs/reviews/SIDE_PNR_LAB.md)", () => {
    const best = Object.fromEntries(lab.coverages.map((c) => [c.id, bestOf(lab, c).sort()]));
    expect(best).toEqual({
      "ice-low": ["flip", "pullup"], // take the sideline and score before the big, or flip the screen
      "ice-up": ["throwback"], // the big came up, so 5 is alone in the middle
      cheat: ["rim"], // reject the screen and drive baseline
      drop: ["middle", "snake"], // use the screen to the middle, or snake it
      switch: ["middle", "throwback"], // attack the big yourself, or feed 5 with the guard on him
    });
  });

  for (const c of lab.coverages) {
    describe(c.name, () => {
      it("grades every choice and explains itself in plain copy", () => {
        for (const x of lab.choices) expect(c.outcomes[x.id], `${x.id} has no outcome`).toBeTruthy();
        for (const text of [c.when, c.where, c.why, c.show.say, ...lab.choices.flatMap((x) => [c.outcomes[x.id].result, ...c.outcomes[x.id].steps.map((s) => s.say)])]) {
          expect(text.length).toBeGreaterThan(12);
          expect(DASH.test(text), text).toBe(false);
        }
      });
      for (const x of lab.choices) {
        it(`${x.label}: plays out cleanly`, () => {
          const stage = lab.stage(c, x.id);
          expect(stage.actors.length).toBe(10);
          for (const a of stage.actors) for (let i = 0; i <= 30; i++) expect(onFloor(at(a.path, i / 30)), `${a.id} leaves the floor`).toBe(true);
          const ends = stage.actors.filter((a) => a.team === "offense").map((a) => at(a.path, 1));
          for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) expect(Math.hypot(ends[i][0] - ends[j][0], ends[i][1] - ends[j][1])).toBeGreaterThan(18);
          const holder = stage.ball[stage.ball.length - 1].actor;
          expect(holder).toBe(x.id === "throwback" ? "5" : x.id === "corner" ? "2" : "1");
        });
      }
    });
  }
});
