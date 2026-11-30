// Links between the parts of the Playbook, worked out from the concept registry.
// Server only: this pulls in the registry (and Zod), so pages build these and hand the games
// plain strings. Do not import this file from a "use client" component.

import { conceptFor } from "@/lib/concepts";
import { glossarySections } from "@/lib/playbookGlossary";
import { plays } from "@/lib/plays";
import { allTerms } from "@/lib/quiz";
import type { SearchItem } from "@/lib/studySearch";

export const termAnchor = (id: string) => `term-${id}`;
const studyHref = (id: string) => `/study#${termAnchor(id)}`;
const actionConcept = (action: string) => conceptFor(action) ?? conceptFor(action.replace(/ (screen|cut)$/i, ""));

// IQ Game term -> its Study hall entry
export const gameStudyLinks: Record<string, string> = Object.fromEntries(
  allTerms.flatMap((t) => {
    const c = conceptFor(t.term);
    return c?.studyTerm ? [[t.term, studyHref(c.id)]] : [];
  }),
);

// 5 on 5 action -> its Study hall entry
export const actionStudyLinks: Record<string, string> = Object.fromEntries(
  [...new Set(plays.flatMap((p) => p.actions))].flatMap((a) => {
    const c = actionConcept(a);
    return c?.studyTerm ? [[a, studyHref(c.id)]] : [];
  }),
);

// What the Study hall search looks through: every entry, under every name it goes by.
export const searchItems: SearchItem[] = glossarySections.flatMap((s) =>
  s.entries.flatMap((e) => {
    const c = conceptFor(e.term);
    return c ? [{ id: c.id, term: e.term, names: [c.name, ...c.aliases], definition: e.definition }] : [];
  }),
);
