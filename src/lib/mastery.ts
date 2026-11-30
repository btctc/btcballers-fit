// Mastery and spaced repetition, worked out from the athlete's saved reads.
//
// The idea is the flashcard box method. A concept starts in box 0. Getting it right moves it up a
// box, but only if enough time has passed since the last time, so nobody can master a concept by
// answering it ten times in one sitting. Getting it wrong sends it back to the start.
// Mastered means right on four separate occasions spread over more than a week.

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

export function progressFor(reads: ReadRecord[], now: number): ConceptProgress[] {
  const by = new Map<string, ConceptProgress>();
  // Replays never count. Trying another choice to see what happens is how athletes learn.
  for (const r of reads.filter(counts).sort((a, b) => a.at - b.at)) {
    for (const concept of r.concepts ?? []) {
      const p = by.get(concept) ?? { concept, box: 0, total: 0, correct: 0, lastAt: 0, dueAt: 0, due: true, state: "learning" as MasteryState };
      p.total += 1;
      p.lastAt = r.at;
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
      by.set(concept, p);
    }
  }
  return [...by.values()].map((p) => ({ ...p, due: now >= p.dueAt, state: p.box >= MASTERED_BOX ? "mastered" : p.box >= 2 ? "developing" : "learning" }));
}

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
