# Implementation status

Updated: 2026-11-29. Production is untouched at `5fd9bc0` on `main`.

## 2026-12-02: share pictures, step 1 (player card and badges)

Not committed by Claude. Files: `src/components/ShareCard.tsx` (new), `src/components/ShareSheet.tsx` (new), `src/lib/sharePicture.ts` (new), `src/components/PlayerHub.tsx`, `src/components/TrophyCase.tsx`, `src/components/Workouts.tsx`, `src/app/globals.css`, `tests/share.test.ts` (new), `e2e/share.e2e.ts` (new). STATUS: the two card designs were approved by Coach T on 2026-12-02 from review sheets ("go").

- An athlete can share their player card, or any badge they earned, as a picture. Post is 1080 x 1350. Story is 1080 x 1920.
- Where: "Share my card" under the player card, "Share" on every earned badge, and "Share" beside a new badge on the workout summary. A quiet button, never a pop-up.
- The picture is made on the device (SVG drawn to a canvas, saved as PNG). Share hands it to the phone's own share sheet where the browser has one. Save picture downloads the file. Nothing is sent to us and nothing counts shares.
- On every picture: the BTC Ballers logo, BTC Ballers IQ and btcballers.training.
- Never on a picture: a real name, a photo, anything from the feelings check-in, attempts or percentages, or the team logo an athlete uploaded (Coach T: we cannot check who owns it or what it shows).
- With no badges picked for the card, the picture shows the athlete's three hardest earned badges.
- The line "Earn it to wear it." was on the review sheet and is not used (Coach T: badge gear is for later).
- Not built yet: a card for a 3-star level, a card for a finished workout, and the shooting card (shot mix and makes over 30 days).
- Weak: the phone share sheet is not tested here. The emulated browser has none, so only Save picture is tested. In-app browsers (Instagram, Facebook) may block both. A workout is still one tap on trust, and the picture never says verified.

## 2026-12-02: the share picture says btcballers.training

Not committed by Claude. Files: `public/og-iq.png` (new), `public/og-quiz.png`, the eight pages that name the share picture, `docs/MEDIA_INVENTORY.md`.

- The share picture now prints btcballers.training. It used to print btcballers.fit/playbook. Nothing else on the picture changed.
- The picture has a new file name, og-iq.png, so apps that saved the old picture fetch the new one. og-quiz.png holds the same new picture so an old link never loads a missing file.
- Cannot be fixed from here: a preview already sitting in someone's messages stays as it was sent.

## 2026-12-02: the install link's picture, and "You" in the lab

Not committed by Claude. Files: `src/app/install/page.tsx`, `src/components/CourtFace.tsx` (new), `src/components/PnrLab.tsx`, `e2e/lab.e2e.ts`.

- A shared install link now shows the "How well do you know the game?" picture, as a large card. It used to show the app icon. The page still opens on the install steps.
- In the Pick and Roll Lab, "You" is drawn as the athlete's own player, the same face the shooting workouts use. The words on the page still call the ballhandler 1 where they did before.

## 2026-12-02: the badge artwork

Not committed by Claude. Files: `src/components/BadgeIcon.tsx`, `src/lib/achievements.ts`, `src/components/TrophyCase.tsx`, `src/components/PlayerCard.tsx`, `src/components/PlayerHub.tsx`, `src/components/ShotTracker.tsx`, `tests/badgeArt.test.ts` (new). STATUS: the look was approved by Coach T on 2026-12-02 from three review sheets ("much better ... lets go forward"). The badge numbers and tiers are still Draft.

- Coach T: the badges looked generic. 49 badges shared 21 pictures, the faces went brown and the whole badge glowed.
- **Struck metal, dark enamel.** One light from the top left on every badge. The picture is raised out of the face when earned and cut into it when locked. No blur or glow filters anywhere.
- **Each metal has its own rim**, so it reads without color: bronze is brushed, silver has one groove, gold is beaded, platinum is cut all round with four studs, diamond has stones all round.
- **The athlete's color** is one line of enamel and their number, on a metal nameplate set into the rim. A color too dark for the enamel is lifted until it can be seen (3 to 1).
- **Locked is gunmetal.** No number, no color, no laurel.
- **Laurels and crowns are only for the hardest badges.** Diamond badges wear both (4). A platinum badge at the top of its ladder wears the laurel (5), and so does a workout at Level VI.
- **Each shooting workout has its own picture and number**, and wears its level at the top, I to VI. BTC Ballers 150 carries the BTC Ballers logo and an orange 150. Game Action 100 is a hundred underlined twice, Coach T's call.
- **Earned the Line** has its own picture: the three-point line with an open lock.
- Two badges on one ladder in the same metal (1,000 and 2,500 Makes) are told apart by a small pip.
- Tests: no two of the 49 are drawn the same, earned or locked. Honors only at platinum and diamond. Workout levels I to VI. A locked badge carries nothing of the athlete. Nothing blurs or glows.
- All original. No badge rules, names or thresholds changed.
- Not built yet: tap a badge to see it large, saving a badge as a picture, trophy case layout changes.
- Weak: the laurel makes a badge's body smaller. A black jersey shows as gray. Not viewed on a real phone.

## 2026-12-02: backup and merge integrity, from the Codex review of 875816f

Not committed by Claude. Files: `src/lib/training.ts`, `src/lib/backup.ts`, `src/components/ProgressBackup.tsx`, `tests/lifetime.test.ts`, `e2e/player.e2e.ts`.

- **A. Lifetime counts across devices.** Each device now keeps its own line of right reads, and the total is the lines added up. A merge takes the larger number on each line. Codex's example (100 shared, 40 more on a phone, 30 more on a laptop) now comes to 170 in either direction. One count for the whole athlete came to 140. The first version's single count becomes a "shared" line. Each device's line is named by a random id made on that device (`btc-origin-v1`). It is not the athlete and not the phone, and it goes nowhere but the athlete's own backup file.
- **C. A backup is read back before it is handed over.** If the file would not load, it is not downloaded and the screen says so.
- **C. Loading a backup is all or nothing.** A browser saves each part on its own. Every old value is remembered first, and if any one write fails they are all put back.
- **B is not in this change.** Folded days that disagree still keep the fuller copy and say so. The plan is to tag each make with the device it was tapped on, so a merge is exact and nobody is asked to settle anything. That waits until before a wider rollout.

## 2026-12-02: labels, contrast and check-in words

Not committed by Claude. Files: `src/app/globals.css`, `src/components/ShotTracker.tsx`, `e2e/shots.e2e.ts`.

- **Labels show the color they were written in.** A rule in the stylesheet made every label gray no matter what it asked for. About a hundred labels written orange showed gray, and the label on the white player card was gray on white. The gray is now only the color a label has when it asks for none. Coach T left the color to Claude: orange, the way they were written, which matches the brand.
- **Check-in words.** Each word is now as large as its box allows, up to 12px, and never smaller than it was. On a 393-wide phone 17 of the 30 are 12px (they were 10.9px). The three longest (embarrassed, mischievous, overwhelmed) are still 9.3px. Making those 12px needs four faces across, which pushes the 30 faces past one screen on a small phone, and Coach T's rule is all 30 on one screen.

## 2026-12-02: storage limits (Codex finding 10)

Not committed by Claude. Files: `src/lib/shots.ts`, `src/lib/backup.ts`, `src/components/ProgressBackup.tsx`, `src/components/ShotTracker.tsx`, `tests/fold.test.ts` (new), `e2e/shots.e2e.ts`.

**What was measured first.** Each tap is one entry of about 82 bytes. At about 19,000 entries the backup file passed the 2 MB the app would load, so it could be saved and never loaded again. At the 60,000 limit one player is 4.9 MB, about all the storage a browser gives the whole site. A merge past the limit kept the oldest entries and dropped the newest without a word (10 of 50 kept in the test).

**What changed.**

- **Old makes are folded.** Once a record is over 1,500 entries, entries older than 90 days become one entry per day and kind of shot, holding their sum. It happens when the record is saved. Every total, streak, badge, earned date and calendar day is worked out per day, so none of them change. A shooting workout's own entries and their corrections are never folded, so workout history and Undo are untouched. The last 90 days stay tap by tap.
- **A folded entry carries a count and a fingerprint** of the entries it stands for. When two copies are merged, a folded day is taken whole from one copy: the same one when the fingerprints match, otherwise the copy that stands for more entries. Adding them would count every make twice.
- **A merge that would go over a limit is refused.** Nothing on the device changes and the screen says so. It no longer cuts the list.
- **The backup screen says what a merge decided:** old days where the two copies did not match, and check-ins left out because a day holds 6.
- **Quick Track says so when the record is full.** It used to do nothing.
- **The backup size the app will load went from 2 MB to 4 MB.**

**Known limit, stated plainly.** If two devices each added makes to the same day, and that day was folded on one of them before they were ever merged, the fuller copy of that day is kept and the other's extra makes for that day are not added. The screen reports it. Before folding existed, that one case merged exactly.

## 2026-12-02: read badges are for life (Codex finding 8), and the screen marker (finding 9)

Not committed by Claude. Files: `src/lib/training.ts`, `src/lib/backup.ts`, `src/lib/achievements.ts`, `src/lib/workouts.ts`, `src/components/MyBadges.tsx`, `tests/lifetime.test.ts` (new), `tests/workouts.test.ts`, `e2e/player.e2e.ts`.

