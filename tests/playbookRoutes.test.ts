// Old links to parts of the Playbook must keep working after each part got its own page.
import { describe, expect, it } from "vitest";
import { actionStudyLinks, gameStudyLinks, searchItems, termAnchor } from "@/lib/playbookLinks";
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
    const ids = new Set(searchItems.map((x) => termAnchor(x.id)));
    for (const href of [...Object.values(gameStudyLinks), ...Object.values(actionStudyLinks)]) {
      expect(href.startsWith("/study#term-"), href).toBe(true);
      expect(ids.has(href.split("#")[1]), href).toBe(true);
    }
    expect(Object.keys(gameStudyLinks).length).toBeGreaterThan(100);
  });
});
