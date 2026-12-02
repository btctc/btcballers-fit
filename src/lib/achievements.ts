// Achievements: badges an athlete earns for real work.
//
// STATUS: Draft. Coach review required. Coach T asked for a draft on 2026-11-30 and has not yet
// approved the list or the numbers. See docs/reviews/ACHIEVEMENTS_DRAFT.md.
//
// Rules this list follows:
//   - Every badge is worked out from the athlete's own records each time it is shown. Nothing
//     is stored, so a badge can never be out of step with the record, and a backup carries
//     them for free.
//   - Nothing rewards time spent in the app or opening it. Badges reward makes,
//     terms that stuck, and right decisions.
//   - The shooting bars are fixed numbers. They do not move with the daily goal an athlete
//     sets, so lowering the goal does not earn anything.
//   - The shooting badges follow Coach T's order: free throws and mid-range before threes.
//     Layups and floaters never count toward the three-point line.
//   - Coach T, 2026-11-30: there are days-in-a-row badges. They count days with makes logged,
//     and use the longest run ever, so a rest day never takes a badge away.
//   - No badge is tied to how a session felt. A check-in is honest only if nothing rides on it.

import type { Progress } from "@/lib/backup";
import { isLearned, MASTERED_BOX } from "@/lib/mastery";
import { career, dayKey, longestStreak, roadTo3, shiftDay, totalsByDay, dayTotal, UNLOCK_AT, UNLOCK_CATS, type DayMakes } from "@/lib/shots";
import { counts, lifetime, succeeded, type ReadRecord } from "@/lib/training";
import { completions } from "@/lib/workouts";

export type Group = "Shooting" | "Consistency" | "Knowledge" | "Reads";
export const GROUPS: Group[] = ["Shooting", "Consistency", "Knowledge", "Reads"];
// A tier is how hard the badge is: 1 bronze, 2 silver, 3 gold, 4 platinum, 5 diamond. It sets
// the metal and how much detail the badge carries. An icon is the picture on it, drawn in
// BadgeIcon. Tiers are not the Rookie-to-Coach learning ranks. Those stay their own thing.
export type Tier = 1 | 2 | 3 | 4 | 5;
// The shape of a badge says which family it belongs to, so it never depends on color alone.
export type Family = "medal" | "shield" | "hex" | "diamond" | "medallion" | "crest";
export const FAMILY_OF: Record<Group, Family> = { Shooting: "medal", Consistency: "diamond", Knowledge: "shield", Reads: "hex" };
export type Icon = "pullup" | "btc150" | "fivespot" | "gameaction" | "unlock" | "workout" | "ball" | "flame" | "calendar" | "stack" | "line" | "elbow" | "rim" | "arc" | "floater" | "midrange" | "general" | "defense" | "vision" | "react" | "separation" | "standard" | "journey" | "complete" | "crown" | "book" | "playbook" | "lock" | "jersey" | "ladder" | "star" | "film" | "eye" | "shield";
// on: which number from the athlete's record the badge counts. Badges that count the same number
// make a ladder (1,000 Makes, 2,500 Makes, ...), so an earned badge can point at the next one up.
// earnedOn: the day it was earned, "2026-12-01", when the record itself can say. See earnedDay.
// rank and ranks: where a badge sits among the badges that count the same thing, smallest first
// (the 5,000 Makes badge is rank 4 of 8). bars: how many badges under it on that ladder share its metal.
// level and levels are only on a badge that levels up (a shooting workout): which level it is at
// now, 0 before the first one, and how many levels there are.
export type Achievement = { id: string; name: string; group: Group; how: string; target: number; have: number; earned: boolean; tier: Tier; icon: Icon; on: Measure; earnedOn?: string; level?: number; levels?: number; rank?: number; ranks?: number; bars?: number };

