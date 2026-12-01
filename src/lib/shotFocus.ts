// Today's focus: one kind of shot to work on, with the reason in one line.
//
// Plain rules, no guessing. The reason is always something the athlete actually did or did not
// do. With no history it says so. And a focus is never the whole workout: it is where to start,
// inside the daily goal. Coach T, 2026-11-30: an athlete should never read "50 floaters" as
// enough. They are trying to meet or beat the daily goal.
//
// Coach T's own workouts will plug in here later. Until then the focus is a category and a
// number of makes, not a drill.

import { bestOf, pnrLab, type Lab } from "@/lib/pnrLab";
import { sidePnrLab } from "@/lib/sidePnrLab";
import { career, makesOn, shiftDay, SHOT_CATS, threesUnlocked, type ShotCat, type ShotStore } from "@/lib/shots";
import { counts, failed, type ReadRecord } from "@/lib/training";

// A lab choice that is a shot, and the category that shot is logged under.
const CHOICE_SHOT: Record<string, Record<string, ShotCat>> = {
  pnr: { shoot: "mid", floater: "floater", drive: "rim" },
  "side-pnr": { pullup: "mid", rim: "rim" },
};
export type LabShot = { play: string; read: string; coverage: string; cat: ShotCat };
// Every lab coverage whose best answer is a shot. A coverage whose best answer is a pass is not
// here, because missing it says nothing about what to shoot.
const fromLab = (lab: Lab): LabShot[] =>
  lab.coverages.flatMap((c) => {
    const shot = bestOf(lab, c).map((id) => CHOICE_SHOT[lab.id]?.[id]).find(Boolean);
    return shot ? [{ play: lab.id, read: c.id, coverage: c.name, cat: shot }] : [];
  });
export const LAB_SHOTS: LabShot[] = [...fromLab(pnrLab), ...fromLab(sidePnrLab)];

export const RECENT_DAYS = 14; // a missed read older than this is not brought up
export const NEGLECT_DAYS = 5; // a category untouched this long is worth a nudge
const DAY_MS = 86_400_000;
const ONE: Record<ShotCat, string> = { rim: "a finish at the rim", floater: "a floater", mid: "a mid-range pull-up", ft: "a free throw", three: "a three" };
const label = (cat: ShotCat) => SHOT_CATS.find((c) => c.id === cat)!.label.toLowerCase();

// How many makes to ask for. Shorter for an athlete who is just starting.
// Codex review, 2026-11-30: the focus is part of the daily goal, so it is never more than half
// of the goal the athlete set, whatever that goal is. (A goal of 1 still asks for 1.)
export const focusSize = (careerTotal: number, goal = Infinity) => {
  const byCareer = careerTotal < 500 ? 25 : careerTotal < 5000 ? 50 : 100;
  // half the goal, rounded DOWN so it can never go over. Tidy fives once there is room for them.
  const half = Math.floor(goal / 2);
  return Math.min(byCareer, Math.max(1, half >= 10 ? Math.floor(half / 5) * 5 : half));
};

export type Focus = { cat: ShotCat; makes: number; why: string; from: "read" | "neglected" | "starter" };

export function suggestFocus(shots: ShotStore, reads: ReadRecord[], today: string, now: number, labShots: LabShot[] = LAB_SHOTS): Focus {
  const all = career(shots);
  const makes = focusSize(all.total, shots.goal);
  const open = (cat: ShotCat) => cat !== "three" || threesUnlocked(shots);

  // 1. A read they missed lately, whose best answer is a shot. The newest miss wins, unless
  //    they have since got that same read right.
  const last = new Map<string, ReadRecord>();
  for (const r of reads) if (r.game === "lab" && counts(r)) last.set(`${r.play}|${r.read}`, r);
  const missed = labShots
    .map((s) => ({ s, r: last.get(`${s.play}|${s.read}`) }))
    .filter((x): x is { s: LabShot; r: ReadRecord } => !!x.r && failed(x.r) && now - x.r.at <= RECENT_DAYS * DAY_MS && open(x.s.cat))
    .sort((a, b) => b.r.at - a.r.at)[0];
  if (missed) return { cat: missed.s.cat, makes, why: `You missed the read against ${missed.s.coverage} in the Lab. The best play there is ${ONE[missed.s.cat]}. Rep it.`, from: "read" };

  // 2. Nothing logged at all: say so, and start simple.
  if (all.total === 0) return { cat: "ft", makes, why: "No makes tracked yet, so there is nothing to go on. Start with free throws.", from: "starter" };

  // 3. The category they have left alone the longest.
  const idle = SHOT_CATS.filter((c) => open(c.id)).map((c) => {
    let days = 0;
    while (days < 400 && makesOn(shots, shiftDay(today, -days))[c.id] === 0) days += 1;
    return { cat: c.id, days, never: all[c.id] === 0 };
  });
  const worst = idle.sort((a, b) => Number(b.never) - Number(a.never) || b.days - a.days)[0];
  if (worst.never) return { cat: worst.cat, makes, why: `You have not tracked any ${label(worst.cat)} yet.`, from: "neglected" };
  if (worst.days >= NEGLECT_DAYS) return { cat: worst.cat, makes, why: `No ${label(worst.cat)} in ${worst.days} days.`, from: "neglected" };

  // 4. Everything is fresh: keep building toward the line, or the weakest total after it.
  const least = SHOT_CATS.filter((c) => open(c.id)).sort((a, b) => all[a.id] - all[b.id])[0].id;
  return threesUnlocked(shots)
    ? { cat: least, makes, why: `${SHOT_CATS.find((c) => c.id === least)!.label} is your lowest career total.`, from: "neglected" }
    : { cat: "mid", makes, why: "Every mid-range make moves you toward the three-point line.", from: "neglected" };
}

// The record as it stood when today began. The focus is picked from this, so it does not change
// under the athlete's thumb as they log makes.
export const beforeToday = (shots: ShotStore, today: string): ShotStore => ({ ...shots, entries: shots.entries.filter((e) => e.day !== today) });

// The line an athlete reads. The focus is part of the daily goal, never a stand-in for it.
export function focusLine(f: Focus, madeInCat: number, dayTotal: number, goal: number): string {
  const name = label(f.cat);
  const left = Math.max(0, goal - dayTotal);
  if (madeInCat < f.makes) return `Start with ${f.makes} ${name}. That is part of your ${goal.toLocaleString("en-US")}, not instead of it.`;
  return left > 0 ? `Focus done. Keep going: ${left.toLocaleString("en-US")} more to hit today's goal.` : "Focus done and goal done. Everything from here is extra work.";
}
