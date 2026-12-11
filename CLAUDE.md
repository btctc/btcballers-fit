# BTC Ballers: rules for anyone (human or AI) working in this repo

This file is the main authority. If another doc disagrees with it, this file wins.
Owner: Coach T (Terrence Crawford). Product: btcballers.fit and the Basketball Intelligence
Platform inside it (IQ Game, The Chalkboard 5 on 5 game, Study hall, Film Room).

## Hard rules

1. Nothing goes to production without Coach T saying yes in plain words.
   No push to `main`. No `vercel --prod`. No merging into `main`. Work on `develop` or a feature
   branch and open a pull request.
2. No new costs. No paid service, plan upgrade, trial that needs a card, paid runner or
   subscription. No external database, no Supabase, no Firebase, no hosted login, no paid AI or
   video API.
3. No accounts. Progress lives in the browser (localStorage). Switching devices starts over and
   that is accepted. Nicknames only. Never collect real names, emails, birthdays, schools or photos.
   No external tracking.
4. Stage files one by one. Never `git add -A` or `git add .`. Never commit env files, keys,
   private athlete information or media nobody has confirmed we own.
5. Do not change repository visibility, hosting, or the license. This is proprietary software
   (see `NOTICE.md`). Never add an open source license to it.
6. Do not delete or replace existing media. See `docs/MEDIA_INVENTORY.md`.
7. Never say a test, build or check passed unless it was really run and passed in this session.
   No made up scores or screenshots. Record what was run in `docs/IMPLEMENTATION_STATUS.md`.

## Basketball accuracy rules