// The IQ Game ladder, bottom to top. Three stars on a level is a clean run.
export const LADDER = ["rookie", "sixth-man", "starter", "captain", "all-star", "coach"] as const;
export const BIG_DAY = 250; // makes in one day. Well past the 150 starting daily goal, so it is a real big day.

type Def = { id: string; name: string; group: Group; how: string; target: number; on: Measure; tier: Tier; icon: Icon; workout?: string };
// Coach T, 2026-12-01: a shooting workout has one badge, and it levels up with the number of
// times the whole workout has been completed at full volume.
export const WORKOUT_LEVELS = [5, 10, 20, 50, 100, 150];
const LEVEL_TIER: Tier[] = [1, 1, 2, 3, 4, 5, 5]; // by level, 0 to 6
type Facts = {
  total: number; ft: number; mid: number; finish: number; road: number; floater: number; three: number; streak: number; days: number;
  bigDays: number; bestDay: number;
  learned: number; mastered: number; cleared: number; perfect: number;
  film: number; court: number; labsSolved: number;
  pullUp50: number; btc150: number; fiveSpot50: number; gameAction100: number;
};

export type Measure = keyof Facts;

export function factsFrom(p: Progress): Facts {
  const c = career(p.shots);
  const days = Object.values(totalsByDay(p.shots)).map(dayTotal);
  const concepts = Object.values(p.mastery.concepts);
  return {
    total: c.total, ft: c.ft, mid: c.mid, finish: c.rim + c.floater, road: roadTo3(p.shots), floater: c.floater, three: c.three, streak: longestStreak(p.shots), days: days.filter((d) => d > 0).length,
    bigDays: days.filter((d) => d >= BIG_DAY).length, bestDay: Math.max(0, ...days),
    learned: concepts.filter(isLearned).length, mastered: concepts.filter((s) => s.box >= MASTERED_BOX).length,
    cleared: LADDER.filter((l) => (p.quiz.stars[l] ?? 0) >= 2).length, perfect: LADDER.filter((l) => (p.quiz.stars[l] ?? 0) >= 3).length,
    // lifetime counts: the history is cut at 1,500 answers, the counts are not
    film: lifetime(p.tally, p.reads, "film"), court: lifetime(p.tally, p.reads, "court"),
    labsSolved: Object.values(p.labs).reduce((n, list) => n + list.length, 0),
    pullUp50: completions(p.shots, "pull-up-50").length, btc150: completions(p.shots, "btc-150").length, fiveSpot50: completions(p.shots, "five-spot-50").length, gameAction100: completions(p.shots, "game-action-100").length,
  };
}

