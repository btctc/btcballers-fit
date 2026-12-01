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
  published sources recorded), Coach review required (sitting in an open review batch).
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
