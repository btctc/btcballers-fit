// Mastery and spaced repetition, worked out from the athlete's saved reads.
//
// The idea is the flashcard box method. A concept starts in box 0. Getting it right moves it up a
// box, but only if enough time has passed since the last time, so nobody can master a concept by
// answering it ten times in one sitting. Getting it wrong sends it back to the start.
// Mastered means right on four separate occasions spread over more than a week.

import { conceptKeyFor } from "@/lib/conceptIds";
import { counts, failed, succeeded, type ReadRecord } from "@/lib/training";

export const DAY = 24 * 60 * 60 * 1000;
// Days to wait before a concept in each box comes back. Box 0 is due right away.
export const WAIT_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const TOP_BOX = WAIT_DAYS.length - 1;
export const MASTERED_BOX = 4;

export type MasteryState = "learning" | "developing" | "mastered";
export type ConceptProgress = {
  concept: string;
  box: number;
  total: number;
  correct: number;
  lastAt: number;
  dueAt: number;
  due: boolean; // time to see it again
  state: MasteryState;
};

// The compact record kept for each concept. It is saved on its own, so mastery never depends on
// how much detailed history is still on the device.
export type Summary = { box: number; total: number; correct: number; lastAt: number; dueAt: number };
export type MasteryStore = { v: 1; concepts: Record<string, Summary>; migrated?: boolean };
export const EMPTY_STORE: MasteryStore = { v: 1, concepts: {} };

// What the IQ Game shows as "learned": right at least twice, and not missed the last time it
// was asked. It is a lower bar than mastered, which takes weeks. Both are read from this one record.
export const LEARNED_AT = 2;
export const isLearned = (s: Summary | undefined) => !!s && s.correct >= LEARNED_AT && s.box >= 1;
export const missedLast = (s: Summary | undefined) => !!s && s.total > 0 && s.box === 0;

// One key for one concept, however a game spelled it: the concept's permanent ID from the
// registry. Renaming a term does not move its progress. A name the registry does not know keeps
// its lower case spelling.
export const conceptKey = (name: string) => conceptKeyFor(name);

// The one rule for how a single answer moves a concept. Everything else is built on this.
export function applyRead(prev: Summary | undefined, r: ReadRecord): Summary {
  const p: Summary = prev ? { ...prev } : { box: 0, total: 0, correct: 0, lastAt: 0, dueAt: 0 };
  p.total += 1;
  p.lastAt = Math.max(p.lastAt, r.at);
  if (succeeded(r)) {
    p.correct += 1;
    if (r.at >= p.dueAt) {
      p.box = Math.min(TOP_BOX, p.box + 1);
      p.dueAt = r.at + WAIT_DAYS[p.box] * DAY;
    }
  } else if (failed(r)) {
    p.box = 0;
    p.dueAt = r.at;
  }
  // An Acceptable decision is neither. It is on the record, but mastery does not move.
  return p;
}

// Add one answer to the store. Replays never count: trying another choice to see what happens is how athletes learn.
export function record(store: MasteryStore, r: ReadRecord): MasteryStore {
  if (!counts(r) || !r.concepts?.length) return store;
  const concepts = { ...store.concepts };
  // the saved ID wins when the record has one: it still points at the right concept after a rename
  for (const name of new Set(r.conceptIds?.length ? r.conceptIds : r.concepts.map(conceptKey))) concepts[name] = applyRead(concepts[name], r);
  return { ...store, concepts };
}

export const storeFromReads = (reads: ReadRecord[]): MasteryStore => [...reads].sort((a, b) => a.at - b.at).reduce(record, EMPTY_STORE);

// The IQ Game kept its own count before this engine existed. Carry it over once, without handing
// out mastery it did not earn: a term answered right before starts in box 1 and is due now.
export function withOldQuizProgress(store: MasteryStore, terms: Record<string, number>, now: number): MasteryStore {
  if (store.migrated) return store;
  const concepts = { ...store.concepts };
  for (const [term, n] of Object.entries(terms)) {
    const key = conceptKey(term);
    if (concepts[key] || typeof n !== "number") continue;
    // due at once: the first thing the new engine does with an old term is check it again
    concepts[key] = n > 0 ? { box: 1, total: n, correct: n, lastAt: now, dueAt: 0 } : { box: 0, total: 1, correct: 0, lastAt: now, dueAt: 0 };
  }
  return { ...store, concepts, migrated: true };
}

// Only keep entries that look right. Stored data can be edited by hand or left over from an old version.
export function parseStore(raw: string | null): MasteryStore {
  try {
    const s = JSON.parse(raw ?? "null");
    if (!s || s.v !== 1 || typeof s.concepts !== "object" || s.concepts === null) return EMPTY_STORE;
    const concepts: Record<string, Summary> = {};
    for (const [k, v] of Object.entries(s.concepts as Record<string, Summary>)) {
      if (k.length > 60 || !v || typeof v !== "object") continue;
      const ok = [v.box, v.total, v.correct, v.lastAt, v.dueAt].every((n) => typeof n === "number" && Number.isFinite(n) && n >= 0);
      if (!(ok && v.box <= TOP_BOX && v.correct <= v.total)) continue;
      // Records saved before permanent IDs were keyed by the name. Move each one to its ID. If two
      // spellings of one concept were saved apart, the one with more answers is kept.
      const id = conceptKey(k);
      if (concepts[id] && concepts[id].total >= v.total) continue;
      concepts[id] = { box: Math.floor(v.box), total: v.total, correct: v.correct, lastAt: v.lastAt, dueAt: v.dueAt };
    }
    return { v: 1, concepts, migrated: s.migrated === true };
  } catch {
    return EMPTY_STORE;
  }
}

export function progressFromStore(store: MasteryStore, now: number): ConceptProgress[] {
  return Object.entries(store.concepts).map(([concept, p]) => ({
    concept,
    ...p,
    due: now >= p.dueAt,
    state: p.box >= MASTERED_BOX ? "mastered" : p.box >= 2 ? "developing" : "learning",
  }));
}

export const progressFor = (reads: ReadRecord[], now: number): ConceptProgress[] => progressFromStore(storeFromReads(reads), now);

// What to work on today: things that are due, weakest first. Nothing is invented when there is no history.
export function trainToday(list: ConceptProgress[], limit = 6): ConceptProgress[] {
  return list
    .filter((p) => p.due)
    .sort((a, b) => a.box - b.box || a.correct / a.total - b.correct / b.total || a.lastAt - b.lastAt)
    .slice(0, limit);
}

// Concepts the athlete keeps missing. Needs at least three tries before it says anything.
export function toughest(list: ConceptProgress[], limit = 5): ConceptProgress[] {
  return list
    .filter((p) => p.total >= 3 && p.correct / p.total < 0.7)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)
    .slice(0, limit);
}
