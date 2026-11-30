// Today's Training: which terms an athlete should see right now.
// Order of priority: what is due for review (weakest first), then what they keep missing, then
// something new. A session is never all review and never all new, when there is enough of both.

import { conceptKey, type MasteryStore } from "@/lib/mastery";

export type Pickable = { term: string; like?: string };
export const SESSION_SIZES = [
  { size: 5, name: "Quick", about: "About 2 minutes" },
  { size: 10, name: "Standard", about: "About 4 minutes" },
  { size: 15, name: "Long", about: "About 6 minutes" },
] as const;
export const NEW_SHARE = 0.3; // at most this much of a session is brand new material while review is waiting

export type TrainingPlan<T extends Pickable> = { picks: T[]; due: number; weak: number; fresh: number };

export function planTraining<T extends Pickable>(terms: T[], store: MasteryStore, now: number, size: number): TrainingPlan<T> {
  const seen = (x: T) => store.concepts[conceptKey(x.term)];
  const accuracy = (x: T) => {
    const s = seen(x)!;
    return s.total ? s.correct / s.total : 0;
  };
  const due = terms.filter((x) => seen(x) && now >= seen(x)!.dueAt).sort((a, b) => seen(a)!.box - seen(b)!.box || accuracy(a) - accuracy(b));
  const weak = terms.filter((x) => seen(x) && now < seen(x)!.dueAt && seen(x)!.total >= 3 && accuracy(x) < 0.7).sort((a, b) => accuracy(a) - accuracy(b));
  const fresh = terms.filter((x) => !seen(x)); // in the order the levels teach them

  const picks: T[] = [];
  const families = new Set<string>();
  const counts = { due: 0, weak: 0, fresh: 0 };
  const take = (list: T[], kind: keyof typeof counts, limit: number) => {
    for (const x of list) {
      if (picks.length >= size || counts[kind] >= limit) return;
      if (picks.includes(x)) continue;
      // two terms that mean nearly the same thing never share a session
      if (x.like && families.has(x.like)) continue;
      if (x.like) families.add(x.like);
      picks.push(x);
      counts[kind] += 1;
    }
  };
  // leave room for something new, unless there is nothing new left
  const room = fresh.length ? Math.max(1, Math.round(size * NEW_SHARE)) : 0;
  take(due, "due", size - room);
  take(weak, "weak", size - room - counts.due);
  take(fresh, "fresh", size);
  // still short: fill with whatever review is left
  take(due, "due", size);
  take(weak, "weak", size);
  return { picks, ...counts };
}