const n = (x: number) => x.toLocaleString("en-US");
export const DEFS: Def[] = [
  // ---- Shooting ----
  { id: "first-bucket", name: "First Bucket", group: "Shooting", how: "Track your first makes.", target: 1, on: "total", tier: 1, icon: "ball" },
  // the career ladder. Coach T, 2026-11-30: enough rungs that there is always a next one.
  { id: "makes-1k", name: "1,000 Makes", group: "Shooting", how: "Make 1,000 shots in all.", target: 1000, on: "total", tier: 1, icon: "stack" },
  { id: "makes-2-5k", name: "2,500 Makes", group: "Shooting", how: "Make 2,500 shots in all.", target: 2500, on: "total", tier: 1, icon: "stack" },
  { id: "makes-5k", name: "5,000 Makes", group: "Shooting", how: "Make 5,000 shots in all.", target: 5000, on: "total", tier: 2, icon: "stack" },
  { id: "makes-10k", name: "10,000 Makes", group: "Shooting", how: "Make 10,000 shots in all.", target: 10_000, on: "total", tier: 2, icon: "stack" },
  { id: "makes-25k", name: "25,000 Makes", group: "Shooting", how: "Make 25,000 shots in all.", target: 25_000, on: "total", tier: 3, icon: "stack" },
  { id: "makes-50k", name: "50,000 Makes", group: "Shooting", how: "Make 50,000 shots in all.", target: 50_000, on: "total", tier: 3, icon: "stack" },
  { id: "makes-100k", name: "100,000 Makes", group: "Shooting", how: "Make 100,000 shots in all.", target: 100_000, on: "total", tier: 4, icon: "stack" },
  { id: "makes-250k", name: "250,000 Makes", group: "Shooting", how: "Make 250,000 shots in all.", target: 250_000, on: "total", tier: 5, icon: "stack" },
  // big days
  { id: "big-day", name: `${BIG_DAY} Day`, group: "Shooting", how: `Make ${BIG_DAY} shots in one day.`, target: BIG_DAY, on: "bestDay", tier: 1, icon: "flame" },
  { id: "day-500", name: "500 Day", group: "Shooting", how: "Make 500 shots in one day.", target: 500, on: "bestDay", tier: 3, icon: "flame" },
  { id: "big-days-10", name: "Ten Big Days", group: "Shooting", how: `Make ${BIG_DAY} or more in a day, 10 different days.`, target: 10, on: "bigDays", tier: 2, icon: "calendar" },
  { id: "big-days-50", name: "Fifty Big Days", group: "Shooting", how: `Make ${BIG_DAY} or more in a day, 50 different days.`, target: 50, on: "bigDays", tier: 4, icon: "calendar" },
  // each kind of shot has its own ladder
  { id: "charity-stripe", name: "Charity Stripe", group: "Shooting", how: "Make 500 free throws.", target: 500, on: "ft", tier: 1, icon: "line" },
  { id: "ft-2-5k", name: "2,500 Free Throws", group: "Shooting", how: "Make 2,500 free throws.", target: 2500, on: "ft", tier: 2, icon: "line" },
  { id: "ft-10k", name: "10,000 Free Throws", group: "Shooting", how: "Make 10,000 free throws.", target: 10_000, on: "ft", tier: 4, icon: "line" },
  { id: "mid-range-1k", name: "1,000 Mid-Range", group: "Shooting", how: "Make 1,000 mid-range shots.", target: 1000, on: "mid", tier: 1, icon: "midrange" },
  { id: "mid-5k", name: "5,000 Mid-Range", group: "Shooting", how: "Make 5,000 mid-range shots.", target: 5000, on: "mid", tier: 3, icon: "midrange" },
  { id: "mid-10k", name: "10,000 Mid-Range", group: "Shooting", how: "Make 10,000 mid-range shots.", target: 10_000, on: "mid", tier: 4, icon: "midrange" },
  { id: "finisher", name: "500 Finishes", group: "Shooting", how: "Make 500 layups, rim finishes and floaters.", target: 500, on: "finish", tier: 1, icon: "rim" },
  { id: "finish-2-5k", name: "2,500 Finishes", group: "Shooting", how: "Make 2,500 layups, rim finishes and floaters.", target: 2500, on: "finish", tier: 2, icon: "rim" },
  { id: "finish-10k", name: "10,000 Finishes", group: "Shooting", how: "Make 10,000 layups, rim finishes and floaters.", target: 10_000, on: "finish", tier: 4, icon: "rim" },
  { id: "floater-500", name: "500 Floaters", group: "Shooting", how: "Make 500 floaters.", target: 500, on: "floater", tier: 2, icon: "floater" },
  { id: "earned-the-line", name: "Earned the Line", group: "Shooting", how: `Make ${n(UNLOCK_AT)} mid-range shots and free throws to unlock threes.`, target: UNLOCK_AT, on: "road", tier: 3, icon: "unlock" },
  // threes only count once the line is earned, because they cannot be logged before that
  { id: "three-500", name: "500 Threes", group: "Shooting", how: "Make 500 three-pointers.", target: 500, on: "three", tier: 2, icon: "arc" },
  { id: "three-2-5k", name: "2,500 Threes", group: "Shooting", how: "Make 2,500 three-pointers.", target: 2500, on: "three", tier: 3, icon: "arc" },
  { id: "three-10k", name: "10,000 Threes", group: "Shooting", how: "Make 10,000 three-pointers.", target: 10_000, on: "three", tier: 5, icon: "arc" },
  // shooting workouts: one badge each, six levels. The target here is the first level.
  { id: "wk-pull-up-50", name: "Pull-Up 50", group: "Shooting", how: "Complete the Pull-Up 50 workout.", target: WORKOUT_LEVELS[0], on: "pullUp50", tier: 1, icon: "pullup", workout: "pull-up-50" },
  { id: "wk-btc-150", name: "BTC Ballers 150", group: "Shooting", how: "Complete the BTC Ballers 150 workout.", target: WORKOUT_LEVELS[0], on: "btc150", tier: 1, icon: "btc150", workout: "btc-150" },
  { id: "wk-five-spot-50", name: "Five-Spot 50", group: "Shooting", how: "Complete the Five-Spot 50 workout.", target: WORKOUT_LEVELS[0], on: "fiveSpot50", tier: 1, icon: "fivespot", workout: "five-spot-50" },
  { id: "wk-game-action-100", name: "Game Action 100", group: "Shooting", how: "Complete the Game Action 100 workout.", target: WORKOUT_LEVELS[0], on: "gameAction100", tier: 1, icon: "gameaction", workout: "game-action-100" },
  // ---- Consistency ----
  // Coach T, 2026-11-30: a days in a row badge. The longest run ever counts.
  { id: "streak-3", name: "3 Days in a Row", group: "Consistency", how: "Track makes 3 days in a row.", target: 3, on: "streak", tier: 1, icon: "standard" },
  { id: "streak-7", name: "7 Days in a Row", group: "Consistency", how: "Track makes 7 days in a row.", target: 7, on: "streak", tier: 1, icon: "standard" },
  { id: "streak-14", name: "14 Days in a Row", group: "Consistency", how: "Track makes 14 days in a row.", target: 14, on: "streak", tier: 2, icon: "standard" },
  { id: "streak-30", name: "30 Days in a Row", group: "Consistency", how: "Track makes 30 days in a row.", target: 30, on: "streak", tier: 3, icon: "standard" },
  { id: "streak-60", name: "60 Days in a Row", group: "Consistency", how: "Track makes 60 days in a row.", target: 60, on: "streak", tier: 4, icon: "standard" },
  { id: "streak-100", name: "100 Days in a Row", group: "Consistency", how: "Track makes 100 days in a row.", target: 100, on: "streak", tier: 5, icon: "standard" },
  { id: "days-25", name: "25 Days of Work", group: "Consistency", how: "Track makes on 25 different days. They do not have to be in a row.", target: 25, on: "days", tier: 1, icon: "journey" },
  { id: "days-100", name: "100 Days of Work", group: "Consistency", how: "Track makes on 100 different days. They do not have to be in a row.", target: 100, on: "days", tier: 3, icon: "journey" },
  { id: "days-365", name: "365 Days of Work", group: "Consistency", how: "Track makes on 365 different days. They do not have to be in a row.", target: 365, on: "days", tier: 5, icon: "journey" },
  // ---- Knowledge ----
  { id: "terms-25", name: "Knows the Language", group: "Knowledge", how: "Learn 25 terms.", target: 25, on: "learned", tier: 1, icon: "book" },
  { id: "terms-100", name: "Walking Playbook", group: "Knowledge", how: "Learn 100 terms.", target: 100, on: "learned", tier: 3, icon: "playbook" },
  { id: "mastered-10", name: "It Stuck", group: "Knowledge", how: "Master 10 terms. A term is mastered when you keep getting it right weeks apart.", target: 10, on: "mastered", tier: 2, icon: "lock" },
  { id: "made-the-team", name: "Made the Team", group: "Knowledge", how: "Clear the Rookie level of the IQ Game.", target: 1, on: "cleared", tier: 1, icon: "jersey" },
  { id: "depth-chart", name: "Top of the Depth Chart", group: "Knowledge", how: "Clear all six levels of the IQ Game, Rookie to Coach.", target: LADDER.length, on: "cleared", tier: 3, icon: "ladder" },
  { id: "clean-sheet", name: "Perfect Run", group: "Knowledge", how: "Earn three stars on all six levels of the IQ Game.", target: LADDER.length, on: "perfect", tier: 4, icon: "star" },
  // ---- Reads ----
  { id: "film-25", name: "Film Study", group: "Reads", how: "Get 25 Film Room reads right.", target: 25, on: "film", tier: 1, icon: "film" },
  { id: "reads-100", name: "Sees the Floor", group: "Reads", how: "Make 100 right decisions on the court, in the Film Room, the Lab or 5 on 5.", target: 100, on: "court", tier: 3, icon: "eye" },
  { id: "coverage-10", name: "Beats the Coverage", group: "Reads", how: "Solve 10 coverages in the Lab.", target: 10, on: "labsSolved", tier: 2, icon: "shield" },
];

