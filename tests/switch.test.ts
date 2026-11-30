// Coach T, 2026-11-30: after a switch, each defender stays with the player he switched onto.
import { describe, expect, it } from "vitest";
import { pnrLab, type Lab } from "@/lib/pnrLab";
import { sidePnrLab } from "@/lib/sidePnrLab";

const end = (lab: Lab, choice?: string) => {
  const c = lab.coverages.find((x) => x.id === "switch")!;
  return Object.fromEntries(lab.stage(c, choice).actors.map((a) => [a.id, a.path[a.path.length - 1].slice(0, 2) as [number, number]]));
};
const gap = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe.each([
  ["high pick and roll", pnrLab],
  ["side pick and roll", sidePnrLab],
])("a switch in the %s lab", (_name, lab) => {
  it("at the freeze the big is on the ball and the guard is on 5", () => {
    const p = end(lab);
    expect(gap(p.x5, p["1"])).toBeLessThan(60);
    expect(gap(p.x1, p["5"])).toBeLessThan(40);
  });
  it("whatever the athlete chooses, the guard ends up nearer 5 than the ball, unless they switch back", () => {
    const c = lab.coverages.find((x) => x.id === "switch")!;
    for (const [id, o] of Object.entries(c.outcomes)) {
      if (o.steps.some((s) => s.swap)) continue; // a second switch puts them back on their own players
      const p = end(lab, id);
      expect(gap(p.x1, p["5"]), `${id}: x1 left 5`).toBeLessThan(gap(p.x1, p["1"]));
      expect(gap(p.x1, p["5"]), `${id}: x1 is not with 5`).toBeLessThan(70);
      expect(gap(p.x5, p["1"]), `${id}: x5 left the ball handler`).toBeLessThan(60);
    }
  });
});

describe("the side lab's second screen against a switch", () => {
  it("is switched again, so each defender is back on his own player", () => {
    const p = end(sidePnrLab, "flip");
    expect(gap(p.x1, p["1"])).toBeLessThan(40);
    expect(gap(p.x5, p["5"])).toBeLessThan(40);
  });
});
