// Coach T, 2026-11-30: when the read is a jumper or a floater off the pick and roll, the
// defender who got screened stays behind the shooter. He does not come back in front first.
import { describe, expect, it } from "vitest";
import { pnrLab, type Lab } from "@/lib/pnrLab";
import { sidePnrLab } from "@/lib/sidePnrLab";

const RIM: [number, number] = [250, 413];
const gap = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cases: [string, Lab, string[], string[]][] = [
  ["high pick and roll", pnrLab, ["low-drop", "drop-up", "drop-between"], ["shoot", "floater", "drive"]],
  ["side pick and roll", sidePnrLab, ["drop"], ["middle", "snake", "pullup", "rim"]],
];

describe.each(cases)("Drop in the %s lab", (_name, lab, coverageIds, choices) => {
  it("the screened defender is behind the ball handler when the play freezes", () => {
    for (const id of coverageIds) {
      const c = lab.coverages.find((x) => x.id === id)!;
      const end = Object.fromEntries(lab.stage(c).actors.map((a) => [a.id, a.path[a.path.length - 1]]));
      expect(gap(end.x1, RIM), id).toBeGreaterThan(gap(end["1"], RIM));
    }
  });
  it("and he is still behind at the end, whatever the ball handler does with it", () => {
    for (const id of coverageIds) for (const choice of choices) {
      const c = lab.coverages.find((x) => x.id === id)!;
      const stage = lab.stage(c, choice);
      const x1 = stage.actors.find((a) => a.id === "x1")!.path;
      const one = stage.actors.find((a) => a.id === "1")!.path;
      const last = (p: typeof x1) => p[p.length - 1];
      expect(gap(last(x1), RIM), `${id} ${choice}: x1 got back in front`).toBeGreaterThan(gap(last(one), RIM));
      expect(gap(last(x1), last(one)), `${id} ${choice}: x1 is not on his back`).toBeLessThan(60);
    }
  });
});
