# Achievements: draft for Coach T

**Status: Draft. Coach review required.** Coach T asked for a draft on 2026-11-30. Nothing here is Coach-approved yet. The list lives in `src/lib/achievements.ts` and is one line per badge, so any name or number below is a one-line change.

## The rules the draft follows

1. A badge is worked out from the athlete's own record every time it is shown. Nothing extra is saved, so a badge cannot be out of step with the record. Fix a wrong total and the badge goes away with it.
2. Nothing is given for opening the app, for time in the app, or for days in a row.
3. Shooting bars are fixed numbers. Lowering the daily goal earns nothing.
4. Shooting follows Coach T's order: free throws and mid-range before threes. Layups and floaters never count toward the three-point line.
5. No badge is tied to the "How did it feel?" check-in. A check-in is only honest if nothing rides on it.
6. Makes are self-reported. A badge is only as honest as the athlete's log. That is true of the shot tracker as a whole.

## The 18 badges

### Shooting
| Badge | How it is earned | Why |
|---|---|---|
| First Bucket | Log your first makes | Gets the habit started |
| 250 Day | 250 makes in one day | Well past the 150 starting daily goal, so it is a real big day |
| Ten Big Days | 250 or more in a day, on 10 different days | Rewards showing up to shoot, without a streak to protect |
| 1,000 Makes | 1,000 makes in all | Volume |
| 10,000 Makes | 10,000 makes in all | Volume |
| Charity Stripe | 500 free throws made | Free throws first |
| Mid-Range Game | 1,000 mid-range makes | Mid-range before threes |
| Finisher | 500 layups, rim finishes and floaters | Finishing gets its own badge because it does not count toward the line |
| Earned the Line | 5,000 mid-range and free throw makes | Coach T's rule for unlocking threes |

### Knowledge
| Badge | How it is earned | Why |
|---|---|---|
| Knows the Language | 25 terms learned | A term is learned after two right answers and a pass on review |
| Walking Playbook | 100 terms learned | |
| It Stuck | 10 terms mastered | Mastered means still right weeks apart |
| Made the Team | Clear the Rookie level of the IQ Game | |
| Top of the Depth Chart | Clear all six levels, Rookie to Coach | |
| Perfect Run | Three stars on all six levels | |

### Reads
| Badge | How it is earned | Why |
|---|---|---|
| Film Study | 25 Film Room reads right | |
| Sees the Floor | 100 right decisions in the Film Room, the Lab or 5 on 5 | Term questions do not count here. Only reads on the court. |
| Beats the Coverage | 10 Lab coverages solved | |

## The title on the player card

The highest IQ Game level cleared, in order: Tryout (none yet), Rookie, Sixth Man, Starter, Captain, All-Star, Coach. A skipped level stops the climb.

## Term check

Only one badge name is basketball slang that is not already in the Study hall: **Charity Stripe**, the free throw line. Two sources agree (Merriam-Webster, Dictionary.com). The level names are the ones the IQ Game already uses. "Coverage" and "read" are used the way the Lab and Film Room use them. No badge is named after a team or a player.

## Judgment calls for Coach T

1. **The numbers.** 250 for a big day, 500 free throws, 1,000 mid-range, 10 big days, 25 and 100 terms. Raise or lower any of them.
2. **"Tryout"** as the title before Rookie is cleared. Say if you want a different word.
3. **No threes badge.** Earning the line is the badge. A separate badge for three-point makes could pull athletes toward threes early, so the draft leaves it out.
4. **No streak badge.** Left out on purpose. "Ten Big Days" counts total days, so a missed day costs nothing.
5. **No check-in badge.** Left out on purpose (rule 5).
6. **Names.** "It Stuck", "Sees the Floor", "Walking Playbook" and "Knows the Language" are plain names I made up. Swap in your own.

## Update, 2026-11-30 evening: a collection, with real badges

Status: Draft. Coach review required.

What changed:
- The collection moved to My progress. My Player shows the earned ones and links to the rest.
- Every badge is now a drawn insignia. Each family has its own shape: a round medal for Shooting, a shield for Knowledge, a hexagon for Reads.
- Every badge has a tier that sets its metal: Bronze, Silver, Gold, Diamond.
- The edge of a badge that is not earned yet lights up as the athlete gets closer.
- "Next badge" names the one closest to being earned and how many to go.
- A badge says New the first time it is seen after being earned.
- Three more total-makes badges, because an athlete is already past 10,000: 25,000 (Gold), 50,000 (Diamond), 100,000 (Diamond). That makes 21.

How a new badge is added: one line in `src/lib/achievements.ts` (name, family, how to earn it, the number, the tier, the picture). Badges are worked out from the athlete's record every time, so an athlete who has already done the work gets a new badge the moment it ships.

Open for Coach T:
1. The message with the badge direction named five badge families but the list did not come through. The app has three today. Send the five names and what goes in each.
2. Tiers are Claude's call. Check that the right ones are Gold and Diamond.