**Finding 8.** The answer history is cut at 1,500 so storage never fills. Film Study and Sees the Floor counted right reads from that history, so an athlete who kept training could lose a badge they had earned.

- A lifetime count of right reads is now kept on its own (`btc-read-tally-v1`): Film Room reads, and reads anywhere on the court. It is counted before the history is cut and it never goes down.
- The day a count first reached a badge's number is written down that day, so the earned date outlives the history too.
- An athlete who was training before this starts from what their history shows today. Reads already cut before today cannot be brought back.
- The counts go into the backup file. On a merge the larger count wins and nothing is counted twice. An old backup with no counts is counted from its own reads before the merge trims them.
- "Start over on this device" clears the counts along with the reads. That is the athlete's own choice.
- The 1,500 limit itself is unchanged.
- Found while testing: the badge list on My progress did not refresh after Start over or a loaded backup until the page was reloaded. It now refreshes when the saved reads change. File: `src/components/MyBadges.tsx`.

**Finding 9.** Game Action 100 now lists "a chair or cone to stand in as the screen" in what the athlete needs. A test makes sure any workout that draws a screen says so. STATUS: Draft wording, Coach T has not read it.

## 2026-12-02: workout integrity, from the Codex review of 7385a26

Not committed by Claude. Files: `src/lib/workouts.ts`, `src/lib/shots.ts`, `src/components/Workouts.tsx`, `src/components/ShotTracker.tsx`, `tests/workouts.test.ts`, `e2e/shots.e2e.ts`. No basketball content changed.

| Finding | What changed |
|---|---|
| 1. A full workout must go in whole | Every kind of shot has to be added in full, or nothing is added and the workout is not recorded. The same holds for a part of a workout. |
| 2. A stronger save check | `workoutIsWhole` checks the record and every entry it should have: id, day, kind of shot and number. The screen only says it worked when that passes. |
| 3. Undo must be whole | If any correction cannot go in whole, nothing changes, the workout still counts, and the screen says why. |
| 4. History is kept as it was | Each finished workout now stores its split by kind of shot, whether it was the three-point version, and the workout's version number. Workouts saved earlier tonight have none of these and still read fine. |
| 5. Repeat protection on Already tracked | It asks the same one question as the main button when the workout was finished in the last 10 minutes. |
| 6. Another day is said out loud | When the day showing is not today, a line at the button reads "This goes on Yesterday, not today." |
| 7. Check-in after every workout | Already true. No change. |

- Also fixed, found while reviewing: a seventh check-in in one day did nothing and said nothing. It now says the day is full.
- Findings 8 (badges lost at the 1,500-read cap), 9 (naming the screen marker in the equipment line) and 10 (storage limits that cut silently on a merge) are not in this change. 8 and 9 wait on Coach T. 10 gets a written review first.

## 2026-12-02: fixes from Coach T's phone

Not committed by Claude. Files: `src/components/Workouts.tsx`, `src/components/CourtStage.tsx`, `src/components/Avatar.tsx`, `src/lib/workouts.ts`, `tests/workouts.test.ts`, `e2e/shots.e2e.ts`, `docs/reviews/SHOOTING_WORKOUTS.md`.

- **The shaking while scrolling.** The line above the court grew to two lines for a long name ("8. Screen the screener"), which moved the list, which changed the action, which shrank the line again. That line is now always one line high. The action is picked from where the list is on every scroll, and only changes once the next action is well inside the reading line.
- **More than one box lit.** A tapped box kept its hover outline on a phone. The hover outline is gone. Only the action that is playing is outlined.
- **The shooter is the athlete's own player face**, with a ring in their jersey color, in place of the orange numbered circle. `CourtStage` gained an optional `faces` prop for this and draws every play exactly as before without it.
- **BTC Ballers 150, part 3** says "Catch and shoot from mid-range" (it said set shots).
- **Pass and relocate:** the shooter starts in one slot with the ball, the passer is in the other slot, and the shooter relocates to the wing on their own side.
- **Flare screen:** the screen and the catch are out and a little higher.

## 2026-12-02: a clear court, and the line of the day in the athlete's color

Not committed by Claude. Files: `src/components/Workouts.tsx`, `src/components/TrainToday.tsx`, `e2e/shots.e2e.ts`.

- Coach T: the court was too busy. Now it shows one action at a time and nothing else. No numbers sit on the court.
- Tap an action in the list to watch it. It plays over and over, from both sides when it has two.
- The court stays at the top of the screen while the list scrolls, and the action in the middle of the screen plays. A tap wins until the page is scrolled again.
- The name of the action showing is written above the court.
- The cards still play the whole workout through, on a clear court.
- The line of the day has quotation marks, is in italics, and the bar beside it is the main color of the athlete's player card (moved to the nearest shade that can be seen on black, if it has to be).

## 2026-12-02: the two rebounder workouts (build 3 of 3), and a line of the day

Not committed by Claude. Review document: `docs/reviews/SHOOTING_WORKOUTS.md`. STATUS: Coach review required.

Files: `src/lib/workouts.ts`, `src/components/Workouts.tsx`, `src/lib/achievements.ts`, `src/lib/dailyQuote.ts` (new), `src/components/TrainToday.tsx`, `tests/workouts.test.ts`, `tests/dailyQuote.test.ts` (new), `e2e/shots.e2e.ts`, `e2e/player.e2e.ts`, `docs/reviews/SHOOTING_WORKOUTS.md`.

- With rebounder now has Five-Spot 50 and Game Action 100, with Coach T's numbers, his half numbers and his description of every action. Each plays from both sides. The rebounder is on the court, marked P.
- Each has a Mid-range and a Threes version. Threes is locked until the athlete has Earned the Line, and those makes count as threes.
- The drag screen and the flare screen show the screen. Screen the screener shows the shooter setting the back screen.
- Two more workout badges, same six levels. The badge count is 49, so two badge-count lines in the browser tests were changed in the open.
- Today shows one line a day under "Today's training". 76 lines: the 17 Coach T picked from his list, the 12 of his own from the website, and 47 written for the app in the same spirit (Draft, he has not read those yet). No names are shown. Every line is used once before any repeats.

## 2026-12-02: tap a spot to watch it again

Not committed by Claude. Built on top of the shooting workouts commit. Files: `src/components/Workouts.tsx`, `e2e/shots.e2e.ts`.

- Coach T: people will expect to tap a spot or a number and see it replay. Now every number on the court and every part in the list is a button. Tapping one plays that part from its first rep and carries on from there.
- A line under the court says "Tap a number to watch that part again."
- The numbers on the court have a finger-sized place to tap around them.
- My progress heading (Coach T, same night): it now says what the progress is for. "Tc's IQ progress." with IQ in orange, or "My IQ progress." before there is a nickname. Files: `src/components/ProgressBoard.tsx`, `e2e/player.e2e.ts` (two heading lines changed in the open).

## 2026-12-01: shooting workouts, the two Solo ones (build 2 of 3)

Not committed by Claude. Built on top of `206f96c`. Review document: `docs/reviews/SHOOTING_WORKOUTS.md`. STATUS: Coach review required.

Files: `src/lib/workouts.ts` (new), `src/components/Workouts.tsx` (new), `tests/workouts.test.ts` (new), `src/lib/shots.ts`, `src/lib/achievements.ts`, `src/components/ShotTracker.tsx`, `src/components/TrophyCase.tsx`, `src/components/BadgeIcon.tsx`, `e2e/shots.e2e.ts`, `e2e/player.e2e.ts`.

- Shots has a Suggested shooting workouts section: Solo or With rebounder, a card per workout, half or full, the workout drawn on the court, and one button: "Complete Workout · +150 Makes".
- Solo workouts: Pull-Up 50 and BTC Ballers 150, with Coach T's numbers. Coach T ruled the same night: Pull-Up 50 goes baseline, wing, free throw line, wing, baseline and shows both ways with no left or right. BTC Ballers 150 is named with the logo and an orange 150, and part 5 is a reverse pivot.
- Every workout is animated on the court the plays use: one rep at a time, in order, with the part being shown outlined in the list. Motion turned off holds it still. With rebounder says it is still being drawn up.
- One tap adds the makes as ordinary entries in the shot record. Daily makes, the goal, career, shot mix, the calendar, Road to Threes and badges all read that record, so they update on their own.
- A part of a workout adds only the makes typed in. "Already tracked" counts the workout and adds nothing. Undo uses correction entries.
- A finished workout has a permanent id and its entries are named from it. A double tap or a backup loaded twice is one workout.
- The check-in opens after every recorded workout. The makes are saved first. Its Cancel button reads "Not now" there. When it closes the page returns to a summary built from the saved record.
- Two new badges, one per workout, six levels each: 5, 10, 20, 50, 100, 150 full completions. Half volume and parts do not count. The badge count is now 47, so two badge-count lines in the browser tests were changed in the open.
- The shot record gained an optional `workouts` list. A record with no workouts is saved exactly as before.
- Not done: the two rebounder workouts, three-point versions (only the rebounder workouts have them).

## 2026-12-01: earned badges look earned and carry the athlete's mark (build 1 of 3)

Not committed by Claude. Built on top of `54f08da`. Files: `src/components/BadgeIcon.tsx`, `src/lib/useNickname.ts`, `src/components/TrophyCase.tsx`, `src/components/PlayerCard.tsx`, `src/components/PlayerHub.tsx`, `e2e/player.e2e.ts`.

