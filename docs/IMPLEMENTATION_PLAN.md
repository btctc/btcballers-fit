# Implementation plan

Approved by Coach T after review with Codex. Each phase ends with a pull request, a filled in
scorecard and a short report. Nothing reaches production without Coach T's yes.

| Phase | What gets built | Done when |
| --- | --- | --- |
| 0. Foundation | `develop` branch, audit, security patches, tests, CI, hosting checks, baseline measurements, this documentation, three working skills | `npm run check` passes, CI is green on GitHub, hosting questions are answered |
| 1. Knowledge | One canonical record per concept with ID, aliases, sources and review status. Zod checks. Quiz, Study hall, diagrams and plays linked by ID. Possession data that works for 2D and 3D. First review batch of 20 concepts for Coach T. | The 8 known gaps are gone and Coach T has returned batch 1 |
| 2. Experience | Premium UI, phone bottom nav, a route per feature with old links still working, dashboard, search, better Chalkboard, interactive 2D pick and roll, decision grading (Optimal, Strong, Acceptable, Risky, Poor) | Scorecard U lines are Yes, including a real iPhone check |
| 3. 3D proof | One flagship 3D pick and roll, 5 on 5, three cameras, coverages, in step with the 2D view | It teaches better than 2D in a test with athletes and holds a smooth frame rate on a mid range phone. If not, it is cut. |
| 4. Learning engine | Local nickname profiles, diagnostic, spaced repetition, mastery states, recommendations, import and export, old progress migrated | An athlete's saved progress survives the upgrade |
| 5. Depth | Film Room growth, Court Vision, game situations, coverage lab | |
| 6. Coach tools | Play builder, coach tools, video, installable app | |

## Fixed constraints

No accounts. No server database. No paid services. No tracking. Proprietary code.
Universal basketball terms, checked against two sources, with Coach T's word final.

## Stack

Next.js, React, TypeScript, Tailwind, the existing SVG court, Zod, Fuse.js, ts-fsrs, Vitest,
Playwright at milestones, browser APIs, localStorage. Three.js only for Phase 3.

## Open content work carried forward

- Plays known only by a compound title, and all SLOB plays, wait for a clip or a step by step
  description from Coach T.
- About 20 action terms still have no "Watch it" diagram.
- Terms not yet verified against a source: Loop, Knife, X-Cut, Even Front, Two-Out, Specials,
  Up, In, Out.
