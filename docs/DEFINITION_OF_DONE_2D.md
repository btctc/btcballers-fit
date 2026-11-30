# What "the 2D pilot is finished" means

Agreed with Coach T on 2026-11-29, after an outside review. This replaces the shorter list in
`IMPLEMENTATION_STATUS.md` as the target. 3D is not part of it.

Rules that do not change: everything stays in the browser (localStorage), nicknames only, no
accounts, no database, no paid services, nothing live without Coach T's yes.

## The list, in working order

| # | Item | Status |
| --- | --- | --- |
| 1 | All 171 terms reviewed against sources and Coach T's rulings | 140 reviewed, batches 1 to 7 closed. Screen Away added as a new term. 33 terms left. |
| 2 | Lab grades reviewed by Coach T | Done 2026-11-29. Still to build from it: a teammate flashing to the middle against the Blitz. |
| 3 | Clock modes: Study, Rookie 12s, Sixth Man 10s, Starter 8s, Captain 6s, All-Star 4s, Hall of Fame 3s | Built for 5 on 5. Sentence answers never go below 5 seconds, because they have to be read. In the lab too, at the full speeds (All-Star 4s, Hall of Fame 3s). |
| 4 | Accuracy and decision time tracked separately | Built. Every answer in the IQ Game, 5 on 5 and the lab is saved on the device, tagged with the concepts it tests. |
| 5 | Mastery per concept: recognize, understand, apply, retain over time | First version built. Mastered means right on four separate occasions over more than a week. It does not yet separate recognize, understand and apply. |
| 6 | Spaced repetition: bring back what an athlete is about to forget | Built. A concept comes back after 1, 3, 7, 14 and 30 days. A miss sends it back to the start. The games do not yet pick questions from what is due. |
| 7 | Athlete dashboard: what I know, what I am forgetting, what I struggle with, what to do today | First version built at `/progress`: answers, accuracy, read time, out of time, what to train today, what you know, what keeps beating you. No rating number, no improvement-over-time chart, no nickname yet. |
| 8 | Side pick and roll lab (Ice / Down, reject) | Not started |
| 9 | Pindown lab (trail, top lock, switch) | Not started |
| 10 | A cheap way to add a lab, so each new one is content, not new code | Not started. Do it while building 8 and 9. |
| 11 | A page per concept with a link that can be shared | Not started |
| 12 | Related concepts and "learn this first" links | Partly. The registry has `related`. No prerequisites yet. |
| 13 | Common mistake analysis: which wrong answer, against which coverage | Not started. The data is being saved from today. |
| 14 | Placement test, so a new athlete starts at the right level | Not started |
| 15 | Court Vision exercises (find the open player, find the help) | Not started |
| 16 | Situational basketball (time, score, fouls) | Not started. Needs Coach T's content. |
| 17 | Progress export and import as a file, checked before it is read | Not started |
| 18 | Tested on real phones | Not done. Everything so far is a simulated browser. |

## Labs after the first three

One at a time, each reviewed by Coach T before it goes live: closeouts, low man, transition
(2 on 1, 3 on 2), zone offense, zone defense, off-ball screens, post doubles, press break,
spacing, rotations, late game, out of bounds. Depth before count.

## Adjustments made to the outside review

- The 2 to 3 second clock is for tap-the-court labs only. Nobody can read three sentences that fast.
- "Athlete profiles" means a nickname on the device. No real names.
- The outside review's scores were estimates made without seeing the code or the preview.
