# Baseline audit

Date: 2026-11-29. Starting point: commit `5fd9bc0` on `main`.
Everything here was run for real in a clean Linux workspace with Node 22. Where something could
not be run or checked, it says so.

## What was there

| Item | Finding |
| --- | --- |
| Framework | Next.js 14.1.0, React 18, TypeScript, Tailwind 3 |
| Pages | Home, Programs, Playbook, About, Contact, two calendar feeds |
| Source size | About 6,800 lines in `src/lib` and `src/components` |
| Tests | None |
| CI | None |
| Lint | No lint config in the repo |
| Docs | README only. Its deploy steps said push to `main`, then `vercel --prod` |
| Secrets | None tracked. `.env` is ignored. No API keys in code. |
| Data collection | None. Two localStorage keys hold game progress in the browser. |

## Basketball content counts

| Content | Count |
| --- | --- |
| 5 on 5 plays | 33 (half court 19, early offense 3, ATO 4, BLOB 4, coverages 3) |
| Reads across those plays | 101 (every play has at least 3) |
| IQ Game terms | 132 across 7 levels |
| Study hall terms | 172 |
| Action diagrams | 58 |
| Film Room reads | 6 |
| Plays marked Coach-approved | 0 |

## Security advisories

`npm audit --omit=dev` at the start: **43 advisories (2 critical, 25 high, 16 moderate).**

- 25 of them came from the `vercel` command line tool being listed as a site dependency. The site
  code never imports it.
- The rest came from Next.js 14.1.0 and `sharp`.
- The newest Next.js 14 release (14.2.35) is still flagged. The 14 and 15.0 to 15.5.28 lines have
  open advisories, including three rated critical in the image optimizer. Only Next.js 16 is clean.

After Phase 0: **0 advisories**, production and dev (`npm audit`, run and confirmed).

How real was the risk? The site is static pages on Vercel with no login, no forms that post to a
server and no database, so most of those advisories had little to attack. The image optimizer
ones were the relevant ones because the site does use `next/image`.

## Build, types, lint

| Check | Before | After Phase 0 |
| --- | --- | --- |
| Type check | Pass | Pass |
| Production build | Failed in a workspace with no access to Google Fonts. Passes on Vercel. | Pass with no network |
| Lint | Not configured | 0 errors, 21 warnings |
| Tests | None | 543 pass |

The 21 lint warnings: 20 are older patterns in the animation code that the React 19 rules now
flag (reading or writing a ref during render, setting state inside an effect). They work today.
They are warnings, not hidden, and are listed as debt below. 1 is a plain `<img>` for a YouTube
thumbnail.

## Defects the new tests found

1. **Zoom Action, read 2 ("defender cuts under the handoff").** Player 2 finished 4 units from
   player 5, so the two markers were drawn on top of each other. Fixed by moving 2's catch and
   shoot spot to just behind 5. One coordinate changed. No basketball meaning changed.
2. **Eight IQ Game terms cannot be found in Study hall under the same name:** 45 Cut, Drag Screen,
   Brush Screen, Screen Angle, Empty Corner, UCLA Cut, Iverson Cut, BLOB. Study hall files them
   as Forty-Five Cut (45 Cut), Drag, Brush, Empty, UCLA, Iverson and Baseline Out of Bounds (BLOB).
   Screen Angle is not in Study hall at all. Not fixed here on purpose. This is the exact problem
   Phase 1 solves with one concept ID and a list of aliases per concept. A test now holds the list
   so it can only shrink.

## Browser checks (after Phase 0, local production build)

Run with headless Chrome at 1210 x 557 (laptop) and 390 x 844 (iPhone) on all five pages.

| Check | Result |
| --- | --- |
| Console errors | None from our code. (The YouTube thumbnail could not load inside the test sandbox.) |
| Sideways scrolling | None on any page at either size |
| 5 on 5: Step 1 runs, Step 2 opens the read question | Works |
| IQ Game: start a level, question and four answers appear | Works |
| Requests to outside sites | Only YouTube on the home page. Fonts now come from our own site. |
| Accessibility scan (axe, WCAG 2 A and AA) | 4 text items on Playbook at 4.48:1 contrast. The rule is 4.5:1. Nothing else. |

## Lab performance (Lighthouse, phone setting, local build)

These are lab numbers from a slow simulated phone. They are for comparing against later runs,
not a promise of what families see.

| Page | Performance | Accessibility | Best practices | SEO | Largest paint | Page weight |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 68 to 73 | 100 | 96 | 100 | 7.7 to 9.4 s | about 1.5 MB |
| Playbook | 95 to 99 | 97 | 96 to 100 | 100 | 0.9 to 1.0 s | about 0.4 MB |

Two runs were taken, so each cell shows the range. The home page is slow to show its main photo
on a phone. The five video cover images (170 to 230 KB each) are the heaviest things on it.
I tried the standard one-line fix for the hero photo, could not show a clear gain, and took it
back out. It stays on the list.

Not measured: the live site at btcballers.fit (the workspace cannot reach it), and real phones.

## Debt and risks, most important first

1. **Hosting plan and repo visibility are not verified.** See `IMPLEMENTATION_STATUS.md`.
2. **Media rights.** See `MEDIA_INVENTORY.md`. This blocks licensing, not development.
3. **Content is split across four files with no shared ID.** The eight mismatches above are the
   symptom. Phase 1.
4. **Two big components.** `PlaybookQuiz.tsx` is 1,031 lines and `PlayBoard.tsx` is 628. They mix
   game rules, storage and layout, which makes them hard to test. Split when Phase 2 touches them.
5. **20 React 19 lint warnings** in animation code.
6. **Home page largest paint** on phones.
7. **Contrast** on four small labels in the Playbook.
9. **IQ Game answers on a short screen.** Found 2026-11-29 while checking the phone nav: on a
   1210 x 557 laptop the bottom row of answers is clipped by about 10 to 20 px, and on a
   375 x 667 phone the fourth answer is below the fold. It was like this before the nav was added.
   Fixed the same day: on a short screen the big word, the gaps and the answer rows give up a
   little room. Measured after the fix: all four answers on screen at 1210 x 557, 375 x 667,
   390 x 844 and 1440 x 900, four sample questions each.
8. **No browser tests in CI yet.** The browser checks above were run by hand with a script.
   Playwright in CI comes at the first Phase 2 milestone.
