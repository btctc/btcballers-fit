# Architecture

## Today

- **Static site.** Next.js App Router builds every page ahead of time. One small dynamic route
  makes a personal calendar file. No database, no login, no server that stores anything.
- **Hosting.** Vercel. No environment variables are needed.
- **Content is code.** Plays, terms, diagrams and reads are TypeScript data in `src/lib`.
- **One court engine.** Half court, basket at the bottom, 10 units per foot. Sidelines at x 0 and
  500, baseline y 462, rim at (250, 413). A player path is a list of `[x, y, time]` stops and
  `courtMath.at` gives the position at any time. `CourtStage` draws it as SVG.
- **Plays compile.** A play is written as plain steps ("who goes where, who gets the pass").
  `toStage` in `plays.ts` turns steps into timed paths and places the five defenders by rule
  (`guardSpot`), unless a read puts a defender somewhere on purpose.
- **Progress** is saved in the browser under `btc-playbook-quiz-v1` and `btc-chalkboard-v1`.
- **Fonts** are files in the repo, served by us.

## Added in Phase 1

- **Concept registry** (`src/lib/concepts.ts`). One record per basketball idea with a permanent
  ID, the universal name, other names, sources and links to its Study hall entry, IQ Game term,
  diagram and play. Checked by Zod when the site builds. It is read on the server only. The page
  hands the games plain links, so phones never download the registry or Zod.
- **Possessions** (`src/lib/possession.ts`, `possessionSchema.ts`). One play against one coverage,
  in feet and beats, with nothing about how it is drawn: where each player is over time, every
  pass, every screen, the steps, the moment the athlete is asked what is open, and the answer.
  Built from the same play data the 2D court uses, and a test checks the two agree at every
  moment. This is what a 3D view or an interactive drill will read.
  - Feet: x is 0 to 50 across the floor, y is the distance out from the baseline. The rim is at
    (25, 4.9).
  - Beats: one step of a play is one beat. The screen decides how long a beat lasts.

## Decisions made in Phase 0

| Decision | Why |
| --- | --- |
| Next.js 14.1 to 16.4, React 18 to 19 | The 14 and 15 lines have open security advisories that are not being patched. 16 has none. The move needed one line of code changed. |
| Fonts moved from Google's servers into the repo | No outside request when a child opens the site, the build works without a network, and the app can run offline later. Same three fonts, same look. |
| `vercel` removed from dependencies | Never used by the code. It carried 25 advisories. |
| Vitest for tests | Free, fast, no browser needed for content checks. |
| Four React 19 lint rules set to warn | They flag working animation code. Fixing them is real work that should be reviewed, not rushed into a security patch. |
| One CI job on GitHub's standard runner | Free for public repos, well inside the free minutes if the repo goes private. |

## Where it is going (approved plan)

- **Phase 1.** One canonical concept record per basketball idea: stable ID, universal name,
  aliases, definition, purpose, cues, common mistakes, related concepts, sources and a review
  status. Checked by Zod at build time. Quiz, Study hall, diagrams and plays point at concept IDs
  instead of matching on spelling. Possession data that does not care whether it is drawn in
  2D or 3D.
- **Phase 2.** Routes per feature (`/learn`, `/study/[slug]`, `/iq`, `/chalkboard/[slug]`,
  `/film-room`), with the old `#quiz`, `#plays` and `#glossary` links still working. Search with
  Fuse.js. Interactive pick and roll.
- **Phase 3.** One 3D pick and roll with Three.js, kept only if it teaches better and runs well
  on phones.
- **Phase 4.** Local profiles by nickname, spaced repetition with ts-fsrs, import and export.
  Old saved progress is migrated, never wiped.

## Rules for adding anything

- No server-side storage, no accounts, no tracking.
- A new package needs a written reason here, a permissive license and zero cost.
- Imported files are validated before use. No `eval`, no raw HTML from data.
