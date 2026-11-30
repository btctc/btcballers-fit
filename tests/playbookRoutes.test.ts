// Old links to parts of the Playbook must keep working after each part got its own page.
import { describe, expect, it } from "vitest";
import { actionStudyLinks, gameStudyLinks, searchItems, termHref, termPageFor, termPages } from "@/lib/playbookLinks";
import { legacyTarget, stops } from "@/lib/playbookRoutes";

describe("Playbook pages", () => {
  it("old # links go to the page that part moved to", () => {
    expect(legacyTarget("#quiz")).toBe("/iq");
    expect(legacyTarget("#plays")).toBe("/chalkboard");
    expect(legacyTarget("#lab")).toBe("/lab");
    expect(legacyTarget("#glossary")).toBe("/study");
    expect(legacyTarget("#letter-p")).toBe("/study#letter-p");
    expect(legacyTarget("#term-pindown")).toBe("/study#term-pindown");
  });

  it("a plain visit or an unknown # stays on the Playbook page", () => {
    expect(legacyTarget("")).toBeNull();
    expect(legacyTarget("#")).toBeNull();
    expect(legacyTarget("#something-else")).toBeNull();
  });

  it("every part has one page", () => {
    expect(new Set(stops.map((s) => s.href)).size).toBe(stops.length);
  });

  it("links from the games point at Study hall entries that exist", () => {
    const pages = new Set(termPages.map((t) => termHref(t.id)));
    for (const href of [...Object.values(gameStudyLinks), ...Object.values(actionStudyLinks)]) {
      expect(href.startsWith("/study/"), href).toBe(true);
      expect(pages.has(href), href).toBe(true);
    }
    expect(Object.keys(gameStudyLinks).length).toBeGreaterThan(100);
  });

  it("every Study hall term has a page of its own, at an address built from its permanent ID", () => {
    expect(termPages.length).toBe(searchItems.length);
    expect(new Set(termPages.map((t) => t.id)).size).toBe(termPages.length);
    for (const t of termPages) {
      expect(t.id, t.term).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(t.definition.length, t.term).toBeGreaterThan(10);
      for (const r of t.related) expect(termPageFor(r.id), `${t.term} goes with ${r.id}`).not.toBeNull();
    }
    expect(termPageFor("not-a-term")).toBeNull();
    // the first and last pages have one neighbour, every other page has two
    expect(termPages[0].prev).toBeUndefined();
    expect(termPages[termPages.length - 1].next).toBeUndefined();
    expect(termPages[1].prev?.id).toBe(termPages[0].id);
  });
});