- Work like an NBA advance scout. Do not assume. A play title is not film.
- Use the universal name for an action. Check each action against two published sources
  (The Basketball Action Dictionary, the FIBA Europe terminology guide, Dylan Murphy's dictionary).
  If they disagree, ask Coach T.
- Coach T's definitions beat every source. When he corrects a term, change the play, the IQ Game
  and Study hall together.
- No real player or team names in plays or game content. Universal action names that came from
  people or places (Iverson, Peja, Gortat, Spain, UCLA) are fine.
- Never set `checked: true` on a play. Review statuses in use: Draft, Source-supported (two
  published sources recorded). Coach T, 2026-12-10: do not mark anything as "Coach review
  required". Nothing is labeled as waiting for him or as approved by him. Decision Engine reads he
  has looked at are "In play". After playing the games, if he does not like a read he changes it.
- Coach T rulings already made:
  - Horns: the bigs set up higher than the elbows.
  - Elbow Scissors: the big is at the elbow, not the nail.
  - The weak side always has movement and a filled corner.
  - Help defenders are not hugged up when the ball is away, and at a freeze exactly one player is
    clearly open.
  - In a DHO the dribbler dribbles to the receiver.
  - Drift: slide to the opposite corner on a baseline drive.
  - "Hustle", "Pass" and "Shoot" are not basketball terms and stay out.
  - Down: you can Down a pick and roll, which is like Ice. A down screen is not always a pindown.
    Down, Down Screen and Pindown are three separate terms.
  - Even front and odd front describe a zone defense. Even front is usually a 2-3. Odd front is
    usually a 3-2 or a 1-3-1.
  - Two-Out, In and Out are removed and stay out.
  - Dunker Spot and Short Corner can be treated as similar. One entry, "Dunker Spot (Short Corner)".
  - Drop is not one coverage. How low the big is decides the play. Low Drop (big back at the rim):
    floater, or the pull-up before you reach him. Big comes up to stop the ball: lob over the top
    to 5. Big sits in between: pocket pass to 5 as he rolls.
  - Switch: the guard attacking the big is as right as feeding 5. Drive, pocket pass and lob are all best answers.
  - Blitz: the release can be a player flashing to the middle or the corner. A pass out of the trap is a good play.
  - Away and Screen Away are two terms. Away is the high cross screen. Screen Away is pass one way, screen the other side.
  - Other names that only help search: Ball Side (Strongside), Help Side (Weakside), Pick (Screen), SOB (SLOB), Double Down (Post Double). Reverse keeps its wide meaning: change the direction of the ball or action.
  - If a player is supposed to shoot, he has to look open. No defender stands next to the open shooter.
  - A defender goes over a screen or under it, never through it. The picture has to match what the read says.
  - ATO is not a kind of play. It is when a coach calls one. Those plays are half-court plays with a "Good out of a timeout" tag. A real ATO section needs sideline inbound (SLOB) plays.
  - Choices an athlete can tap are sky blue and lettered A, B, C. A number on the court always means a player.
  - The labs run on a shot clock: 30 for Rookie, 24 for Sixth Man.
  - Weak means sending the ballhandler to the weak hand. The weak side of the ball is a different
    thing.
  - Delay is the five-out series that starts with a pass to the trailing big at the top. It is not
    the slow-the-clock meaning.
  - Loop, Knife and X-Cut are terms he uses. Keep them even though no published source lists them.
  - Defenders switch players. Do not say they trade players. (2026-12-01)
  - Two offensive players changing spots is an Exchange. If one of them screens for the other after
    passing the other way, it is a Screen Away. Do not say they trade places. (2026-12-01)
  - In the labs, the green ring at the freeze is labeled "Open". (2026-12-01)
  - Step-out and switch are two separate reads. On the step-out (show and recover) X5 steps out to
    stop 2 while X2 works back to 2. On the switch X5 takes 2 and X2 takes 5. Both can open the rim
    for 5. The freeze has to show whether X2 is recovering to 2 or taking over the screener. (2026-12-09)
  - A switch is graded by the window the athlete can see. X5 in the passing lane to 2 and X2 not yet
    goal-side of 5, with a clean lane to 5: feeding 5 is the best read for the passer. A separate
    freeze where 2 has a clean catch and room to get downhill against X5: attacking the mismatch can
    be equally good. (2026-12-09)
  - On a top-lock, X3 starts in normal weak-side help: he can see the ball and his player and still
    recover to the corner. The top-lock tells 2 to backcut. X3 tells the passer what is open. X3
    stays home and the lane is clear: hit the cutter. X3 tags the cutter: read the corner or move the
    ball. Hugging the corner is taught as a separate defensive mistake. (2026-12-09)
  - Say "Top-lock", with "Deny the cut" as the plain words. The internal id stays `top-lock`.
    A slip is 5 leaving early, before he sets the screen. A roll to the rim is 5 setting the screen
    and then turning to the basket. The animation has to show that timing. (2026-12-09)
  - The display name is "Top-lock" in the registry, the IQ Game and Study hall. "Top Lock" stays as
    a search alias. "Deny the cut" is the plain teaching cue. (2026-12-09)
  - In a drill that tests reading the coverage, the coverage name shows after the answer or when
    the athlete asks for the hint, not before. (2026-12-09)
  - Wherever the court would say "You", it shows the athlete's avatar. (2026-12-09)
  - Every offensive player who moves has a line in their own color, so one player's movement is
    never mixed up with another's. (2026-12-09)
  - Iverson Curl: 3 lifts when X3 tags. When 2 is denied, 4 can go to the slot and screen for the
    ball handler, or flash and hit the backdoor cutter. (2026-12-09)
  - 4 and 5 can always step up and screen, or receive the ball and run a handoff. If the defense is
    trailing, that becomes a dribble handoff to 2 or 3 coming out of the corner. (2026-12-09)
  - 3's spacing: when X3 tags the cutter, 3 lifts up the sideline into the passer's window. When X3
    stays attached and 2 has a clear backcut, 3 holds the corner to keep the lane open. (2026-12-09)
  - Against a trailing defender, use the handoff when 2 or 3 can come out of the corner and take it
    tight. One big initiates and the other gets a spacing assignment. (2026-12-09)
  - X1 contains 1 and pressures the pass while staying in position to guard the drive. (2026-12-09)
  - X4 gives a quick bump and recovers when X2 is trailing and 2 has a clear curl into the lane. If
    X5 already has the curl contained, X4 stays connected to 4. (2026-12-09)
  - On the handoff, 4 spaces to the far slot when that keeps the driving lane clear and gives 3 an
    outlet. Both have to be visible on the court. (2026-12-09)
  - On 4's flash, 5 holds the opposite elbow while X5 stays attached and the backdoor lane is clear.
    If X5 leaves to tag 2, that is a separate read: 5 moves into the open passing window. (2026-12-09)
  - 5 has a step-up screen too, in a freeze of its own where the screen angle helps 1 and 4 can
    space. One big initiates the action at a time. (2026-12-09)
  - X4's miss after the bump is "Chase 2 and leave 4 open": staying with the cutter gives up the
    outlet to 4. The preferred read shows the bump and the recovery. (2026-12-09)
  - Post Splits: 2 sets the screen, then cuts to the rim when both defenders follow 1. Call that
    branch "Cut to the rim", not a slip. (2026-12-10)
  - Slip, roll, cut: keep "slip" only when the screener leaves before setting the screen. If the
    screen is already set, say "roll" or "cut" according to the movement. (2026-12-10)
  - Hammer (2026-12-10): when X3 turns to watch the ball on a baseline drive, 4 sets the flare
    screen on him and 3 fades to the corner behind it. X3's job is to see the ball and his player
    and stay connected. Ball watching gives up the hammer three. When X5 leaves to stop the drive,
    5 cuts to the rim behind him. X1 stays in the gap one step down. Dropping all the way to the
    ball gives up the kick-out. X5 has no read of his own for now.
  - Post Splits (2026-12-10): 1 comes off 2's screen to the wing. X1 goes over the split screen
    and stays with 1. On the weak side 3 exchanges with 4 and lifts to the slot. X3 stays with 3
    through the exchange. Leaving to trap the post gives up the skip pass.
  - A scored prompt is neutral ("What's your cut?"). The athlete reads the defense on the court.
    The explanation comes in the optional hint or after the choice. (2026-12-09)
  - A drill question is for one player. The selected player, the ball holder and the prompt have
    to agree on the exact frame the court freezes on. (2026-12-09)
- The IQ Game's vocabulary questions are not timed (Coach T, 2026-12-01). The clock is for decisions:
  the labs and 5 on 5. Do not add a clock to vocabulary.
- Coach T does not want a "Coach-approved" tag on anything. Record his rulings in this list and in
  the review files. Do not label content as approved by him.
- Every play shows the defense and has at least three reads.

## UX rules

- The play and its question fit on one screen on a laptop (about 1210 x 557) and on an iPhone.
- Answers sit beside the court. Step 1 and Step 2 buttons are obvious.
- IQ Game: a right answer moves on by itself. A wrong answer waits for the athlete.
  Film Room and 5 on 5 reads only move on when the athlete chooses to.
- The quote bar stays at the bottom of every page of the business website and never covers a control. It is not shown in BTC Ballers IQ (Coach T, 2026-11-30: it is a distraction there and the layout needs the room).
- The Film Room and every decision drill look like the rest of the app: square corners, the display font for headings, the orange mono label, the same buttons. No second style (Coach T, 2026-12-10).
- The Film Room does not feature a play. Every play opens from the library the same way (Coach T, 2026-12-10).
- A play moves at one pace everywhere. The Film Room and the decision drills run at the Chalkboard's teaching speed, set once in `src/lib/courtPlayback.ts` (Coach T, 2026-12-10).
- Every player on a play gets the same number of reads, offense and defense (Coach T, 2026-12-10). A round is three reads. A player with more than three authored reads gets the next ones on "Play again". A test fails if any player on any play has fewer than three.
- A branch that ends in a basket names its shooter, and the court shows the ball going in: Film Room, the labs and the Chalkboard, from one shared animation (Coach T, 2026-12-10). The shooters are listed in `src/lib/baskets.ts`. A play's own read uses the shooter in the play data. A right read that ends in a screen, a spacing move or a live pass keeps its feedback and no ball goes in. A wrong Chalkboard answer still shows what was open, without the made shot. When the athlete is on defense and gives up a basket, the rim lights white, not green.
- The game is called 3 on 3, not 3v3, wherever an athlete reads it (Coach T, 2026-12-10). The page address `/lab/3v3` stays so saved links keep working.
- Animation is clean or it is not shipped. Pulsing lights are liked. No slop.
- Copy is plain language. No em dashes. Nothing that sounds machine written.

## How to work here

- `npm run check` runs the type check, lint, tests and a production build. It must pass before a
  pull request.
- `npm test` runs the basketball content integrity tests in `tests/`. If you add a play or a term,
  the tests must still pass. If a test is wrong, fix the test in the open and say why.
- Small, surgical changes. No rewrites unless asked.
- Ask Coach T only about: new costs, production deploys, repo visibility, big product design
  changes, basketball content approval, existing athlete data, major architecture tradeoffs.
  Decide everything else and write it down.
- Codex / ChatGPT reviews this work independently. Leave commits, PR notes and docs it can inspect.

## Map

- `src/lib/plays.ts` 5 on 5 plays, reads, defense positions, play compiler
- `src/lib/quiz.ts` IQ Game terms and levels
- `src/lib/playbookGlossary.ts` Study hall
- `src/lib/diagrams.ts` small action diagrams
- `src/lib/reads.ts` Film Room reads
- `src/components/PlayBoard.tsx` The Chalkboard, `PlaybookQuiz.tsx` IQ Game, `CourtStage.tsx` the court
- `docs/` audit, plan, status, architecture, scorecard, media and license inventories
- `AOS Protocol` (separate folder on Coach T's Mac) is read only. PlayoffPerfection is a separate
  product. Do not copy from either.

## Concept IDs

- Saved progress is keyed by the concept's permanent ID. Never change an `id` in `src/lib/concepts.ts`. To rename a term, change `name` and keep the old name in `aliases`.
- `src/lib/conceptIds.ts` is a browser copy of the registry's names. After changing any name or alias, rebuild it. A test in `tests/content.concepts.test.ts` fails until the two match.

### Basketball Decision Design

Read `.agents/skills/basketball-decision-design/SKILL.md` before authoring or reviewing plays, coverage reads or court motion. The companion review sheet covers weak-side assignments, handoff geometry, timing and coaching sign-off.

Coach T's Elbow Scissors read adds a second option when X5 backs off. If 4 can lift to the outside shoulder with X4 trailing, 5 can run the dribble handoff or take the face-up shot. The receiver's spacing and the next help decision determine what follows.
