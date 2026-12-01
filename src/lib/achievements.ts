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
import { career, longestStreak, roadTo3, totalsByDay, dayTotal, UNLOCK_AT } from "@/lib/shots";
import { counts, succeeded } from "@/lib/training";

export type Group = "Shooting" | "Consistency" | "Knowledge" | "Reads";
export const GROUPS: Group[] = ["Shooting", "Consistency", "Knowledge", "Reads"];
// A tier is how hard the badge is: 1 bronze, 2 silver, 3 gold, 4 platinum, 5 diamond. It sets
// the metal and how much detail the badge carries. An icon is the picture on it, drawn in
// BadgeIcon. Tiers are not the Rookie-to-Coach learning ranks. Those stay their own thing.
export type Tier = 1 | 2 | 3 | 4 | 5;
// The shape of a badge says which family it belongs to, so it never depends on color alone.
export type Family = "medal" | "shield" | "hex" | "diamond" | "medallion" | "crest";
export const FAMILY_OF: Record<Group, Family> = { Shooting: "medal", Consistency: "diamond", Knowledge: "shield", Reads: "hex" };
export type Icon = "ball" | "flame" | "calendar" | "stack" | "line" | "elbow" | "rim" | "arc" | "floater" | "midrange" | "general" | "defense" | "vision" | "react" | "separation" | "standard" | "journey" | "complete" | "crown" | "book" | "playbook" | "lock" | "jersey" | "ladder" | "star" | "film" | "eye" | "shield";
export type Achievement = { id: string; name: string; group: Group; how: string; target: number; have: number; earned: boolean; tier: Tier; icon: Icon };

// The IQ Game ladder, bottom to top. Three stars on a level is a clean run.
export const LADDER = ["rookie", "sixth-man", "starter", "captain", "all-star", "coach"] as const;
export const BIG_DAY = 250; // makes in one day. Well past the 150 starting daily goal, so it is a real big day.

type Def = { id: string; name: string; group: Group; how: string; target: number; have: (f: Facts) => number; tier: Tier; icon: Icon };
type Facts = {
  total: number; ft: number; mid: number; finish: number; road: number; floater: number; three: number; streak: number; days: number;
  bigDays: number; bestDay: number;
  learned: number; mastered: number; cleared: number; perfect: number;
  film: number; court: number; labsSolved: number;
};

export function factsFrom(p: Progress): Facts {
  const c = career(p.shots);
  const days = Object.values(totalsByDay(p.shots)).map(dayTotal);
  const concepts = Object.values(p.mastery.concepts);
  const right = p.reads.filter((r) => counts(r) && succeeded(r)); // a replay or an unreviewed play never earns a badge
  return {
    total: c.total, ft: c.ft, mid: c.mid, finish: c.rim + c.floater, road: roadTo3(p.shots), floater: c.floater, three: c.three, streak: longestStreak(p.shots), days: days.filter((d) => d > 0).length,
    bigDays: days.filter((d) => d >= BIG_DAY).length, bestDay: Math.max(0, ...days),
    learned: concepts.filter(isLearned).length, mastered: concepts.filter((s) => s.box >= MASTERED_BOX).length,
    cleared: LADDER.filter((l) => (p.quiz.stars[l] ?? 0) >= 2).length, perfect: LADDER.filter((l) => (p.quiz.stars[l] ?? 0) >= 3).length,
    film: right.filter((r) => r.game === "film").length, court: right.filter((r) => r.game !== "iq").length,
    labsSolved: Object.values(p.labs).reduce((n, list) => n + list.length, 0),
  };
}