// ---- the day a badge was earned ----
// Nothing is saved for this. The day is read from the same record the badge is worked out from,
// so it is the day the work was done, a backup carries it for free, and it can never disagree
// with the badge. Fix a wrong number and the day moves with it.
//
// It works wherever the record keeps the day: every make has one, and every read has a time.
// Terms learned, terms mastered, IQ Game levels and solved lab coverages are saved as totals with
// no day, so those badges have no date. They say Earned and nothing more, never a made-up day.
const PER_DAY: Partial<Record<Measure, (d: Required<DayMakes>) => number>> = {
  total: dayTotal,
  ft: (d) => d.ft,
  mid: (d) => d.mid,
  finish: (d) => d.rim + d.floater,
  floater: (d) => d.floater,
  three: (d) => d.three,
  road: (d) => UNLOCK_CATS.reduce((n, c) => n + d[c], 0),
};
const READS_OF: Partial<Record<Measure, (r: ReadRecord) => boolean>> = { film: (r) => r.game === "film", court: (r) => r.game !== "iq" };
const SANE_AT = Date.UTC(2020, 0, 1); // a read with no real time on it cannot date a badge

export function earnedDay(p: Progress): (on: Measure, target: number) => string | undefined {
  const byDay = totalsByDay(p.shots);
  const days = Object.keys(byDay).sort().map((day) => ({ day, makes: byDay[day], total: dayTotal(byDay[day]) }));
  const worked = days.filter((d) => d.total > 0);
  const right = p.reads.filter((r) => counts(r) && succeeded(r)).sort((a, b) => a.at - b.at);
  const nth = <T,>(list: T[], n: number): T | undefined => (n >= 1 ? list[n - 1] : undefined);
  return (on, target) => {
    const perDay = PER_DAY[on];
    if (perDay) {
      let run = 0;
      for (const d of days) {
        run += perDay(d.makes);
        if (run >= target) return d.day;
      }
      return undefined;
    }
    if (on === "bestDay") return days.find((d) => d.total >= target)?.day;
    if (on === "bigDays") return nth(days.filter((d) => d.total >= BIG_DAY), target)?.day;
    if (on === "days") return nth(worked, target)?.day;
    if (on === "streak") {
      let run = 0;
      let last = "";
      for (const d of worked) {
        run = last && shiftDay(last, 1) === d.day ? run + 1 : 1;
        if (run >= target) return d.day;
        last = d.day;
      }
      return undefined;
    }
    const mine = READS_OF[on];
    if (mine) {
      const kept = p.tally?.marks[`${on}:${target}`]; // written down the day it happened, so it outlives the history
      if (kept) return kept;
      const hit = nth(right.filter(mine), target);
      return hit && hit.at >= SANE_AT ? dayKey(new Date(hit.at)) : undefined;
    }
    return undefined;
  };
}