- Coach T asked for badges that stand out and feel earned. He showed a video game's badges as the bar. Nothing was copied from them. The art is still ours.
- An earned badge now has a solid metal picture with a shadow, a shine across the top, a glow in its metal, a face lit in the athlete's jersey color, and their jersey number on a plate at the bottom.
- A locked or in-progress badge is unchanged, so the difference is plain.
- The small badges (Shots bar, the compact card) get the bolder picture and glow but no number plate. It would be too small to read.
- Badges in the collection are one size larger.
- No badge rules, names or thresholds changed. Still concept art until Coach T approves it.
- Next, by Coach T's order: build 2 is the workout engine with the two Solo workouts, build 3 is the two rebounder workouts. Rulings so far: one badge per workout that levels up at 5, 10, 20, 50, 100, 150 completions. Half volume adds its makes but is not a completion. Half of Game Action 100 is five-spot 11 and jab step 4 (2 each direction). Three-point versions only after Earned the Line.

## 2026-12-01: My progress uses the athlete's nickname

Not committed by Claude. Built on top of `56330b8`. Files: `src/lib/useNickname.ts` (new), `src/components/ProgressBoard.tsx`, `src/components/TrophyCase.tsx`, `e2e/player.e2e.ts`.

- With a nickname: "Fuego's progress.", "Hey Fuego, here is what to train today." and "Fuego's badges". Coach T chose to keep "What you know" and "What keeps beating you" as they are.
- No nickname yet ("Player 1"): the headings stay "My progress.", "What to train today" and "Badges".
- When nothing is due the line now reads "Nothing is due right now. Want to learn something new today?"
- Correction: an earlier copy of this file said badges were moved above the My progress part. Coach T cancelled that. It never shipped and the line is removed.
- One browser test is new.

## 2026-12-01: shot mix on My progress, and any month on Shots

Not committed by Claude. Built on top of `541d814`. Files: `src/components/ShotMix.tsx`, `src/components/MyShotMix.tsx` (new), `src/app/progress/page.tsx`, `e2e/shots.e2e.ts`.

- My progress: the makes number and 14-day chart now sit under the player card. My shot mix is beside them on a laptop and under them on a phone. There it is all time only, with no buttons.
- Shots: My shot mix keeps All time, and "This month" became a month with arrows, like "December 2026". It steps back as far as the athlete's first makes and never past this month.
- Both read the same makes, so they cannot disagree.
- The old shot mix test was changed in the open, because "This month" is gone. One browser test is new (My progress layout).

## 2026-12-01: three small changes from Coach T's phone

Not committed by Claude. Built on top of `a34392c`. Files: `src/components/ProgressBackup.tsx`, `src/components/InstallGuide.tsx`, `src/components/TrainToday.tsx`, `src/components/MakesToday.tsx`, `src/app/globals.css`, `e2e/player.e2e.ts`, `e2e/domains.e2e.ts`.

- Install page, for someone who already has a player or training in the browser: the "Save your progress first" box is now one sentence and one Save button. The "Changing devices?" story, Load, and the private notes checkbox are gone from that box. Private notes stay out of the file. The full backup section is unchanged on My progress and inside the installed app.
- Today: the heading reads "Today's training for (nickname)." once the athlete has a nickname. "Player 1" does not count as one.
- Today: the shot tracker box pulses until the day's makes reach the goal. It pulses in the athlete's main jersey color (the nearest shade that reads on a dark page). An athlete still on the starting orange gets white. With reduced motion it is a still ring.
- One new browser test, and the install test now checks the box has no Load and no private notes line.

## 2026-12-01: install first

Not committed by Claude. Built on top of `5e0ca48`. Files: `src/lib/firstRun.ts` (new), `src/components/InstallFirst.tsx` (new), `tests/firstRun.test.ts` (new), `src/components/AppShell.tsx`, `src/components/FirstRun.tsx`, `src/components/PlayerHub.tsx`, `src/components/ShareApp.tsx`, `src/components/InstallGuide.tsx`, `e2e/helpers.ts`, `e2e/player.e2e.ts`, `e2e/domains.e2e.ts`, `e2e/site.e2e.ts`.

Coach T, 2026-12-01: when the app is shared, it did not say clearly to install first, and people started making a player on the website. He asked for clear and easy, and not a full screen.

- A panel, "Install the app first.", is now the first thing on every app page for a brand new person in a browser tab. It has one button to the install steps and one link, "Try it in this browser first". The page is still there underneath. Before, only Today said it, in a box that put "Make my player" beside it.
- My Player: in a browser, a brand new person is not offered the nickname and design buttons until they install or tap "Try it in this browser first". A `?setup=1` link does not open the form either.
- Sharing: the link now opens the install page (`btcballers.training/install`), and the message says "Install it first, then make your player."
- Install page: says "Then open the app and make your player there." under the steps. If the link was opened inside Instagram, Facebook, TikTok, Snapchat and the like, it says to open it in Safari or Chrome first. That check goes by the browser's name and was NOT tested on a real phone.
- Never shown: inside the installed app, to anyone with a player or progress, or on the install page itself.
- Today inside the installed app is unchanged: "Make your player." comes first, with "Just let me play".
- Tests changed in the open, because the screen changed: the old "Set up in two steps" test is now three tests (the panel on every page, no player by accident, the installed app). The share test now expects the install address. Two unit tests and three browser tests are new.

## 2026-12-01: type and tap sizes (UI audit findings 5 and 7)

Not committed by Claude. Built on top of `059408f`. Files: `src/app/globals.css`, `src/components/StudyHall.tsx`, `src/components/GlossaryDiagram.tsx`, `src/app/study/[id]/page.tsx`, `src/components/PlayBoard.tsx`, `src/components/PlaybookQuiz.tsx`, `src/components/MakesCalendar.tsx`, `src/components/MakesChart.tsx`, `src/components/LabHub.tsx`, `src/components/TrophyCase.tsx`, `src/components/ShotTracker.tsx`, `e2e/site.e2e.ts`, `docs/UI_UX_AUDIT.md`.

- No app text under 12px as each page opens (was up to 243 pieces on one page). Labels went 11.2px to 12px at the same width.
- No glossary tap target under 44px (was 311).
- Left alone on purpose: the words under the check-in faces, the business website's menu and quote bar, links inside sentences. Reasons are in `docs/UI_UX_AUDIT.md`.
- Found, not changed: about 79 labels written to be orange show gray. Waiting on Coach T.
- Two new browser tests hold both findings closed.
- Term page: the "You" label now sits on its own line above the sentence. Beside it, the sentence wrapped back under the label (Coach T, 2026-12-01).
- CI run 125 on `main` was red on `059408f`, in the browser job. The cause was the new end-of-training test, not the app. When the last answer moved on by itself while the test was waiting, the test tapped Train again and started a second session, then ran out of tries. The test now runs on a time limit, stops when the end screen is up, only taps answers, and checks that exactly ten answers were saved. Run 10 times at each size: 20 of 20 passed. Before the fix it failed about 3 times in 12.

## 2026-12-01: session completion screen

Not committed by Claude. Built on top of `b4a4be0`. Files: `src/components/SessionDone.tsx` (new), `src/lib/labPass.ts` (new), `tests/labPass.test.ts` (new), `src/components/PlaybookQuiz.tsx`, `src/components/PnrLab.tsx`, `e2e/iq.e2e.ts`, `e2e/lab.e2e.ts`.

