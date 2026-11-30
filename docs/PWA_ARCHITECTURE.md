# BTC Ballers IQ: addresses and installing

Written 2026-11-30. What is tested says so. What is only planned says so.

## Two addresses, one site

| Address | What it is |
| --- | --- |
| btcballers.fit | The business website: programs, registration, coach, shop, contact |
| btcballers.training | BTC Ballers IQ, the training app |

Both names, and their www forms, point at the same Vercel project and the same deployment. One repository, one codebase, nothing new to pay for. Checked in Vercel on 2026-11-30.

The rules are in `src/lib/domains.ts` and run in `src/proxy.ts` before any page is drawn.

| Request | Result |
| --- | --- |
| btcballers.training/ | Sent to /playbook (Today's training) |
| btcballers.training/programs, /about, /contact | Sent to the same page on btcballers.fit |
| btcballers.fit/install | Sent to btcballers.training/install |
| btcballers.fit/manifest.webmanifest | Not found, so the app cannot be installed from the old address |
| www.anything | Sent to the plain address |
| A Vercel preview link | No redirects. Every page works on one address so it can be tested. |

Search engines: every training page names its btcballers.training address as canonical. Each address serves its own sitemap and robots file. That ends the duplicate pages the two names had before.

Which frame a page gets (marketing menu or app shell) is decided by the page's path in `src/components/SiteChrome.tsx`, not by folders. Coach T accepted that on 2026-11-30.

## Training links on the old address

Coach T, 2026-11-30: everyone starts new on btcballers.training. So the server sends every training page on btcballers.fit to the same page on btcballers.training (`routeFor` in `src/lib/domains.ts`). Shared links and bookmarks keep working. There is no "new home" screen and no question.

Progress is saved per address, so anything earned on btcballers.fit before the move is not on the new address. It is not deleted, but there is no longer a page on the old address to see it from. The earlier one-tap move that carried progress in the link was removed: nothing in a link can change what is saved.

## Athletes and what is saved

Everything the app saves goes through one file, `src/lib/device.ts`. Nothing else touches the browser's storage.

- **Athlete profiles.** A device can hold up to 8 athletes. Each has a permanent id, a nickname and a jersey number. The first athlete uses the record names the app has always used. Every other athlete's records are kept under their own id (`btc-p-<id>:<record>`), so two athletes on one phone never see or change each other's progress. `/player` adds, switches and renames. The top bar always shows who is training.
- **Makes are a list of entries.** Every tap, typed number, undo and fixed total is its own entry with a permanent id. Totals are added up from the list. Two copies of the record are put together by entry id, so loading a backup never counts a make twice and never brings back a number that was corrected.
- **Player card.** Each athlete designs an illustrated avatar (skin tone, hair, headband, any jersey colors) in `src/components/Avatar.tsx`. It is drawn from simple shapes in code: no photo, no real player, no team mark. The choices are saved with the profile.
- **Team logo.** An athlete can add a logo picture from their device. PNG, JPG or WebP only. SVG is turned away because it can carry code. The picture is redrawn small on a canvas and kept as a plain PNG (`src/lib/logo.ts`), so only pixels are stored. It is never sent anywhere, and it is only ever shown as a picture.
- **Badges.** Worked out from the athlete's records each time (`src/lib/achievements.ts`). Nothing is stored. Status: draft, Coach review required. See `docs/reviews/ACHIEVEMENTS_DRAFT.md`.
- **Backup file.** Holds one athlete's progress, plus their nickname, number, id, card design and logo. No real name is asked for.

## The install manifest

`src/app/manifest.ts`, served at `/manifest.webmanifest` on the app's address.

| Field | Value | Why |
| --- | --- | --- |
| name, short_name | BTC Ballers IQ | Coach T: one name everywhere. No shorter brand name without his approval. |
| id | /playbook | Never change it. It is how a device knows an update is the same app. |
| start_url | /playbook | The app opens on Today's training |
| scope | / | Training pages are not under one folder, so the whole address is the app. Business pages there are sent to btcballers.fit. Scope is not a security boundary. |
| display | standalone | Opens without browser bars |
| colors | #0A0A0A | The site's black |

Icons are the existing BTC Ballers logo, unchanged, centered on black: 192, 512 and 1024, a 512 maskable version with extra padding so round and squircle masks do not cut it, and a 180 Apple touch icon. Approved by Coach T from `docs/audit/icon-preview.png`. At 32px and below the wordmark is too small to read. The browser tab still uses the older favicon.

## Installing

`/install` on the app's address. It shows the steps for the device in hand first, and the rest below.

| Device | How | Tested |
| --- | --- | --- |
| iPhone, iPad | Safari, Share, Add to Home Screen | Steps written. **Not tested on a device.** |
| Android | Chrome's own install prompt, with menu steps as a fallback | Not tested on a device |
| Mac Safari | File, Add to Dock | Not tested on a device |
| Chrome or Edge on a computer or Chromebook | The browser's own install prompt | Not tested |

Where a browser offers its own install prompt (`beforeinstallprompt`), the page shows an Install button and uses it. Safari never offers one, so Safari users get written steps. Inside the installed app the page says so and offers to load a backup instead of asking to install again.

## Progress and installing

On Apple devices an installed web app keeps its own storage, apart from Safari, even on the same address. That is our understanding, not something we have tested. So the install page tells an athlete who has progress to save a backup file first and load it inside the app after. The backup carries XP, stars, mastery, review dates, answer history, solved lab coverages and the clock setting. Restoring merges and never counts an answer twice.

There is no account and no sync between devices. The install page says so.

## Offline

**Not built.** The app needs a connection. There is no service worker and nothing is cached by us. The install page says "Needs the internet for now" and nothing else about offline.

Plan for later, to be approved separately: a small service worker that caches only the training pages and their assets, versioned by build, that never caches business pages, video or sign-up forms, updates at a safe moment and never during a session, and is tested with the network turned off before anything is advertised.

## What has been tested, and how

In the build container, with a scripted Chrome pointed at both names:

- Unit tests for every routing rule (`tests/domains.test.ts`), for profiles (`tests/device.test.ts`) and for makes and merging (`tests/shots.test.ts`).
- Browser tests (`e2e/domains.e2e.ts`, `e2e/player.e2e.ts`, `e2e/shots.e2e.ts`): each address lands where it should, www and business pages redirect, the manifest and every icon load from the app's address only, every training link on the old address goes straight across, nothing in a link changes what is saved, a second athlete starts from zero and leaves the first one's records untouched byte for byte, each backup holds only its own athlete, twelve fast taps are all counted, a corrected total stays corrected after an older backup is loaded.

Not tested: any real install on any device, how the name shows under the icon, Apple's separate storage, standalone display, landscape, browser zoom, Safari's engine (it could not be downloaded in the build container), Firefox.

## Later, not now

Wrapping the same web app for the app stores (Capacitor, or a Trusted Web Activity on Android), managed installs on school devices, and a desktop package only if the installed web app proves not to be enough. All of those cost money or an account, so they wait for the pilot.
