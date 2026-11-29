// Search has to find a term by any name a coach might use for it.
import { describe, expect, it } from "vitest";
import { concepts } from "@/lib/concepts";
import { glossarySections } from "@/lib/playbookGlossary";
import { makeSearch, type SearchItem } from "@/lib/studySearch";

const defs = new Map(glossarySections.flatMap((s) => s.entries.map((e) => [e.term, e.definition] as const)));
const items: SearchItem[] = concepts
  .filter((c) => c.studyTerm)
  .map((c) => ({ id: c.id, term: c.studyTerm!, names: [c.name, ...c.aliases], definition: defs.get(c.studyTerm!)! }));
const search = makeSearch(items);
const top = (q: string) => search(q)[0]?.id;

describe("Study hall search", () => {
  it("covers every Study hall entry", () => {
    expect(items.length).toBe(defs.size);
  });

  it("finds a term by its name", () => {
    expect(top("pindown")).toBe("pindown");
    expect(top("Down Screen")).toBe("down-screen");
    expect(top("spain")).toBe("spain");
    expect(top("ice")).toBe("ice");
  });

  it("finds a term by another name it goes by", () => {
    expect(top("deep drop")).toBe("low-drop");
    expect(top("short corner")).toBe("dunker-spot");
    expect(top("gate")).toBe("elevator");
    expect(top("backdoor")).toBe("backcut");
    expect(top("slot ball screen")).toBe("angle");
    expect(top("45 cut")).toBe("forty-five-cut");
  });

  it("finds a term from words in its meaning", () => {
    expect(search("77").map((x) => x.id)).toContain("double-drag");
    expect(search("trap").map((x) => x.id)).toContain("blitz");
  });

  it("forgives a small typo", () => {
    expect(top("pindwn")).toBe("pindown");
    expect(top("zipr")).toBe("zipper");
  });

  it("stays quiet until there is something to search for", () => {
    expect(search("")).toEqual([]);
    expect(search("a")).toEqual([]);
    expect(search("zzzzqqqq")).toEqual([]);
  });
});
