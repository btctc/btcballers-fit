// Links between the parts of the Playbook, worked out from the concept registry.
// Server only: this pulls in the registry (and Zod), so pages build these and hand the games
// plain strings. Do not import this file from a "use client" component.

import { conceptById, conceptFor } from "@/lib/concepts";
import { studyDiagramFor } from "@/lib/diagrams";
import { glossarySections } from "@/lib/playbookGlossary";
import { playIdFor, plays } from "@/lib/plays";
import { allTerms } from "@/lib/quiz";
import type { SearchItem } from "@/lib/studySearch";

export const termAnchor = (id: string) => `term-${id}`;
// every term has a page of its own, with a link that can be shared
export const termHref = (id: string) => `/study/${id}`;
const studyHref = termHref;
export const actionConcept = (action: string) => conceptFor(action) ?? conceptFor(action.replace(/ (screen|cut)$/i, ""));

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

// ---- a page per term ----

export type TermPage = {
  id: string;
  term: string; // as Study hall spells it
  name: string;
  also: string[];
  definition: string;
  cues: string[]; // coaching points, when the registry has them
  letter: string;
  side?: "offense" | "defense";
  diagram?: string;
  playId?: string;
  related: { id: string; name: string }[];
  plays: string[]; // 5 on 5 plays built from this
  sources: { title: string; url?: string }[];
  prev?: { id: string; name: string };
  next?: { id: string; name: string };
};

const entries = glossarySections.flatMap((s) => s.entries.map((e) => ({ ...e, letter: s.letter, concept: conceptFor(e.term) }))).filter((e) => e.concept);

export const termPages: TermPage[] = entries.map((e, i) => {
  const c = e.concept!;
  const near = (n: number) => (entries[n] ? { id: entries[n].concept!.id, name: entries[n].concept!.name } : undefined);
  return {
    id: c.id,
    term: e.term,
    name: c.name,
    also: c.aliases,
    definition: e.definition,
    cues: c.cues ?? [],
    letter: e.letter,
    side: c.side,
    diagram: c.diagram ?? studyDiagramFor(e.term) ?? undefined,
    playId: c.play ?? playIdFor(e.term) ?? undefined,
    related: (c.related ?? []).flatMap((id) => {
      const r = conceptById(id);
      return r?.studyTerm ? [{ id: r.id, name: r.name }] : [];
    }),
    plays: plays.filter((p) => p.actions.some((a) => actionConcept(a)?.id === c.id)).map((p) => p.name),
    sources: c.sources,
    prev: near(i - 1),
    next: near(i + 1),
  };
});
export const termPageFor = (id: string): TermPage | null => termPages.find((t) => t.id === id) ?? null;