export function achievements(p: Progress): Achievement[] {
  const f = factsFrom(p);
  const dayOf = earnedDay(p);
  // where each badge sits on its ladder, by the number it is earned at
  const place = (d: Def) => {
    // the same count and the same picture: First Bucket counts makes too, but it has a picture of its own
    const ladder = DEFS.filter((x) => x.on === d.on && x.icon === d.icon && !x.workout).sort((a, b) => a.target - b.target);
    const at = ladder.findIndex((x) => x.id === d.id);
    // bars: how many badges under this one on the ladder are the same metal, so the two never look alike
    return ladder.length > 1 ? { rank: at + 1, ranks: ladder.length, bars: ladder.slice(0, at).filter((x) => x.tier === d.tier).length } : {};
  };
  return DEFS.map((d) => {
    if (d.workout) {
      const done = completions(p.shots, d.workout);
      const level = WORKOUT_LEVELS.filter((n) => done.length >= n).length;
      const target = WORKOUT_LEVELS[Math.min(level, WORKOUT_LEVELS.length - 1)]; // the next level, or the top one
      const reached = level ? done[WORKOUT_LEVELS[level - 1] - 1]?.day : undefined; // the day of the workout that got there
      const how = level >= WORKOUT_LEVELS.length ? `${d.name} completed ${WORKOUT_LEVELS[level - 1]} times. Top level.` : `Complete ${d.name} at full volume ${target} times${level ? ` for Level ${level + 1}` : ""}.`;
      return { id: d.id, name: d.name, group: d.group, how, target, have: Math.min(target, done.length), earned: level > 0, tier: LEVEL_TIER[level], icon: d.icon, on: d.on, level, levels: WORKOUT_LEVELS.length, ...(reached ? { earnedOn: reached } : {}) };
    }
    const have = Math.max(0, Math.min(d.target, f[d.on]));
    const earned = have >= d.target;
    const earnedOn = earned ? dayOf(d.on, d.target) : undefined;
    return { id: d.id, name: d.name, group: d.group, how: d.how, target: d.target, have, earned, tier: d.tier, icon: d.icon, on: d.on, ...(earnedOn ? { earnedOn } : {}), ...place(d) };
  });
}