- One completion screen (`SessionDone`) is now the end of an IQ Game level, of Today's Training and of a pass through a lab.
- Today's Training used to borrow the level screen and said things that were not true for it: "Two stars unlocks the next level", "Level cleared", a level named as unlocked, and stars that are never saved. It now says "Session done." with how many right, XP, best streak, and a row each for Terms, Film Room and Lab decisions. No stars and no unlock talk.
- IQ Game levels: same words and numbers as before. Stars and unlocks are true there.
- The Lab used to reshuffle without a word after the last coverage. It now stops and shows the first answers by grade, how many were the best play, how many were missed, how many coverages are solved, and which ones to run again. Only first answers count. Exploring is left out.
- Real numbers only: every number is counted from what the athlete just did, or read from the saved record. The browser tests check the numbers on the screen against the saved answers.
- 5 on 5 was left alone. It already ends each play with "You have seen every read on this play" and a Next play button.
- Four new unit tests (the lab pass numbers) and two new browser tests (the end of Today's Training, the end of a lab pass), each at phone and laptop size.

## 2026-12-01: badge collection (earned dates, filters, next one up)

Not committed by Claude. Built on top of `f468dce`. Files: `src/lib/achievements.ts`, `src/components/TrophyCase.tsx`, `tests/achievements.test.ts`, `e2e/player.e2e.ts`, `docs/reviews/BADGE_SYSTEM_REVIEW.md`, `docs/UI_UX_AUDIT.md`, `CLAUDE.md`.

- Earned dates. Read from the athlete's record, nothing new saved. 38 of 45 badges can have one. The six Knowledge badges and Beats the Coverage cannot, because their records keep no day. They say Earned with no date.
- Filters: family, and All, Earned or Not yet. Not saved.
- Next one up: the highest badge earned on a ladder shows the next badge on that ladder and how far it is. The top of a ladder says so.
- No badge was added, removed, renamed or re-tiered. Still 45. The numbers and tiers are still Draft, waiting on `docs/reviews/BADGE_THRESHOLDS.md`.
- Coach T, 2026-12-01: IQ Game vocabulary stays untimed. Recorded in `CLAUDE.md` and `docs/UI_UX_AUDIT.md`.
- Ten new unit tests (the day for each kind of badge, a fixed number moving the day, no made-up day, the ladders). The badge browser test now also checks the date, the next one up and the filters.

## 2026-12-01: shared game bar, third slice

Not committed by Claude. Built on top of `a7c5407`. Files: `src/components/GameBar.tsx`, `src/components/ShotClock.tsx`, `src/components/PnrLab.tsx`, `src/components/PlaybookQuiz.tsx`, `src/app/globals.css`, `e2e/lab.e2e.ts`, `e2e/iq.e2e.ts`, `docs/UI_UX_AUDIT.md`.

- Today's Training: a lab round's shot clock is in the session bar now, not in the question box.
- The bar no longer changes height when the clock comes on, in any game.
- The Lab scrolls to its bar after the new screen is drawn, so the bar and clock sit clear of the menu.
- On a phone the game's name hides whole when there is no room to read it.
- Not done, waiting on Coach T: a clock on the IQ Game's vocabulary questions. They have never been timed. Claude recommends leaving them untimed. See `docs/UI_UX_AUDIT.md`.
- Two browser tests were tightened to cover this: the Lab test checks the bar keeps its height and the clock is clear of the menu, and the Today's Training test checks the clock is in the bar and nowhere else.

## 2026-12-01: court feedback in Film Room and 5 on 5

Not committed by Claude. Built on top of `30a9452`. Files: `src/components/ReadCourt.tsx`, `src/components/PlayBoard.tsx`, `src/components/PlaybookQuiz.tsx`, `src/components/PnrLab.tsx`, `src/components/OpenMark.tsx` (new), `src/lib/scrollIntoPlace.ts` (new), `e2e/chalkboard.e2e.ts`, `e2e/iq.e2e.ts`.

- Film Room. After a choice, three buttons sit above the court: What the defense showed, Replay my choice, Show the best play (only when the athlete missed). On a phone the words are The defense, My choice, Best play, so all three fit. Every outcome shown was already written in the read. Nothing is reported or saved when looking back.
- Film Room now waits for Next after every read, right or wrong. It used to move on by itself 5 seconds after a right read, which is against the rule in `CLAUDE.md` and would have pulled the look-back away. Next now sits beside the reason. On a short screen the page slides just far enough to show it once the result is up: the answered question moves off the top, and the court, the look-back buttons, the choices and Next all stay on the screen (checked at 393 x 660 and 1280 x 720).
- 5 on 5. After an answer: What the defense showed (back to the freeze, green Open ring on the player who gets the shot in that read) and Replay the read. There is no "replay my wrong answer" because the plays only have the right continuation written, and no defender movement was invented to make one. Still right or wrong, no grades.
- No ring in Film Room. Some reads there are defensive, and the best arrow already turns green.
- The Open ring is one shared piece now (`OpenMark`), used by the labs and 5 on 5.
- The "scroll, then check it arrived" fix from this morning is one shared piece now (`src/lib/scrollIntoPlace.ts`), used by 5 on 5 and by Film Room's Next.
- Three new browser tests cover it (5 on 5 look-back, Film Room look-back and waiting for Next, both at phone and laptop size).

## 2026-12-01: two 5 on 5 fixes (crash on a shorter read, court left part way down the screen)

Not committed by Claude. Built on top of `6897f30`. Files: `src/components/PlayBoard.tsx`, `e2e/chalkboard.e2e.ts`.

- Crash. Coach T got "This page couldn't load" on Flex. Reads on one play can have different numbers of steps (Flex is 5, 5 and 4). When a shorter read came on while a longer one sat on its last step, the page asked for a step that was not there. Eight plays could do it: Horns Flare Dive, Flex, Miami, Ram, Peja, Hammer, Short Action, 77 Spain Veer. The step number is now kept inside the read that is on the board. New browser test reproduces it on Hammer: it failed before the fix and passes after.
- CI run 110 on `main` failed on the laptop test "a test read freezes with the court and every answer on one screen" (answer 3 at 732.9px on a 720px screen). The layout itself fits: once the page settles, the last answer ends at 477px of 720. The cause was the scroll. Tapping Test me while the page was still gliding down from Start the game left the court stuck part way. The scroll now happens after the new screen is drawn, and is checked once more 0.9 seconds later unless the athlete scrolls by hand. The test was not changed.
- Evidence, build container only: the two tests above run 8 times each at both sizes, 32 of 32 passed. Before the fix the freeze test failed about half the time on its own.

## 2026-12-01: decision feedback on the court (labs)

Not committed by Claude. Built on top of `532516b`. Files: `src/components/PnrLab.tsx`, `e2e/lab.e2e.ts`, and wording in `src/lib/pnrLab.ts`, `src/lib/sidePnrLab.ts`, `src/lib/plays.ts`, `src/lib/diagrams.ts`, `src/lib/quiz.ts`, `docs/reviews/PNR_LAB.md`.

- After the grade, both labs have three ways to look back on the 2D court: What the defense showed (back to the freeze), Replay my choice, and the best play or plays. None of it is saved as an answer.
- At the freeze a green ring marks what was open. Each ring is where the ball ends up in a best answer that was already written. No defender movement was added.
- The panel now reads: You chose, grade, result, Coverage, Look for (the old When line), Open (the old Where line), Why, Best.
- Fixed: finding the best play while exploring used to mark the coverage solved. Only a first answer solves it now.
- Wording (Coach T, 2026-12-01): defenders "switch" players. "Trade" is no longer used for a switch. The IQ Game meaning of Switch now matches Study hall.
- Run in the build container, not on a real device: `npm run check` passed (2,314 unit tests, lint 0 errors and 20 known warnings, build ok). `PW_CHROME=/usr/bin/google-chrome npx playwright test`: 166 passed, 2 skipped. One browser test is new.
- Coach T, 2026-12-01: "Open" is the right word for the ring. Post Splits now says 3 and 4 exchange on the weak side, not trade places. Nobody screens there, so it is an Exchange and not a Screen Away. Both rulings are in `CLAUDE.md`.
- Still open: does "Look for" need its own line per coverage.

## Where things stand right now

Written 2026-11-29 at working-branch commit `b49551d`. **This section is the current truth.**
The sections under it are the history of how we got here and are not kept up to date line by line.

| Thing | State |
| --- | --- |
| Live site (`main`) | Commit `8dc1eba`: everything through "ATO is a tag, not a tab". |
| Working branch (`phase-1-knowledge`) | Commit `b49551d`: adds browser tests and hides the quote bar during a game on phones. On a preview, not live. |
| `develop` | Level with `main` at `8dc1eba`. |
| Workflow | Work goes to `phase-1-knowledge`, Coach T looks at the preview, then fast-forwards `main` and `develop` himself. Claude never commits, pushes or deploys. |
| CI | Runs on `main`, `develop`, `phase-*` and pull requests. Two jobs: `check` (types, lint, unit tests, build, advisories, secret scan) and `browser` (Playwright). The secret scan matching itself was fixed 2026-11-29. |
| Unit and content tests | 1,507 pass (`npm test`). Mostly content and consistency checks across 101 possessions. |
| Browser tests | 17 tests at a phone size and a laptop size: 33 pass, 1 skipped on purpose (`npx playwright test`). Run by Coach T on his Mac and in the build container. |
| Lint | 0 errors, 20 known warnings. |
| Repo | Public. Not changed. |
| Hosting | Vercel Pro, per Coach T on 2026-11-30. Pro allows commercial use. |

### What an athlete can do today (live)

- **Shot tracker (simple version):** `/shots`. Makes only, five categories, +5 / +10 / +25 / +50, a typed number, undo, Fix to set the right total, daily goal, streak, career totals and milestones. Threes unlock at 5,000 mid-range and free throw makes (layups and floaters do not count, Coach T 2026-11-30). Session check-in with the 30 faces, kept on the device and never sent. Reads the first tracker's backup file. Included in the progress backup. Built 2026-11-30, on a preview. Not built yet: shot creation, movement, the move library, combinations, saved workouts.
- **BTC Ballers IQ at its own address:** btcballers.training opens the app, btcballers.fit stays the business site, same deployment. Install manifest, icons from the existing logo, an install page with steps per device, and training links on the old address go straight to the new one (everyone starts new, Coach T 2026-11-30). Built 2026-11-30. No real-device install has been tested. See `PWA_ARCHITECTURE.md`.
- **App shell:** training pages have their own frame, separate from the marketing site: a slim top bar, five destinations (Today, Study, Play, Lab, Progress) as a bottom bar on phones and a side rail on laptops, and a Menu button during a game. `/play` is new and leads to the IQ Game, 5 on 5 and the Film Room. Built 2026-11-30, on a preview, not live. Evidence in `UI_UX_AUDIT.md`.
- **Playbook home:** leads with Today's Training (Quick, Standard, Long) and says how many things are due on this device. Built 2026-11-30, on a preview, not live. Session lengths shown (3, 6, 9 minutes) are estimates, not measured.
- **IQ Game:** seven levels, a Film Room level with lettered blue choices, and Today's Training (Quick, Standard, Long) built from what is due, weak and new.
- **5 on 5:** 33 plays in four tabs (Half court, Early offense, BLOB, Coverages), 101 reads, a read clock with seven modes, a start pause and a pulsing ball.
- **Pick and Roll Lab:** six coverages, seven choices always written out, tap targets in blue, a shot clock (30 for Rookie, 24 for Sixth Man), five decision grades.
- **Study hall:** 171 terms with search.
- **My progress:** answers, accuracy, read time, what to train today, what you know, what keeps beating you. Saved on the device only.

### What is true under the hood

- One mastery system: right on four separate occasions over more than a week. Saved on its own, so it does not vanish when old history is dropped. Older IQ Game progress was carried over as "learning".
- Every answer is saved with its grade, the choice made, the time taken and whether it was a real attempt or a replay. Replays never count.
- A lab read credits that coverage. A 5 on 5 read credits the action the play is named for.
- The lab screen runs any lab described as data.
- 3D is built and switched off (`SHOW_3D = false`).

### Known gaps, honestly

- Saved records use concept names, not permanent IDs. Definitions still live in two files (`quiz.ts` and `playbookGlossary.ts`) beside the registry.
- Today's Training now mixes in Film Room reads and lab decisions (1 of 5, 3 of 10, 4 of 15 questions). Chalkboard 5 on 5 play reads are not in a session yet. Built 2026-11-30, on a preview, not live.
- Mastery is one measure. It does not separate recognizing from applying.
- The open-shooter rule is a floor, not basketball truth. Plays where it fires should have that defender redrawn.
- Player facing direction is not in the data.
- Athlete profiles (nickname and jersey number, up to 8 per device, each with separate records), backup export and import, and a page per term are built. No placement test.
- The Film Room cuts off the last choice on a very short laptop window (about 557 px tall).
- Nothing has been timed for performance since the pages were split.
- Movement was measured by script for every screen, but only about 30 of 101 reads were looked at by eye, and none are approved by Coach T as plays.

## Phase 0: closed

`develop` is on GitHub at `739d796`. CI is green (confirmed by Coach T). The Vercel preview built
and Coach T checked it. Hosting was read from Vercel:

| Question | Answer |
| --- | --- |
| Can a `develop` push reach production? | No. It made a protected preview. Only `main` deploys to production, automatically, with no approval step. |
| Preview protection | On. Vercel sign-in needed on everything except the custom domains. |
| Plan | Hobby (free). It is for non-commercial use. **Decision by Coach T: stay on Hobby for now, move to Pro before showing the platform to a school.** |
| Double deploys | Each `main` commit was deploying twice (GitHub push plus `vercel --prod`). The push alone is enough. |
| Repo visibility | Still public. Not changed. |

Still open from Phase 0: the legal name for the copyright line, the media inventory, the original
directive text for `ROADMAP.md`, and Coach T's yes before Next 16 merges to `main`.

## Phase 1: knowledge foundation (in progress, branch `phase-1-knowledge`)

| Item | Status | Note |
| --- | --- | --- |
| Concept registry with permanent IDs and aliases | Done | `src/lib/concepts.ts`, 173 concepts, checked by Zod when the app builds |
| Links from each concept to Study hall, IQ Game, diagram and play | Done | 131 concepts are in both the game and Study hall, 64 have a diagram, 9 have a full play |
| Registry tests | Done | `tests/content.concepts.test.ts` |
| The 8 spelling gaps from Phase 0 | 7 closed | Screen Angle has no Study hall entry. Coach T to give the wording. |
| Review statuses | In place | Draft, or source-supported when two published sources are recorded. No Coach-approved tag is used. |
| Screens using the registry | Done, on a preview | Study hall entries have their own link and show other names. 5 on 5 "Built from" chips and the IQ Game's missed terms link to the Study hall entry. The registry is used on the server only, so phones do not download it. |
| First review batch of 20 concepts | Closed and applied 2026-11-29 | `docs/reviews/BATCH_01.md`. Sources recorded on each concept. 6 need a decision, 14 match the sources. |
| Second review batch of 20 concepts | Closed and applied 2026-11-29 | `docs/reviews/BATCH_02.md`. 3 terms cut, Even Front fixed, Odd Front added, Up renamed Up Screen. |
| Third review batch of 20 concepts | Closed and applied 2026-11-29 | `docs/reviews/BATCH_03.md`. Dunker Spot and Short Corner are one entry. |
| Fourth review batch of 20 concepts | Closed and applied 2026-11-29 | `docs/reviews/BATCH_04.md`. Weak reworded, Deep Drop listed as another name for Low Drop. |
| Fifth review batch of 20 concepts | Closed and applied 2026-11-29 | `docs/reviews/BATCH_05.md`. Delay redefined, Pinch Post detail added. |
| Sixth review batch of 20 concepts | Closed 2026-11-29, no changes | `docs/reviews/BATCH_06.md`. Everyday terms. Nine have no published source and rest on Coach T's wording. |
| 3D pick and roll, advanced view | Switched off 2026-11-29. Coach T: not good enough. Scored about 4 of 10 | A 2D / 3D switch on the Pick and Roll Lab court. 2D stays the default. 3D has three cameras (Broadcast, Behind you, Your eyes), the same freeze and the same tap targets. Drawn from the possession data, and 42 tests prove it matches the 2D court. The 3D code only downloads when someone turns it on. Checked in headless Chrome only, not on a real phone. Players are simple shapes, not figures. |
| Read clock on 5 on 5 | Built, on a preview | Seven modes the athlete picks: Study (no clock), Rookie 12s, Sixth Man 10s, Starter 8s, Captain 6s, All-Star and Hall of Fame (5s here, because sentence answers have to be read). Running out counts as a miss. Every read is saved on the device with right or wrong and the time taken, kept apart. |
| Ball pulse and start pause | Built, not yet on a preview | A white ring pulses around the ball on every 2D court. A 5 on 5 play waits 1.8 seconds before it starts from the top. |
| Mastery, spaced repetition and My progress page | Built, not yet on a preview | `src/lib/mastery.ts` and `/progress`. Works from reads saved on the device. Checked in a simulated browser with sample data on laptop and phone sizes. Fifth item added to the phone nav. |
| Possession data that works for 2D and 3D | Done, data only | `src/lib/possession.ts` and `possessionSchema.ts`. 101 possessions (every play against every coverage), in feet and beats. A test proves each one matches the 2D court at every moment. No screen uses it yet. |

Found while building the registry: Study hall has three entries for one idea (Down, Down Screen,
Pindown). They are left as they are and go into the first review batch for Coach T to settle.

## Phase 2: experience (started, branch `phase-1-knowledge`)

| Item | Status | Note |
| --- | --- | --- |
| Interactive 2D pick and roll | Built, on a preview | Pick and Roll Lab on the Playbook page. You are the ballhandler against six looks: Low Drop, Drop with the big up, Drop with the big in between, Blitz, Switch and Under. Six choices. The play freezes, you choose, and it keeps going to show what happens. Every choice is graded Optimal, Strong, Acceptable, Risky or Poor with the when, where and why. |
| Grades for the lab | With Coach T | `docs/reviews/PNR_LAB.md`. The best answers come from the Chalkboard. The other grades are drafts. |
| Choosing by tapping the court | Done, on a preview | Tap yourself to shoot or float, the rim to drive, 5 or 2 to pass. Yourself and 5 ask one more thing: how. Buttons are still there behind "Use buttons instead", and every target works from a keyboard. |
| Phone bottom nav | Done, on a preview | A bar above the quote ticker on the Playbook page: IQ Game, 5 on 5, Lab, Study. It lights up the part you are in. Hidden on laptops, and on phones shorter than 780 px so the games keep their height. |
| Search | Done, on a preview | A search box at the top of Study hall. Finds a term by its name, by another name it goes by, or by words in its meaning, and forgives small typos. Results jump to the entry. Uses Fuse.js. |
| A page per part | Done, on a preview | `/iq`, `/chalkboard`, `/lab` and `/study`. `/playbook` is now the way in, with a card for each. Old links such as `/playbook#quiz` still land in the right place. Links from the games to a Study hall term go to `/study` and light the term up. |
| One-screen fit, 5 on 5 | Re-measured 2026-11-29 | Court and every answer on screen with no scrolling at 11 sizes, from 360 x 740 phones to 1440 x 900 laptops and an upright tablet, for 3-answer and 4-answer plays, before and after answering. |
| IQ Game pace | Slowed 2026-11-29 | A right answer now stays up 3.6 seconds (was 1.7), a Film Room read 5 seconds (was 2.4), a matching round 2.4 seconds (was 1.2). |
| A page per term, dashboard | Not started | |

## Phase 0 detail

| Item | Status | Evidence or note |
| --- | --- | --- |
| Development branch | Ready on Coach T's Mac, waiting for his commit and push | Claude was refused push access to GitHub, so Coach T pushes |
| Repo audit | Done | `BASELINE_AUDIT.md` |
| Security patches | Done | `npm audit`: 43 advisories before, 0 after |
| Test setup | Done | Vitest, 543 tests, all pass |
| Basketball content integrity tests | Done | `tests/content.plays.test.ts`, `tests/content.terms.test.ts` |
| CI workflow | Written, not yet run on GitHub | `.github/workflows/ci.yml`. Same steps pass locally from a clean install. |
| Baseline screenshots | Done for Playbook | `docs/baseline/`. Home page shots were not saved to the repo because they show children. |
| Performance and accessibility numbers | Done, lab only | `BASELINE_AUDIT.md` |
| CLAUDE.md | Done | |
| Architecture, plan, scorecard, licenses, media inventory, notice | Done | `docs/`, `NOTICE.md` |
| Competitive tracker | Table built, research not started | `COMPETITIVE_ADVANTAGE.md` |
| Roadmap with the full original directive | Summary written, original text still to paste in | `ROADMAP.md` |
| Three skills | Proposed to Coach T for saving | hoops-play-diagrammer update, sports-product-architect, platform-engineering-architect |
| Vercel plan, commercial use, preview protection, branch deploy behavior | **Blocked** | The Vercel connection is not authorized for the team that owns the project. Coach T needs to approve a one time access link. |
| Repo privacy impact check | **Blocked** on the same Vercel access | Not changed. Still public. |

## What changed in the code

| File | Change |
| --- | --- |
| `package.json`, `package-lock.json` | Next 14.1.0 to 16.4.6, React 18 to 19, sharp 0.34 to 0.35.6, `vercel` removed, Vitest and ESLint added, new scripts `typecheck`, `test`, `check` |
| `src/app/layout.tsx`, `src/app/fonts/` | Same three fonts, now loaded from files in the repo |
| `src/components/PlaybookQuiz.tsx` | One line: a timer ref given a starting value (React 19 requires it) |
| `src/lib/plays.ts` | One coordinate in Zoom Action read 2 so two players do not overlap |
| `next.config.mjs` | Lists image quality 55 so the hero photo keeps its current setting on Next 16 |
| `tsconfig.json` | Rewritten by Next 16 (`jsx`, `target`, one include path). Formatting changed too. |
| `eslint.config.mjs`, `vitest.config.mts`, `tests/`, `.github/workflows/ci.yml` | New |
| `README.md` | Deploy steps replaced with the branch and approval rule |

Nothing else in `src` changed. No copy, layout, play, term or definition was edited.

## Checks run on the final tree (clean install, Node 22)

| Command | Result |
| --- | --- |
| `npm ci` | OK |
| `npm run typecheck` | Pass |
| `npm run lint` | 0 errors, 21 warnings |
| `npm test` | 543 of 543 pass |
| `npm run build` | Pass, 10 routes |
| `npm audit` | 0 advisories |
| Browser script, 5 pages at 2 sizes | No console errors from our code, no sideways scroll |
| 5 on 5 and IQ Game smoke test | Both start and show a question |

## Not verified

- The build on Vercel itself with Next 16. A preview deploy of `develop` will show it.
- The live site. Real phones. Safari.
- Whether pushing a branch can ever reach production on this Vercel project.

## Waiting on Coach T

1. Commit and push `develop` (commands in the Phase 0 report).
2. Approve the Vercel access link so hosting can be checked.
3. Say whether Next 16 is accepted for production. It is on `develop` only until then.
4. Confirm the legal name for the copyright line.
5. Work through `MEDIA_INVENTORY.md` when there is time.
6. Paste the original directive into `ROADMAP.md`, or send it again and Claude will.

## Next

The first review batch of 20 concepts for Coach T.

## Decision engine and 3v3 Lab (2026-12-09, branch `feature/decision-engine-3v3`, local only)

Built on commit `1004ecc` with Codex's 3v3 patch applied first. Phase 1A Revision 7 is not in this branch and stays on hold.

What it is:
- `src/lib/decisions.ts` is the one model. A decision is named by play, action, coverage and player. A possession has a setup, a freeze on the cue, choices and a consequence. A session scores a pick once and a replay never scores.
- `src/lib/iversonCurl.ts` is Iverson Curl written out role by role with Coach T's rulings of 2026-12-09 (recorded in `CLAUDE.md`). Players 1, 2, 3, 4, 5, X2, X3 and X5 are playable. 3 and 4 were added after the checkpoint commit from Coach T's rulings (3 lifts when X3 tags; with 2 denied, 4 screens for 1 in the slot or flashes and hits the backdoor). Decisions for X1 and X4 are proposed in `docs/DECISION_REVIEW_SHEET.html` and are not built.
- `src/lib/decisionLibrary.ts` brings in the other 48 plays: one playable read per coverage, for the player with the ball, with role coverage in progress.
- `src/components/DecisionDrill.tsx` is the one screen, at `/lab/drill/[play]`, linked from the Lab, the Chalkboard and Study hall.
- The 3v3 Lab runs on that same screen: the same six possessions and 18 role decisions, sides switching every possession, replay that never scores twice.
- The score is for the session only. Nothing is written to saved progress, mastery or assessment.

Second pass, same day, from Coach T's review:
- The question is always for the player holding the ball on the exact freeze frame. On Zoom Action that is 5 (checked from the timeline). Two of its reads were written as what 2 does after the handoff, so from 5's seat they now read "Get it to 2: ...". A test holds this for every play.
- The athlete is drawn as their avatar wherever the court said "You", with the player's own name (2, X2) beside it on the side with the most room.
- Each offensive player who moves has a line and a ring in their own color. This is in `CourtStage`, so it shows on the Chalkboard, the labs and the Film Room too.
- "Top-lock" is the display name in the registry, the IQ Game, Study hall and the plays. The id is unchanged and "Top Lock" is an alias.
- For an offensive read the coverage name is hidden until the answer or the hint.
- On a phone the Start, Next read and Replay buttons stay above the app dock.

What was run on the final tree (cloud Linux, Node 22, Chromium):
- `npm run check`: exit 0. Type check clean. Lint 0 errors, 20 warnings, all in files this work did not add. Unit tests 2,436 passed in 33 files. Production build made 257 pages.
- Browser suite at phone 393 x 660 and laptop 1280 x 720, run in two halves: 241 passed, 3 skipped, 0 failed. Lab 11, Chalkboard 12, IQ Game and Film Room 21, the drill 19, 3v3 2, the rest 176.
- The drill checks cover every play and every Iverson Curl seat at 393 x 660, Iverson Curl again at 320 wide, keyboard only, reduced motion, replay without extra points, and nothing saved.
- `e2e/threeOnThree.e2e.ts` was rewritten because the 3v3 screen changed. It checks the same things on the new screen.
- Rollout matrix: `docs/DECISION_ENGINE_ROLLOUT.md`. Review sheet: `docs/DECISION_REVIEW_SHEET.html`. Both are made by `tests/decisions.test.ts`.
- Screens: `docs/decision-engine-screens/`.

Third pass, after checkpoint 2 (`930e7cd`), from Coach T's rulings:
- The shared timeline takes ordered passes (`passes` on a choice) and points a cutter runs through (`via`). 4's flash on the top-lock now shows both passes, 1 to 4 to 2, with 2 clear of X2 before the second one.
- Every Iverson Curl player has a read. New: X1 (contain and pressure the pass), X4 in two pictures (bump and recover on a clear curl; stay connected when X5 has it), 5's spacing when 4 goes to the ball, and a handoff counter where 5 initiates, 3 takes it tight out of the corner with X3 trailing, and 4 spaces.
- Scored prompts are neutral in Iverson Curl and the 3v3 Lab. What the athlete is looking at is kept as `situation` for the review sheet, and the court explanation shows in the hint and after the choice.
- Run on this tree: `npm run check` exit 0 with 2,440 unit tests passed and 257 pages built. Browser checks: the drill 19, 3v3 2, Lab 11, Chalkboard 12 (44 passed, 2 skipped, 0 failed), then IQ Game and Film Room 21 passed, 1 skipped, 0 failed. The other browser files (domains, player, share, shots, site) were not rerun for this pass.

Fourth pass, after checkpoint 3 (`4f24c39`), from Coach T's rulings:
- X4's bump and recovery is drawn on the court, and the miss is "Chase 2 and leave 4 open" with the outlet going to 4.
- 5 on 4's flash: "Hold the opposite elbow" while X5 is attached, and a new freeze where X5 leaves to tag 2 and 5 moves into the open window (4 has a read there too).
- 5 has a step-up screen in a freeze of its own, with 4 spacing. One big initiates at a time, and a test holds that.
- On the handoff, 4 in the far slot shows the lane clear for 3's drive and 4 as the outlet.
- Iverson Curl now has 11 freezes and every player has a read.
- Run on this tree: `npm run check` exit 0 with 2,443 unit tests passed and 257 pages built. Browser checks on a clean server: the drill 19, 3v3 2, Lab 11, Chalkboard 12 (44 passed, 2 skipped, 0 failed), then IQ Game and Film Room 21 passed, 1 skipped, 0 failed. Domains, player, share, shots and site were not rerun.
- `docs/decision-engine-screens/clip-backdoor-1-to-4-to-2.mp4` is the flash at real speed and then three times slower, built from screenshots of the running page.

Not verified: a real iPhone or Android phone, a screen reader, Safari and Firefox.

Waiting on Coach T: every row of `docs/DECISION_REVIEW_SHEET.html` (Iverson Curl in the app, the proposed decisions for 3, 4, X1 and X4, and all 18 3v3 decisions).

## Game Flow update and the second role batch (2026-12-10, branch `feature/decision-engine-3v3`, local, not committed)

Starting point: checkpoint 3 (`4f24c39`) plus the uncommitted fourth pass. None of Codex's four patches was on the Mac. All four passed `git apply --check` in order and were applied: cue fixes, player colors, Film Room, game flow.

On the patched source, before any new work: `npm run check` exit 0 with 2,455 unit tests passed and 307 pages built. Focused browser tests (Decision Drill, Chalkboard, Film Room, 3v3, Lab, court colors): 70 passed, 2 skipped, 0 failed.

Second role batch, in `src/lib/roleReads.ts`. Every decision is a coaching draft marked Coach review required.
- Line: six roles (3 inbounder, 5 off the screen, 4 screener, 2 corner, X5, X2) across three freezes of its own: caught on the screen, front and sink, switch. The inbounder's reads are scored now. The inbounder and the ball stay beyond the baseline through the pass.
- Elbow Scissors: 4 lifting from the corner (the right read runs the play's own outside-shoulder handoff), X5 at the elbow, X3 on the wing. 5 keeps the reads the play had.
- Zoom: 2 taking the handoff against trail, under and X5 stepping up (the right read runs the play's own timeline), and X5 at the handoff. 5 keeps the reads the play had.
- Engine: an authored freeze can be reached by a play's own timeline (`setup`), keep the inbound space (`inbounder`), and a choice can carry the play on from the freeze (`rest`).
- Small phones (320 x 568) get the same compact layout on a scored read with three or four answers that guided reads already had.

Tests changed in the open: five pinned unit tests and four browser tests assumed Line, Elbow Scissors and Zoom had one role. They now pick a seat first or look only at the play's own reads. Nothing was removed.

Final source: `npm run check` exit 0 with 2,459 unit tests passed and 307 pages built. Focused browser tests: 74 passed, 4 skipped, 0 failed (Decision Drill 29, Chalkboard 14, Film Room 4, 3v3 8, Lab 11, court colors 8). The new seats were checked at 320 x 568, 393 x 660, 820 x 1180 and 1280 x 720. IQ Game, shots, player, share, site and domains were not rerun.

Not done in this batch: no weak-side movement or step timing was changed in any play. Game speed was reviewed only for the new sequences, from the clips in `docs/decision-engine-screens/` (`batch2-clip-*.mp4`).

Plays not touched by these patches, still waiting for a weak-side, timing and role review: Post Splits, Horns Twist, Spain Pick and Roll, Stagger Twirl, Flare the Flarer, UCLA Cut, Zipper, Floppy, Flex, Veer, Ram Screen, Exit Screen, Double Drag, Drag to Wide Pindown, Oklahoma, Elevator Doors, Stagger Slip, Cross Screen, Screen the Screener, Hammer, Box Cross, Box Screen the Screener, Box Back Screen Lob, Elbow Get, Horns Flare, Inverted Pick and Roll, Nash, Snug Pick and Roll, Spain Leak, Flat Pick and Roll, Chin Ball Screen, Dive Pick and Roll, Roll and Replace, Shake Pick and Roll, Short Action, Wedge Roll, 77 Spain Veer.

## Third role batch: Hammer and Post Splits (2026-12-10, after checkpoint 4 `9b7b5e3`, local, not committed)

Built with the Basketball Decision Design skill, in `src/lib/roleReads.ts`. Every decision is a coaching draft marked Coach review required. No play step, weak-side route or timing in `plays.ts` was changed. Each freeze is a moment of the play's own timeline, so the athlete watches the real action run into it, and the right read carries the play on.

- Hammer, six roles across six freezes: 2 baseline driver (three scored reads: hammer open, the big comes to the ball, the top drops down), 4 hammer screener, 3 weak-side shooter, 5 strong-side big, X3 on the weak-side wing, X1 at the top. The play's own three guided reads are replaced by the scored ones.
- Post Splits, six roles across six freezes: 5 post passer (three scored reads: caught on the screen, both go with the cutter, trap from the weak side), 1 cutter, 2 screener on the split, 3 weak-side corner, X1 on the cutter, X3 in the weak-side corner. The play's own three guided reads are replaced by the scored ones.
- Tests hold the pictures and the timing: in Hammer the screen is set before 3 uses it and the pass leaves after 3 is in the corner; in Post Splits the split screen is set before 1 is asked for his cut.

Open question for Coach T: the Post Splits play text says the screener "slips to the rim" after setting the screen. By his ruling a slip comes before the screen is set. The new read for 2 says "Cut to the rim". The play text in `plays.ts` was left as it is.

Run on this tree: `npm run check` exit 0 with 2,462 unit tests passed and 307 pages built. Focused browser tests: 74 passed, 4 skipped, 0 failed (Decision Drill 29, Chalkboard 14, Film Room 4, 3v3 8, Lab 11, court colors 8). Every seat of the five role plays was checked at 320 x 568, 393 x 660, 820 x 1180 and 1280 x 720. IQ Game, shots, player, share and site were not rerun. Not verified on a real phone. Clips and screenshots: `docs/decision-engine-screens/batch3-*`.

## Wording pass and review sheet (2026-12-10, after checkpoint 5 `1a8d3b2`, local, not committed)

- Post Splits: the play step now says "2 sets the screen, then cuts to the rim when both defenders follow 1." and the branch is "Cut to the rim" on the Chalkboard and in the Film Room.
- Slip, roll, cut: eight reads said "slips to the rim", not two as first reported. Each was checked against its own timeline. Stagger Slip keeps the word, because 5 never sets the second screen. In Stagger Twirl, Flare the Flarer, Veer, Drag to Wide Pindown, Elevator Doors, Horns Flare and the Pindown coverage play, the big has already set an off-ball screen and then turns to the basket, so the label and the step text now say "rolls to the rim". A test holds the rule for every play.
- `docs/DECISION_REVIEW_SHEET.html` now includes Hammer and Post Splits: every playable role with its freeze picture, the cue, each choice and its grade, and the consequence. Ten coaching calls are flagged in orange.
- Run on this tree: `npm run check` exit 0 with 2,463 unit tests passed and 307 pages built. Chalkboard 16, Film Room 4, Decision Drill 29 passed, 3 skipped, 0 failed. 3v3, Lab, court colors, IQ Game and the rest were not rerun.

## Coach T's review of 2026-12-10 (checkpoint 6)

Coach T looked through the review sheet and said it looks good. He does not want anything marked "Coach review required". After playing the games, if he does not like a read he will change it.

- The Decision Engine no longer uses that status. Role-by-role reads (Iverson Curl, 3v3, Line, Elbow Scissors, Zoom, Hammer, Post Splits) are "In play". Reads brought in from a play's own data are "Draft". Nothing is labeled as approved.
- The ten Hammer and Post Splits calls are recorded as rulings in `CLAUDE.md`. The orange flags are gone from the review sheet.
- Not changed: the Chalkboard still shows a "Practice only" note on 16 plays and does not count their reads toward score or badges. Removing that note would change scoring, so it was left for Coach T to decide.
- Run on this tree: `npm run check` exit 0 with 2,463 unit tests passed and 307 pages built. Chalkboard 16, Film Room 4, Decision Drill 29 passed, 3 skipped, 0 failed.

## Practice only removed (2026-12-10, after checkpoint 6 `6f631ef`, local, not committed)

Coach T asked for the "Practice only" note to come off. The Chalkboard no longer shows it on the sixteen newest plays, and their reads are saved as first answers that count toward mastery, the title and badges, the same as every other play. The list of those plays is kept under the name `NEWEST_PLAYS` for the tests that check their routes.

Reads an athlete already made on those plays while the note was up were saved as replays. They are left as they are and still do not count. Only new reads count.

Run on this tree: `npm run check` exit 0 with 2,463 unit tests passed and 307 pages built. Chalkboard browser tests, including a new one on Spread Pick and Roll, passed on phone and laptop.

## Checks before sharing the branch (2026-12-10, on checkpoint 7 `c78268c`)

Two tests were added. Nothing in the app changed.

- `e2e/chalkboard.e2e.ts`: on Spread Pick and Roll, a new answer is saved once and counts, looking back and reloading save nothing more, and a replay saved earlier keeps its id, time and replay label.
- `tests/integrity.test.ts`: a first answer counts and a replay does not.

Run on this tree: Decision Drill 29 passed, 3 skipped. Film Room 4. 3v3 8. Pick and Roll Lab 11. IQ Game 21 passed, 1 skipped. Chalkboard 20 passed, 1 skipped. 0 failed.

Vercel builds production only from `main`. A push of this branch makes a preview build. The GitHub checks do not run on this branch name.

## Fonts always load (2026-12-10, after `9341afb`)

Coach T saw a plain font across the preview, with a thin "IQ" in the header. The fonts had not changed. They were set to `display: "optional"`, which lets the browser keep its backup font for the whole visit when the font file is a split second late. A brand new preview address has nothing saved, so the backup won.

`src/app/layout.tsx` now loads all three fonts with `display: "swap"`, so the real font always takes over once it arrives.

Run on this tree: with the font files held back 1.5 seconds, the header "IQ" stayed in the backup font before the change and switched to the display font after it. `npm run check` exit 0.

## Film Room matches the app (2026-12-10, after `aca7a16`)

Coach T played the preview and asked for four things.

- **Look.** The Film Room library and the decision drill used rounded cards, a peach color and body-font headings. They now use the app's square cards, orange mono labels, display headings and buttons. Answer text is white with a sky blue letter. Files: `src/app/film-room/page.tsx`, `src/components/FilmRoomShelf.tsx`, `src/components/ThreeOnThree.module.css`, `src/components/DecisionDrill.module.css`.
- **No featured play.** The Iverson Curl banner is gone from the Film Room, and the Play page no longer names it.
- **Pace.** A drill played at game speed. It now plays at the Chalkboard's teaching speed: 2.3 seconds a step and half a second between steps. The Chalkboard reads the same setting. This also slows the 3v3 Lab, which uses the same drill. Files: `src/lib/courtPlayback.ts`, `src/components/DecisionDrill.tsx`, `src/components/PlayBoard.tsx`.
- **Same number of reads for every player.** Not done. 43 plays have one player with 3 or 4 reads. Six plays have several players with uneven counts: Elbow Scissors (4: 1, 5: 3, X3: 1, X5: 1), Post Splits (5: 3, five others: 1), Iverson Curl (1 to 6), Zoom (2: 3, 5: 3, X5: 1), Hammer (2: 3, five others: 1), Line (3: 3, five others: 1). Evening them at three each needs about 37 new reads.

Run on this tree: `npm run check` exit 0, 2,465 unit tests, 307 pages. Film Room 4, Decision Drill 29, 3v3 8, Chalkboard 20 passed, 3 skipped, 0 failed. The Decision Drill run includes the fit test for every seat and read at 320 x 568, phone and tablet sizes.

## Three reads for every player, the made shot, 3 on 3, and Codex's two findings (2026-12-10, after `844ab7d`)

- **Same number of reads.** Every player on every play now has at least three reads, and a round is three. 43 reads were added across Line (10), Elbow Scissors (6), Zoom (2), Hammer (10), Post Splits (10) and Iverson Curl (5). A player with more than three (Iverson Curl's 1, 2, 4, 5 and X2, and two plays with four) gets the next ones on "Play again". Nothing was removed. Each player's reads now run in the order the action happens. Files: `src/lib/roleReads.ts`, `src/lib/iversonCurl.ts`, `src/lib/decisions.ts`, `src/components/DecisionDrill.tsx`.
- **Made shot.** After a right read on offense, the ball leaves the shooter, drops through the rim, and the rim lights up. Not after a wrong read, a defensive read, or while an inbounder still has it out of bounds. Files: `src/components/CourtStage.tsx`, `src/components/DecisionDrill.tsx`. The Chalkboard does not have it yet.
- **3 on 3.** The Lab card, the Play page, the page title, the drill name and the report link say 3 on 3. The address `/lab/3v3` is unchanged.
- **Codex P1, first answer counted twice.** `saveRead` saved the answer, then built a new player's mastery record from a history that already held it, then added it again. Mastery is now read before the answer is saved. File: `src/lib/training.ts`. A browser test plays one answer as a fresh player on Spread Pick and Roll and on Elbow Scissors and checks each concept has a total of 1.
- **Codex P2, Hammer cue.** The cue said X3 was caught on 4's screen while the picture has him well off it. It now says X3 lost 3 on the screen and is late getting back out to him.

Coaching calls made here without a ruling, for Coach T to change after playing: on Line, X2 sinks to help when X5 is caught on the screen and stays home otherwise. On Elbow Scissors, X5 comes up to contain after the handoff. On Post Splits, a trapper who has already left stays on the trap with his hands high. On Iverson Curl, going under the step-up screen is the miss. On Hammer, the low help on 5's cut comes from X4, not X3 or X1.

Run on this tree: `npm run check` exit 0, 2,466 unit tests, 307 pages, 20 lint warnings (one new, the same ref pattern the ball already uses). Browser tests: Decision Drill 29, Film Room 6, 3 on 3 8, court colors 8, Chalkboard 24, Pick and Roll Lab 11, IQ Game 21 passed. 5 skipped, 0 failed. The first browser run of this pass used a build made before the new reads and is not counted.

## The made shot comes from the data (2026-12-10, after `4def3c5`)

The first version of the made shot guessed: any right read on offense got one, shot by whoever held the ball. A screen-only read like 5's step-up screen on Iverson Curl ended with 1 shooting from the top. Now each branch that ends in a basket names its shooter, and only those branches get the shot.

- `Choice.shot` is the shooter. `src/lib/baskets.ts` lists 101 authored branches and 18 lab outcomes. A play's own read takes the shooter from the play data (`shotFor`).
- One animation, `paintShot` in `src/components/CourtStage.tsx`, drives the Film Room and 3 on 3 (`DecisionDrill.tsx`), the Pick and Roll Labs (`PnrLab.tsx`) and the Chalkboard (`PlayBoard.tsx`). The last two use `src/lib/useMadeShot.ts`.
- Looking back at the freeze puts the ball back in a player's hands. With motion turned off the ball is shown in the rim at once.
- Calls made here for Coach T to change: a defender's wrong read that gives up a basket shows it with a white rim. A wrong Chalkboard answer runs the play on with no made shot. A spacing read whose court runs on to the play's shot shows the shot. In the labs only Optimal and Strong outcomes that end in a shot or a finish are baskets. Getting out of a trap or getting downhill is still live.

Tests: `tests/baskets.test.ts` (9): every listed branch is real, the shooter is on offense and holds the ball when the branch ends, Iverson Curl's step-up screen has no shot, Hammer's baseline pass ends in 3's corner three, replay adds no pick. Browser tests with motion off: Hammer's corner three and two replays with the score unchanged, Iverson Curl's screen-only read, a defender's right and wrong read, the Chalkboard watched and tested, and Shoot against all six lab coverages.

A bug the Chalkboard test found and this fixes: after a right answer, "What the defense showed" left the ball in the rim.

Second pass, after Codex read the patch (2026-12-10):

- **3 on 3 baskets checked against the court.** For each one: who has the ball when the action ends, how far he is from the rim, and how far the nearest defender is. Six of the seven stand. The handoff's "Take it outside and turn downhill" ends 14 feet out with X2 still below the ball, so it is live now. Two were added by the same check: the giver who keeps the handoff and reaches the rim alone, and the spacer whose width lets the cutter catch at the rim. A kickout that ends at the catch stays live. `tests/baskets.test.ts` pins the distances.
- **The release follows the catch.** A test checks the ball is in the shooter's hands, never mid-pass, when a basket branch ends. The shot now holds the ball for a short beat before the release.
- **Defense.** The rim stays white. The feedback adds "You gave up a basket. 3 scores." under the result.
- **Chalkboard.** After a wrong answer the court carries a label, "The right read, not your answer", while the right read plays and after it. It sits on the court so it is in view on a phone.

Run on this tree: `npm run check` exit 0, 2,478 unit tests, 307 pages, 21 lint warnings (two more than before this work, both the ref pattern the court already uses). Browser tests: Decision Drill 29, Film Room 10, 3 on 3 8, court colors 8, Pick and Roll Lab 13, Chalkboard 28, IQ Game 21 passed. 5 skipped, 0 failed. Normal speed: one clip on a 393 x 660 screen, `hammer-corner-three-phone-normal-speed.mp4`, built from screenshots at about 17 frames a second. Not tested on a real phone.

### 3 on 3 vs. CPU

The opponent game lives at `/lab/3v3/opponent`. It plays six alternating possessions with selectable assignments on both sides. Ranked matches choose Rookie, Varsity, or Elite from the athlete's local rating. Practice lets the athlete choose a level. The game and rating run in the browser.

Each possession starts with a 1.8-second Offense or Defense cue and the player's assignment. The court holds its opening frame under the cue. The scoreboard keeps the side visible during play, and the cue uses the app's display font. Reduced motion displays the same static cue.

Verified on the combined Decision Engine and made-shot candidate. The type check and production build passed, 2,482 unit tests passed, and lint reported zero errors. The 12 focused Chromium checks passed across the phone and laptop projects, including 320 × 568 portrait, 768 × 1024 tablet, and 667 × 375 and 568 × 320 landscape. Timing and font checks passed in both profiles. The production dependency audit found zero vulnerabilities. See the release pull requests for full browser and deployment checks.

### 3 on 3 possession reads and finishes

- Correct reads and shot outcomes are separate. The balanced pull-up is the correct read when X2 is deep in drop, even on a miss. A missed read shows the better decision.
- Every defensive role gets three choices with one correct read. A correct read earns a contested miss, followed by box-outs and a defensive rebound. The handoff includes a possession that can continue from the exchange to a pass to the weak-side cutter.
- Each game includes a baseline drive and lift plus a weak-side pindown. Other actions rotate and can start on either side. A successful baseline entry opens a second live read for any offensive role. Replay keeps both reads in order without changing the score.
- The opening assignment holds for 2.5 seconds. Made shots show a BUCKET callout in the athlete's avatar color when their team scores, and the scoreboard updates at the make.

Validation on the release candidate includes the type check, lint with zero errors, 2,488 unit tests and a production build. The targeted browser checks cover the drop read, all handoff choices, the two-read baseline sequence, jersey color, and short portrait and landscape layouts. Normal-speed playback was checked for the make, score update and defensive rebound.

### 3 on 3 missed-read scoring

- On the wide handoff route, X1 recovered but the shot model still awarded two points. Reproduced on the live site in possession five with the Rookie opponent.
- A missed offensive read now earns zero points and ends with a miss and defensive rebound. This also applies to a missed follow-up read. A correct offensive read can still miss its shot.
- `npm run check` passed with 2,489 unit tests, 21 lint warnings and zero lint errors, and 308 pages built. The handoff scoring regression and the baseline follow-up coverage both failed before the fix. The Chromium phone-size run of possession five with animation on kept the score at 2 and showed the defensive rebound without a BUCKET callout.
