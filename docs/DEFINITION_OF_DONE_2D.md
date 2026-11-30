# What "the 2D pilot is finished" means

Agreed with Coach T on 2026-11-29, after an outside review. This replaces the shorter list in
`IMPLEMENTATION_STATUS.md` as the target. 3D is not part of it.

Rules that do not change: everything stays in the browser (localStorage), nicknames only, no
accounts, no database, no paid services, nothing live without Coach T's yes.

## The list, in working order

| # | Item | Status |
| --- | --- | --- |
| 1 | All 171 terms reviewed against sources and Coach T's rulings | Done 2026-11-30. All nine batches closed. Screen Away added as a new term. |
| 2 | Lab grades reviewed by Coach T | Done 2026-11-29. Still to build from it: a teammate flashing to the middle against the Blitz. |
| 3 | Clock modes: Study, Rookie, Sixth Man, Starter, Captain, All-Star, Hall of Fame | Done. 5 on 5: 12, 10, 8, 6, 5, 5 seconds (sentence answers never go below 5). Lab shot clock: 30, 24, 14, 10, 6, 4. |
| 4 | Accuracy and decision time tracked separately | Done. Every answer is saved with its grade, the choice, the time, and whether it was a real attempt or a replay. |
| 5 | Mastery per concept: recognize, understand, apply, retain over time | One system, saved on its own, and since 2026-11-30 the only one: the IQ Game's "Terms learned" and its choice of terms read from it too. Learned means right twice and not missed last time. Mastered means right on four separate occasions over more than a week. It does not yet separate recognize, understand and apply. |
| 6 | Spaced repetition: bring back what an athlete is about to forget | Done for vocabulary. Film Room reads and lab decisions are now in Today's Training too: what was missed last time comes back first. Chalkboard 5 on 5 play reads are not scheduled yet. |
| 7 | Athlete dashboard: what I know, what I am forgetting, what I struggle with, what to do today | First version live at `/progress`, with a button that starts today's training. No rating number, no improvement chart, no nickname yet. |
| 8 | Side pick and roll lab (Ice / Down, reject) | Built and reviewed by Coach T on 2026-11-29: five looks, seven choices. |
| 9 | Pindown lab (trail, top lock, switch) | Not started |
| 10 | A cheap way to add a lab, so each new one is content, not new code | Done. The lab screen runs any lab described as data. |
| 11 | A page per concept with a link that can be shared | Built 2026-11-30. `/study/<id>` for every Study hall term: meaning, other names, diagram, the athlete's own record, related terms, plays it appears in, sources. |
| 12 | Related concepts and "learn this first" links | Partly. The registry has `related`. No prerequisites yet. |
| 13 | Common mistake analysis: which wrong answer, against which coverage | Not started. The data is being saved from today. |
| 14 | Placement test, so a new athlete starts at the right level | Not started |
| 15 | Court Vision exercises (find the open player, find the help) | Not started |
| 16 | Situational basketball (time, score, fouls) | Not started. Needs Coach T's content. |
| 17 | Progress export and import as a file, checked before it is read | Built 2026-11-30 on My progress. A loaded file is merged with what is on the device, never replaces it. Not yet tried on a real phone. |
| 18 | Tested on real phones | Partly. Coach T tests on his iPhone and has found five problems, all fixed. Browser tests now run at a phone size on every push. |

## Labs after the first three

One at a time, each reviewed by Coach T before it goes live: closeouts, low man, transition
(2 on 1, 3 on 2), zone offense, zone defense, off-ball screens, post doubles, press break,
spacing, rotations, late game, out of bounds. Depth before count.

## Adjustments made to the outside review

- The 2 to 3 second clock is for tap-the-court labs only. Nobody can read three sentences that fast.
- "Athlete profiles" means a nickname on the device. No real names.
- The outside review's scores were estimates made without seeing the code or the preview.