// The next badge up the same ladder: the one that counts the same number and asks for more.
// null at the top of a ladder, and for a badge that is the only one of its kind.
export function nextRung(list: Achievement[], a: Achievement): Achievement | null {
  const above = list.filter((b) => b.on === a.on && b.target > a.target);
  return above.length ? above.reduce((best, b) => (b.target < best.target ? b : best)) : null;
}
export const onALadder = (list: Achievement[], a: Achievement) => list.some((b) => b.on === a.on && b.id !== a.id);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2026-12-01" as "Dec 1, 2026"
export function sayDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

// The title on the player card: the highest IQ Game level the athlete has cleared.
const TITLES: Record<(typeof LADDER)[number], string> = { rookie: "Rookie", "sixth-man": "Sixth Man", starter: "Starter", captain: "Captain", "all-star": "All-Star", coach: "Coach" };
export function titleFor(p: Progress): string {
  let title = "Tryout";
  for (const l of LADDER) {
    if ((p.quiz.stars[l] ?? 0) < 2) break;
    title = TITLES[l];
  }
  return title;
}

// The badge closest to being earned, by share done. null when every badge is earned.
export function nextUp(list: Achievement[]): Achievement | null {
  const open = list.filter((a) => !a.earned);
  return open.length ? open.reduce((best, a) => (a.have / a.target > best.have / best.target ? a : best)) : null;
}
export const TIER_NAMES: Record<Tier, string> = { 1: "Bronze", 2: "Silver", 3: "Gold", 4: "Platinum", 5: "Diamond" };
