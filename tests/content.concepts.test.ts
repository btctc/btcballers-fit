// The concept registry must agree with the files it links to.
import { describe, expect, it } from "vitest";
import { concepts, conceptFor, conceptById } from "@/lib/concepts";
import { allTerms } from "@/lib/quiz";
import { glossarySections } from "@/lib/playbookGlossary";
import { diagrams } from "@/lib/diagrams";
import { plays } from "@/lib/plays";

const study = glossarySections.flatMap((s) => s.entries.map((e) => e.term));
const game = allTerms.map((t) => t.term);
const norm = (s: string) => s.trim().toLowerCase();

describe("Concept registry", () => {
  it("IDs are unique", () => {
    const ids = concepts.map((c) => c.id);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
  });

  it("no name or alias points at two different concepts", () => {
    const owner = new Map<string, string>();
    const clashes: string[] = [];
    for (const c of concepts)
      for (const n of [c.name, ...c.aliases]) {
        const k = norm(n);
        if (owner.has(k) && owner.get(k) !== c.id) clashes.push(`${n}: ${owner.get(k)} and ${c.id}`);
        owner.set(k, c.id);
      }
    expect(clashes).toEqual([]);
  });

  it("every link points at something real", () => {
    for (const c of concepts) {
      if (c.studyTerm) expect(study, c.id).toContain(c.studyTerm);
      if (c.gameTerm) expect(game, c.id).toContain(c.gameTerm);
      if (c.diagram) expect(Object.keys(diagrams), c.id).toContain(c.diagram);
      if (c.play) expect(plays.map((p) => p.id), c.id).toContain(c.play);
      for (const r of c.related ?? []) expect(conceptById(r), `${c.id} -> ${r}`).not.toBeNull();
    }
  });

  it("every Study hall term and every IQ Game term belongs to exactly one concept", () => {
    for (const t of study) expect(concepts.filter((c) => c.studyTerm === t).length, t).toBe(1);
    for (const t of game) expect(concepts.filter((c) => c.gameTerm === t).length, t).toBe(1);
  });

  it("the names that used to be disconnected now resolve to one concept", () => {
    const pairs: [string, string][] = [
      ["45 Cut", "Forty-Five Cut (45 Cut)"],
      ["Drag Screen", "Drag"],
      ["Brush Screen", "Brush"],
      ["Empty Corner", "Empty"],
      ["UCLA Cut", "UCLA"],
      ["Iverson Cut", "Iverson (Iverson Cut)"],
      ["BLOB", "Baseline Out of Bounds (BLOB)"],
    ];
    for (const [a, b] of pairs) {
      expect(conceptFor(a), a).not.toBeNull();
      expect(conceptFor(a)!.id, `${a} / ${b}`).toBe(conceptFor(b)!.id);
    }
  });

  it("Down, Down Screen and Pindown stay three separate concepts (Coach T)", () => {
    const ids = ["Down", "Down Screen", "Pindown"].map((n) => conceptFor(n)!.id);
    expect(new Set(ids).size).toBe(3);
  });

  it("every IQ Game term can be studied in Study hall", () => {
    expect(concepts.filter((c) => c.gameTerm && !c.studyTerm).map((c) => c.name)).toEqual([]);
  });

  it("nothing is marked source-supported or Coach-approved without a record", () => {
    // Coach-approved: add an ID here only when Coach T approved that exact concept.
    // Coach T does not want a Coach-approved tag. Nothing carries it.
    expect(concepts.filter((c) => c.status === "coach-approved").map((c) => c.id)).toEqual([]);
    for (const c of concepts) if (c.status === "source-supported") expect(c.sources.length, c.id).toBeGreaterThanOrEqual(2);
  });

  it("concepts waiting on Coach T are the ones in an open review batch", () => {
    // docs/reviews/BATCH_02.md
    const open = ["chin", "elevator", "flex", "hammer", "knife", "loop", "miami", "ram", "rip", "specials", "twist", "up", "veer", "wedge", "x-cut", "zipper"];
    expect(concepts.filter((c) => c.status === "coach-review-required").map((c) => c.id).sort()).toEqual(open.sort());
  });
});
