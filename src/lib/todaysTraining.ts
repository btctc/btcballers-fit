// Today's Training: which terms an athlete should see right now.
// Order of priority: what is due for review (weakest first), then what they keep missing, then
// something new. A session is never all review and never all new, when there is enough of both.

import { conceptKey, type MasteryStore } from "@/lib/mastery";
import { counts, failed, succeeded, type ReadRecord } from "@/lib/training";

export type Pickable = { term: string; like?: string };
export const SESSION_SIZES = [
  { size: 5, name: "Quick", about: "About 3 minutes" },
  { size: 10, name: "Standard", about: "About 6 minutes" },
  { size: 15, name: "Long", about: "About 9 minutes" },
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

// ---- court rounds: Film Room reads and lab decisions inside a session ----

// One thing an athlete can be shown on a court: a Film Room read or one lab coverage.
export type CourtItem = { game: "film" | "lab"; play: string; read: string };
// How many of a session's questions happen on a court. The rest are terms.
export const COURT_ROUNDS: Record<number, number> = { 5: 1, 10: 3, 15: 4 };
export const courtRoundsFor = (size: number) => COURT_ROUNDS[size] ?? Math.floor(size / 4);

// Which court items to show. Missed last time comes first, then never tried, then a so-so
// answer, then the ones answered well longest ago. Neither kind takes more than half (rounded up).
export function pickCourt<T extends CourtItem>(items: T[], reads: ReadRecord[], n: number): T[] {
  const last = new Map<string, ReadRecord>();
  const key = (x: CourtItem) => `${x.game}|${x.play}|${x.read}`;
  for (const r of reads) if (counts(r) && (r.game === "film" || r.game === "lab")) last.set(`${r.game}|${r.play}|${r.read}`, r);
  const rank = (x: T) => {
    const r = last.get(key(x));
    return !r ? 1 : failed(r) ? 0 : succeeded(r) ? 3 : 2;
  };
  const sorted = [...items].sort((a, b) => rank(a) - rank(b) || (last.get(key(a))?.at ?? 0) - (last.get(key(b))?.at ?? 0));
  const cap = Math.ceil(n / 2);
  const picks: T[] = [];
  const used = { film: 0, lab: 0 };
  const take = (limit: number) => {
    for (const x of sorted) {
      if (picks.length >= n) return;
      if (picks.includes(x) || used[x.game] >= limit) continue;
      picks.push(x);
      used[x.game] += 1;
    }
  };
  take(cap);
  take(n); // one kind ran out: fill with the other
  return picks;
}

// Where the court rounds sit among the term questions: spread out, and never first.
export function mixRounds<A, B>(terms: A[], court: B[]): (A | B)[] {
  const out: (A | B)[] = [...terms];
  court.forEach((c, j) => out.splice(Math.min(out.length, Math.max(1, Math.round(((j + 1) * (terms.length + 1)) / (court.length + 1)) + j)), 0, c));
  return out;
}
