# Quality scorecard

Rules for this file: every line is a yes or no question that a command or a named person can
answer. No opinion scores. A box is ticked only with evidence from a real run, and the evidence
is named. Nobody grades their own work here: Codex reviews the engineering lines, Coach T owns
the basketball lines.

Last filled in: 2026-11-29, Phase 0.

## Engineering

| # | Criterion | How it is checked | Status | Evidence |
| --- | --- | --- | --- | --- |
| E1 | Type check passes | `npm run typecheck` | Yes | Run 2026-11-29 |
| E2 | Lint has 0 errors | `npm run lint` | Yes | 0 errors, 20 warnings |
| E3 | Lint has 0 warnings | `npm run lint` | No | 20 open |
| E4 | All tests pass | `npm test` | Yes | 1,507 of 1,507 at `b49551d` |
| E5 | Production build passes with no network | `npm run build` | Yes | Run 2026-11-29 |
| E6 | 0 known advisories | `npm audit` | Yes | 0 found |
| E7 | CI runs on every push and pull request | GitHub Actions tab | Yes | `main`, `develop`, `phase-*`. Coach T confirmed green 2026-11-29 |
| E8 | No secrets in the repo | CI secret scan | Yes | The scan used to match its own patterns. Fixed 2026-11-29 and tested with planted fake keys |
| E9 | Browser tests run in CI | Playwright job | Yes | 17 tests at two screen sizes: 33 pass, 1 skipped on purpose |
| E10 | No console errors on any page | Browser script | Yes | 5 pages, 2 screen sizes |

## Product and UX

| # | Criterion | How it is checked | Status | Evidence |
| --- | --- | --- | --- | --- |
| U1 | No sideways scroll at 390 px and 1210 px | Browser script | Yes | 5 pages |
| U2 | 5 on 5 play and question fit one laptop screen | Screenshot at 1210 x 557 | Yes | `docs/baseline/laptop-5on5-test.jpg` |
| U3 | Accessibility scan has 0 violations | axe, WCAG 2 AA | No | 4 contrast items on Playbook |
| U4 | Playbook lab performance 90 or higher | Lighthouse phone | Yes | 95 and 99 |
| U5 | Home lab performance 90 or higher | Lighthouse phone | No | 68 and 73 |
| U6 | Checked on a real iPhone | Coach T or a tester | Partly | Coach T found and reported five layout problems on his iPhone on 2026-11-29. All five are fixed and covered by browser tests. No full pass yet |
| U7 | A new athlete can start a game without help | Watch 3 kids try it | Not yet | |

## Basketball content

| # | Criterion | How it is checked | Status | Evidence |
| --- | --- | --- | --- | --- |
| B1 | Every play has 5 players, a defense and 3 or more reads | Content tests | Yes | 33 plays, 101 reads |
| B2 | Every read ends with the shooter holding the ball | Content tests | Yes | |
| B3 | No two players finish on the same spot | Content tests | Yes | After the Zoom fix |
| B4 | No duplicate terms or duplicate definitions | Content tests | Yes | |
| B5 | Every game term can be studied in Study hall | Concept registry tests | Yes | All gaps closed |
| B6 | No real player or team names in game content | Content tests | Yes | Word list check only |
| B7 | Every concept has two sources recorded | Phase 1 data | No | Sources are not stored per concept yet |
| B8 | Plays approved by Coach T | Coach T | 0 of 33 | |
| B9 | Concepts taken through a review batch with Coach T | Review files | 160 of 171 | Batches 1 to 8 closed. No Coach-approved tag is used, at his request. |

## Business readiness

| # | Criterion | How it is checked | Status |
| --- | --- | --- | --- |
| R1 | Hosting plan allows commercial use | Vercel dashboard | Yes, per Coach T: he upgraded to Vercel Pro on 2026-11-30. Not yet confirmed by Claude in the dashboard. |
| R2 | Every photo and video has confirmed rights | `MEDIA_INVENTORY.md` | 0 confirmed |
| R3 | Copyright holder name confirmed | Coach T | Not yet |
| R4 | No personal data collected | Code review | Yes |
