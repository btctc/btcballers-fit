# Third party software and fonts

Checked on 2026-11-29 from the installed packages. Nothing here costs money. Nothing here is
copyleft (no GPL or AGPL), so none of it forces our own code to be open.

## Ships to visitors (runtime)

| Package | Version | License | Why we use it |
| --- | --- | --- | --- |
| next | 16.4.6 | MIT | The web framework |
| react | 19.3.1 | MIT | UI |
| react-dom | 19.3.1 | MIT | UI |
| sharp | 0.35.6 | Apache-2.0 | Image resizing at build time |
| zod | 4.x | MIT | Checks the concept registry at build time, and later any imported file |
| fuse.js | 7.5.0 | Apache-2.0 | Study hall search that forgives typos |
| three | 0.187.0 | MIT | Draws the 3D court. Loaded only when an athlete switches the lab to 3D |
| @react-three/fiber | 9.8.2 | MIT | Lets React drive three, so the 3D court uses the same state as the 2D court |
| @types/three (dev) | matches three | MIT | Type checking for three |
| @playwright/test (dev) | 1.65.x | Apache-2.0 | Browser tests: opens the real pages at phone and laptop sizes. Free, no account. Not shipped to athletes |

## Build and test tools only (never shipped)

| Package | Version | License |
| --- | --- | --- |
| typescript | 5.9.3 | Apache-2.0 |
| tailwindcss | 3.4.19 | MIT |
| postcss | 8.5.34 | MIT |
| autoprefixer | 10.5.0 | MIT |
| eslint | 10.16.0 | MIT |
| eslint-config-next | 16.4.6 | MIT |
| vitest | 5.1.2 | MIT |
| @types/node, @types/react, @types/react-dom | 22.x / 19.x | MIT |

## Fonts (files in `src/app/fonts/`, served from our own site)

| Font | Use | License |
| --- | --- | --- |
| Anton | Headlines | SIL Open Font License 1.1 |
| Inter | Body text | SIL Open Font License 1.1 |
| JetBrains Mono | Labels and numbers | SIL Open Font License 1.1 |

The Open Font License allows commercial use and bundling. It does not allow selling the font
files by themselves.

## Removed in Phase 0

- `vercel` (the command line tool) was listed as a site dependency. The site never used it in
  code, and it pulled in 25 of the 43 advisories. Use `npx vercel` when a deploy is approved.

## Rule

Add a package only when it has a written reason in `docs/ARCHITECTURE.md`, a permissive license
and no cost. Add it to this table in the same pull request.
