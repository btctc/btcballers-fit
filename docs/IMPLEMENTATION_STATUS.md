# Implementation status

Updated: 2026-11-29. Branch: `develop` (not yet pushed). Production is untouched at `5fd9bc0`.

## Phase 0: foundation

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

Phase 1, starting with the concept schema and the first review batch of 20 concepts.
