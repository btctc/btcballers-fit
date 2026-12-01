// The screen at the end of a lab pass shows real numbers only. These are the numbers.
import { describe, expect, it } from "vitest";
import { passSummary, type PassAnswer } from "@/lib/labPass";

const a = (id: string, grade: PassAnswer["grade"]): PassAnswer => ({ id, name: id.toUpperCase(), grade });

describe("a pass through a lab", () => {
  it("an empty pass is all zeros, never a made-up number", () => {
    const s = passSummary([]);
    expect(s.seen).toBe(0);
    expect(s.best).toBe(0);
    expect(s.late).toBe(0);
    expect(s.again).toEqual([]);
    expect(s.byGrade.map((g) => g.n)).toEqual([0, 0, 0, 0, 0]);
  });
  it("counts each first answer once, by grade, best first", () => {
    const s = passSummary([a("drop", "Optimal"), a("blitz", "Strong"), a("switch", "Optimal"), a("under", "Risky"), a("ice", "Poor"), a("weak", "Acceptable")]);
    expect(s.seen).toBe(6);
    expect(s.byGrade).toEqual([
      { grade: "Optimal", n: 2 },
      { grade: "Strong", n: 1 },
      { grade: "Acceptable", n: 1 },
      { grade: "Risky", n: 1 },
      { grade: "Poor", n: 1 },
    ]);
    expect(s.best).toBe(2);
    expect(s.byGrade.reduce((n, g) => n + g.n, 0) + s.late).toBe(s.seen); // every answer is counted exactly once
  });
  it("Risky, Poor and out of time are the ones to run again. Acceptable is not a miss.", () => {
    const s = passSummary([a("drop", "Acceptable"), a("blitz", "Risky"), a("switch", "late"), a("under", "Poor"), a("ice", "Strong")]);
    expect(s.again.map((x) => x.id)).toEqual(["blitz", "switch", "under"]);
    expect(s.late).toBe(1);
  });
  it("only the first answer to a coverage counts, so exploring cannot change the numbers", () => {
    const s = passSummary([a("drop", "Poor"), a("drop", "Optimal"), a("drop", "Optimal")]);
    expect(s.seen).toBe(1);
    expect(s.best).toBe(0);
    expect(s.again.map((x) => x.id)).toEqual(["drop"]);
  });
});