const n = (x: number) => x.toLocaleString("en-US");
export const DEFS: Def[] = [
  // ---- Shooting ----
  { id: "first-bucket", name: "First Bucket", group: "Shooting", how: "Track your first makes.", target: 1, have: (f) => f.total, tier: 1, icon: "ball" },
  // the career ladder. Coach T, 2026-11-30: enough rungs that there is always a next one.
  { id: "makes-1k", name: "1,000 Makes", group: "Shooting", how: "Make 1,000 shots in all.", target: 1000, have: (f) => f.total, tier: 1, icon: "stack" },
  { id: "makes-2-5k", name: "2,500 Makes", group: "Shooting", how: "Make 2,500 shots in all.", target: 2500, have: (f) => f.total, tier: 1, icon: "stack" },
  { id: "makes-5k", name: "5,000 Makes", group: "Shooting", how: "Make 5,000 shots in all.", target: 5000, have: (f) => f.total, tier: 2, icon: "stack" },
  { id: "makes-10k", name: "10,000 Makes", group: "Shooting", how: "Make 10,000 shots in all.", target: 10_000, have: (f) => f.total, tier: 2, icon: "stack" },
  { id: "makes-25k", name: "25,000 Makes", group: "Shooting", how: "Make 25,000 shots in all.", target: 25_000, have: (f) => f.total, tier: 3, icon: "stack" },
  { id: "makes-50k", name: "50,000 Makes", group: "Shooting", how: "Make 50,000 shots in all.", target: 50_000, have: (f) => f.total, tier: 3, icon: "stack" },
  { id: "makes-100k", name: "100,000 Makes", group: "Shooting", how: "Make 100,000 shots in all.", target: 100_000, have: (f) => f.total, tier: 4, icon: "stack" },
  { id: "makes-250k", name: "250,000 Makes", group: "Shooting", how: "Make 250,000 shots in all.", target: 250_000, have: (f) => f.total, tier: 5, icon: "stack" },
  // big days
  { id: "big-day", name: `${BIG_DAY} Day`, group: "Shooting", how: `Make ${BIG_DAY} shots in one day.`, target: BIG_DAY, have: (f) => f.bestDay, tier: 1, icon: "flame" },
  { id: "day-500", name: "500 Day", group: "Shooting", how: "Make 500 shots in one day.", target: 500, have: (f) => f.bestDay, tier: 3, icon: "flame" },
  { id: "big-days-10", name: "Ten Big Days", group: "Shooting", how: `Make ${BIG_DAY} or more in a day, 10 different days.`, target: 10, have: (f) => f.bigDays, tier: 2, icon: "calendar" },
  { id: "big-days-50", name: "Fifty Big Days", group: "Shooting", how: `Make ${BIG_DAY} or more in a day, 50 different days.`, target: 50, have: (f) => f.bigDays, tier: 4, icon: "calendar" },
  // each kind of shot has its own ladder
  { id: "charity-stripe", name: "Charity Stripe", group: "Shooting", how: "Make 500 free throws.", target: 500, have: (f) => f.ft, tier: 1, icon: "line" },
  { id: "ft-2-5k", name: "2,500 Free Throws", group: "Shooting", how: "Make 2,500 free throws.", target: 2500, have: (f) => f.ft, tier: 2, icon: "line" },
  { id: "ft-10k", name: "10,000 Free Throws", group: "Shooting", how: "Make 10,000 free throws.", target: 10_000, have: (f) => f.ft, tier: 4, icon: "line" },
  { id: "mid-range-1k", name: "1,000 Mid-Range", group: "Shooting", how: "Make 1,000 mid-range shots.", target: 1000, have: (f) => f.mid, tier: 1, icon: "midrange" },
  { id: "mid-5k", name: "5,000 Mid-Range", group: "Shooting", how: "Make 5,000 mid-range shots.", target: 5000, have: (f) => f.mid, tier: 3, icon: "midrange" },
  { id: "mid-10k", name: "10,000 Mid-Range", group: "Shooting", how: "Make 10,000 mid-range shots.", target: 10_000, have: (f) => f.mid, tier: 4, icon: "midrange" },
  { id: "finisher", name: "500 Finishes", group: "Shooting", how: "Make 500 layups, rim finishes and floaters.", target: 500, have: (f) => f.finish, tier: 1, icon: "rim" },
  { id: "finish-2-5k", name: "2,500 Finishes", group: "Shooting", how: "Make 2,500 layups, rim finishes and floaters.", target: 2500, have: (f) => f.finish, tier: 2, icon: "rim" },
  { id: "finish-10k", name: "10,000 Finishes", group: "Shooting", how: "Make 10,000 layups, rim finishes and floaters.", target: 10_000, have: (f) => f.finish, tier: 4, icon: "rim" },
  { id: "floater-500", name: "500 Floaters", group: "Shooting", how: "Make 500 floaters.", target: 500, have: (f) => f.floater, tier: 2, icon: "floater" },
  { id: "earned-the-line", name: "Earned the Line", group: "Shooting", how: `Make ${n(UNLOCK_AT)} mid-range shots and free throws to unlock threes.`, target: UNLOCK_AT, have: (f) => f.road, tier: 3, icon: "arc" },
  // threes only count once the line is earned, because they cannot be logged before that
  { id: "three-500", name: "500 Threes", group: "Shooting", how: "Make 500 three-pointers.", target: 500, have: (f) => f.three, tier: 2, icon: "arc" },
  { id: "three-2-5k", name: "2,500 Threes", group: "Shooting", how: "Make 2,500 three-pointers.", target: 2500, have: (f) => f.three, tier: 3, icon: "arc" },
  { id: "three-10k", name: "10,000 Threes", group: "Shooting", how: "Make 10,000 three-pointers.", target: 10_000, have: (f) => f.three, tier: 5, icon: "arc" },
  // ---- Consistency ----
  // Coach T, 2026-11-30: a days in a row badge. The longest run ever counts.
  { id: "streak-3", name: "3 Days in a Row", group: "Consistency", how: "Track makes 3 days in a row.", target: 3, have: (f) => f.streak, tier: 1, icon: "standard" },
  { id: "streak-7", name: "7 Days in a Row", group: "Consistency", how: "Track makes 7 days in a row.", target: 7, have: (f) => f.streak, tier: 1, icon: "standard" },
  { id: "streak-14", name: "14 Days in a Row", group: "Consistency", how: "Track makes 14 days in a row.", target: 14, have: (f) => f.streak, tier: 2, icon: "standard" },
  { id: "streak-30", name: "30 Days in a Row", group: "Consistency", how: "Track makes 30 days in a row.", target: 30, have: (f) => f.streak, tier: 3, icon: "standard" },
  { id: "streak-60", name: "60 Days in a Row", group: "Consistency", how: "Track makes 60 days in a row.", target: 60, have: (f) => f.streak, tier: 4, icon: "standard" },
  { id: "streak-100", name: "100 Days in a Row", group: "Consistency", how: "Track makes 100 days in a row.", target: 100, have: (f) => f.streak, tier: 5, icon: "standard" },
  { id: "days-25", name: "25 Days of Work", group: "Consistency", how: "Track makes on 25 different days. They do not have to be in a row.", target: 25, have: (f) => f.days, tier: 1, icon: "journey" },
  { id: "days-100", name: "100 Days of Work", group: "Consistency", how: "Track makes on 100 different days. They do not have to be in a row.", target: 100, have: (f) => f.days, tier: 3, icon: "journey" },
  { id: "days-365", name: "365 Days of Work", group: "Consistency", how: "Track makes on 365 different days. They do not have to be in a row.", target: 365, have: (f) => f.days, tier: 5, icon: "journey" },
  // ---- Knowledge ----
  { id: "terms-25", name: "Knows the Language", group: "Knowledge", how: "Learn 25 terms.", target: 25, have: (f) => f.learned, tier: 1, icon: "book" },
  { id: "terms-100", name: "Walking Playbook", group: "Knowledge", how: "Learn 100 terms.", target: 100, have: (f) => f.learned, tier: 3, icon: "playbook" },
  { id: "mastered-10", name: "It Stuck", group: "Knowledge", how: "Master 10 terms. A term is mastered when you keep getting it right weeks apart.", target: 10, have: (f) => f.mastered, tier: 2, icon: "lock" },
  { id: "made-the-team", name: "Made the Team", group: "Knowledge", how: "Clear the Rookie level of the IQ Game.", target: 1, have: (f) => f.cleared, tier: 1, icon: "jersey" },
  { id: "depth-chart", name: "Top of the Depth Chart", group: "Knowledge", how: "Clear all six levels of the IQ Game, Rookie to Coach.", target: LADDER.length, have: (f) => f.cleared, tier: 3, icon: "ladder" },
  { id: "clean-sheet", name: "Perfect Run", group: "Knowledge", how: "Earn three stars on all six levels of the IQ Game.", target: LADDER.length, have: (f) => f.perfect, tier: 4, icon: "star" },
  // ---- Reads ----
  { id: "film-25", name: "Film Study", group: "Reads", how: "Get 25 Film Room reads right.", target: 25, have: (f) => f.film, tier: 1, icon: "film" },
  { id: "reads-100", name: "Sees the Floor", group: "Reads", how: "Make 100 right decisions on the court, in the Film Room, the Lab or 5 on 5.", target: 100, have: (f) => f.court, tier: 3, icon: "eye" },
  { id: "coverage-10", name: "Beats the Coverage", group: "Reads", how: "Solve 10 coverages in the Lab.", target: 10, have: (f) => f.labsSolved, tier: 2, icon: "shield" },
];

export function achievements(p: Progress): Achievement[] {
  const f = factsFrom(p);
  return DEFS.map((d) => {
    const have = Math.max(0, Math.min(d.target, d.have(f)));
    return { id: d.id, name: d.name, group: d.group, how: d.how, target: d.target, have, earned: have >= d.target, tier: d.tier, icon: d.icon };
  });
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
