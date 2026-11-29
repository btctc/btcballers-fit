// Basketball content integrity: IQ Game terms, Study hall glossary, diagrams and Film Room reads.
import { describe, expect, it } from "vitest";
import { levels, allTerms, TERMS_PER_RUN } from "@/lib/quiz";
import { glossarySections } from "@/lib/playbookGlossary";
import { diagrams, diagramFor, studyDiagramFor, type Diagram } from "@/lib/diagrams";
import { reads } from "@/lib/reads";
import { plays, playIdFor } from "@/lib/plays";

const bare = (s: string) => s.replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase();
const glossary = glossarySections.flatMap((s) => s.entries.map((e) => ({ ...e, letter: s.letter })));
// Coach T ruled these are not basketball terms. They must not come back.
const REMOVED = ["hustle", "pass", "shoot", "portugal", "utah", "fist", "jet", "rocket", "war cutters", "bubble", "shadow", "shadow defense", "step-out", "freeze", "run", "double", "cross", "post double teams"];
const DASH = /—|–/;

describe("IQ Game terms", () => {
  it("no term appears twice", () => {
    const names = allTerms.map((t) => bare(t.term));
    const dupes = names.filter((n, i) => names.indexOf(n) !== i);
    expect(dupes).toEqual([]);
  });

  it("every term has a real definition and a side", () => {
    for (const t of allTerms) {
      expect(t.meaning.trim().length, t.term).toBeGreaterThan(12);
      expect(["offense", "defense", "spacing"]).toContain(t.pillar);
      expect(DASH.test(t.meaning), `dash in ${t.term}`).toBe(false);
    }
  });

  it("a definition does not give away its own answer", () => {
    for (const t of allTerms) {
      const name = bare(t.term);
      if (name.length < 5) continue;
      expect(t.meaning.toLowerCase().startsWith(name + " is"), t.term).toBe(false);
    }
  });

  it("no two terms share the same definition", () => {
    const seen = new Map<string, string>();
    for (const t of allTerms) {
      const k = t.meaning.trim().toLowerCase();
      expect(seen.get(k), `${t.term} repeats ${seen.get(k)}`).toBeUndefined();
      seen.set(k, t.term);
    }
  });

  it("every level can fill a run with enough wrong answers", () => {
    // A level teaches with terms, with Film Room reads, or both. It can never be empty.
    for (const l of levels) {
      expect(l.terms.length + (l.reads?.length ?? 0), l.id).toBeGreaterThan(0);
      if (l.terms.length) expect(l.terms.length, l.id).toBeGreaterThanOrEqual(4);
    }
    expect(allTerms.length).toBeGreaterThanOrEqual(TERMS_PER_RUN);
  });

  it("removed terms stay removed", () => {
    // Stack was taken out of the game only. It stays in Study hall as another name for Spain.
    for (const t of allTerms) expect([...REMOVED, "stack"], t.term).not.toContain(bare(t.term));
  });
});

describe("Study hall glossary", () => {
  it("no term appears twice", () => {
    const names = glossary.map((e) => bare(e.term));
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });

  it("every term sits under its own letter and has a definition", () => {
    for (const e of glossary) {
      const first = e.term.trim()[0].toUpperCase();
      const letter = /[A-Z]/.test(first) ? first : "#";
      expect(e.letter === letter || (/[0-9]/.test(first) && e.letter.length <= 3), `${e.term} under ${e.letter}`).toBe(true);
      expect(e.definition.trim().length, e.term).toBeGreaterThan(12);
      expect(DASH.test(e.definition), `dash in ${e.term}`).toBe(false);
    }
  });

  it("removed terms stay removed", () => {
    for (const e of glossary) expect(REMOVED, e.term).not.toContain(bare(e.term));
  });

  it("every IQ Game term can be studied in the glossary", () => {
    const have = new Set(glossary.map((e) => bare(e.term)));
    const missing = allTerms.map((t) => t.term).filter((t) => !have.has(bare(t)));
    // KNOWN GAP (found by the Phase 0 audit): these game terms are filed in Study hall under a
    // different name, so the two lists do not connect. Phase 1 fixes it with stable concept IDs
    // and aliases. Until then this list may only get shorter.
    const knownGaps = ["45 Cut", "Drag Screen", "Brush Screen", "Screen Angle", "Empty Corner", "UCLA Cut", "Iverson Cut", "BLOB"];
    expect(missing).toEqual(knownGaps);
  });
});

describe("Diagrams", () => {
  for (const [key, d] of Object.entries(diagrams) as [string, Diagram][]) {
    it(`${key} is a valid animation`, () => {
      expect(d.label.length).toBeGreaterThan(5);
      const ids = d.actors.map((a) => a.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const a of d.actors) {
        expect(a.path.length).toBeGreaterThan(0);
        for (let i = 0; i < a.path.length; i++) {
          const [x, y, t] = a.path[i];
          expect(x >= -20 && x <= 520 && y >= 90 && y <= 500, `${key} ${a.id} off the court`).toBe(true);
          expect(t >= 0 && t <= 1).toBe(true);
          if (i) expect(t).toBeGreaterThanOrEqual(a.path[i - 1][2]);
        }
      }
      for (const b of d.ball) expect(ids, `${key} ball holder ${b.actor}`).toContain(b.actor);
      for (const s of d.screens ?? []) expect(ids).toContain(s.actor);
    });
  }

  it("every diagram mapping points at a term that exists", () => {
    const known = new Set([...glossary.map((e) => bare(e.term)), ...allTerms.map((t) => bare(t.term))]);
    for (const e of glossary) {
      const key = studyDiagramFor(e.term);
      if (key) expect(diagrams[key] as Diagram, e.term).toBeTruthy();
      const id = playIdFor(e.term);
      if (id) expect(plays.some((p) => p.id === id), `${e.term} -> ${id}`).toBe(true);
    }
    expect(known.size).toBeGreaterThan(100);
    expect(diagramFor("Not A Real Term")).toBeNull();
  });
});

describe("Film Room reads", () => {
  it("each read has one best answer that exists", () => {
    expect(new Set(reads.map((r) => r.id)).size).toBe(reads.length);
    for (const r of reads) {
      expect(r.options.length, r.id).toBeGreaterThanOrEqual(2);
      expect(r.best).toBeGreaterThanOrEqual(0);
      expect(r.best).toBeLessThan(r.options.length);
      expect(r.why.length).toBeGreaterThan(10);
      const ids = r.actors.map((a) => a.id);
      expect(ids).toContain(r.you);
      for (const b of r.ball) expect(ids).toContain(b.actor);
    }
  });
});

describe("No real player or team names in teaching content", () => {
  // Universal action names that happen to be surnames or cities are allowed.
  const banned = /\b(lebron|curry|jordan|kobe|durant|giannis|jokic|doncic|lakers|celtics|warriors|spurs|mavericks|mavs|knicks|bulls|heat's|nuggets|thunder)\b/i;
  it("plays, terms and glossary are clean", () => {
    const text = [
      ...plays.flatMap((p) => [p.name, p.goal, ...p.steps.map((s) => s.say), ...(p.reads?.options ?? []).flatMap((r) => [r.see, r.open, ...(r.steps ?? []).map((s) => s.say)])]),
      ...allTerms.flatMap((t) => [t.term, t.meaning]),
      ...glossary.flatMap((e) => [e.term, e.definition]),
    ];
    expect(text.filter((s) => banned.test(s))).toEqual([]);
  });
});
