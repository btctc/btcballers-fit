# UI and UX audit, 2026-11-30

The running app was measured, not just read. A production build ran in the build container and a scripted Chrome browser opened every route at every size below. Numbers here are lab measurements on that machine. They are not real-phone or real-network results. Nothing here was tested on a physical device.

- Routes: `/`, `/playbook`, `/iq`, `/chalkboard`, `/lab`, `/study`, `/study/drop`, `/progress`
- Sizes: 320x568, 360x640, 375x600, 375x667, 393x660, 390x844, 430x932, 768x1024, 1024x768, 1280x720, 1440x900
- Tools: Playwright for layout, axe-core 4 for accessibility rules (WCAG 2.0 to 2.2 A and AA), Lighthouse mobile for speed
- Before screenshots: `docs/audit/before-*.png`

Not covered in this pass: screens in the middle of a game (question, freeze, feedback), phone landscape, browser zoom, keyboard-only use, a screen reader, WebKit and Firefox. Those come with the sprints that change those screens.

## Findings, worst first

| # | Finding | Evidence | Where |
| --- | --- | --- | --- |
| 1 | **The top menu is too wide for small phones.** Every page scrolls sideways. | Page is 366px wide on a 320 and a 360 screen, and 771px on a 768 tablet. The last menu link is what sticks out. | Every route |
| 2 | **The top menu links are too small to tap.** | Each link is 15px tall. The target is 44. | Every route, phones |
| 3 | **On most phones there is no bottom bar.** It hides itself when the screen is under 780px tall, to give the games room. | Hidden at 320x568, 360x640, 375x600, 375x667 and 393x660. Shown at 390x844 and 430x932. | Every training route |
| 4 | **The top menu is the marketing menu.** Inside training it offers Programs, Coach, Shop and Contact, and only two of the five training parts. | Screenshots | Every training route |
| 5 | **Small label text.** | 23 to 123 pieces of text per page are 10.2px. Readable minimum is usually taken as 12. | Every route. Worst on Study hall. |
| 6 | **Three pages have no main heading.** A screen reader has nothing to announce as the page title. | No `h1` on `/iq`, `/chalkboard`, `/lab` | Those three |
| 7 | **Study hall term links are short.** | 21px tall | `/study` |
| 8 | **Low contrast on upcoming play steps.** Fixed in this pass. | axe: 4.48 to 1, needs 4.5 | `/chalkboard` |
| 9 | **Study hall list was built in a way screen readers reject.** Fixed in this pass. | axe: `definition-list`, 8 lists | `/study` |
| 10 | **Each part looks a little different at the top.** Chalkboard has an intro paragraph and a how-to box, Lab has tabs, IQ has stats. No shared place for exit, progress or clock. | Screenshots | Training routes |

What measured well:
- No sideways scroll at 375px and wider, apart from the 768 tablet.
- axe found nothing on `/`, `/playbook`, `/iq`, `/lab`, `/study/drop` and `/progress`.
- Lighthouse mobile, lab run: Playbook 97, IQ Game 91, term page 92 for performance. Accessibility 100 and best practices 100 on all three. Largest paint 0.8s, layout shift 0. Total blocking time was 190 to 390ms, which is the number to watch.

A clean axe run and a Lighthouse 100 do not mean the app is accessible. Those tools check rules a machine can check. Findings 2, 3 and 6 were not caught by them.

## What this says about the plan

Findings 1 to 4 are one problem: the training app is wearing the marketing site's menu. A proper app shell with five destinations fixes all four at once. That is why it goes first.

Findings 5 to 7 belong to the design system pass (type scale, tap targets, headings).

Finding 10 is the unified game screen.

## Not yet agreed with Coach T

- The outside directive asks for less pulsing. Coach T has said he likes the pulsing lights. His call stands until he changes it.
- The directive suggests `#60A5FA` for court controls. Coach T approved sky blue `#38BDF8` on 2026-11-29. Unchanged.
- Five destinations (Today, Study, Play, Lab, Progress) would fold IQ Game, 5 on 5 and Film Room under Play. That changes the menu he uses now, so it needs his yes.

## After the app shell, 2026-11-30

Same build container, same scripted browser, same 11 sizes, now with `/play` added. After screenshots: `docs/audit/after-*.png`.

| # | Finding | Before | After |
| --- | --- | --- | --- |
| 1 | Sideways scroll | Every page at 320, 360 and 768 wide | None on any page at any size |
| 2 | Menu links too small to tap | 15px tall | 44px or more on every menu link, button and destination |
| 3 | No bottom bar on most phones | Hidden under 780px tall | Shown at every phone size. During a game it steps aside and a 44px Menu button in the top bar opens the same five destinations. |
| 4 | Training wore the marketing menu | Programs, Coach, Shop, Contact | Training has its own frame: Today, Study, Play, Lab, Progress. The website has one Playbook link in, and the app has one link back. |
| 6 | Pages with no main heading | `/iq`, `/chalkboard`, `/lab` | Every page has exactly one |
| 8, 9 | axe rule failures | 2 | 0 on all 9 routes, phone and laptop |

Lighthouse mobile, lab run, same three pages: performance 93, 98 and 97 (was 97, 91, 92). Accessibility 100, best practices 100. Largest paint 0.8s, layout shift 0. These swing several points from run to run on the same code, so read them as "no worse", not as a gain.

Still open from the first list: 5 (10px label text), 7 (short term links in Study hall), 10 (each game looks different at the top). Those are the design system pass and the shared game screen.

New things to know:
- The top bar in the app is 49px tall. The games still leave room for the taller old menu when they scroll into place, so there is a small empty band above a game on some screens. That goes away with the shared game screen.
- On a laptop the rail takes 80px of width. Every one-screen browser test still passes at 1280x720.
- Not tested: phone landscape, browser zoom, a screen reader, WebKit, Firefox, any real device.

## The shared game bar, 2026-11-30 (late)

Finding 10, first slice. One component, `src/components/GameBar.tsx`, is now the top row of the IQ Game, the Film Room (it runs inside the IQ Game), the 5 on 5 test and the Lab: the way out on the left, what you are playing in the middle, score or progress on the right.

- The way out is a 44px or taller tap target in every game. It was a 17px line of text in the IQ Game and 5 on 5, and the Lab had no way out at all.
- Every game scrolls to the same place, just under the 49px top bar. The empty band above a game is gone.
- Every one-screen browser test still passes at 393x660 and 1280x720.

Second slice, same night:
- Every game opens the same way. `src/components/GameIntro.tsx` gives the IQ Game, 5 on 5 and the Lab the same title block and the same "How it works" box with numbered steps and one orange button.
- The shot clock is in the game bar in the Lab and in the 5 on 5 test. One component, `src/components/ShotClock.tsx`. Inside Today's Training the Lab round keeps its clock in the question box, because the session has its own bar.
- The Lab's bar shows the lab's name, never the coverage. Naming the coverage would give away the read.

Third slice, 2026-12-01:
- Inside Today's Training a lab round now shows its shot clock in the session's bar, the same place as every other game. It is no longer in the question box.
- The bar is the same height with the clock and without it (53px on a laptop and 41px on a phone in the IQ Game, 28px in the Lab and 5 on 5). Before, the clock made the bar 6px taller when it came on, so the court moved.
- The Lab's bar now lands 6px under the menu like the others. It used to land 2px under the menu's edge, with the top of the clock hidden.
- On a phone, when the clock leaves too little room to read the game's name, the name steps aside whole. It used to be cut to "P..." or "TODA...".

Closed in finding 10: the IQ Game's vocabulary questions stay untimed. Coach T ruled on 2026-12-01. The clock is for decisions, in the labs and 5 on 5. Findings 5 and 7 are untouched.

## Type and tap sizes, 2026-12-01

Findings 5 and 7. Measured the same way as the first audit: a production build in the build container, a scripted Chrome browser, every app page at 393x852 and 1280x800. Not a real device.

| # | Finding | Before | After |
| --- | --- | --- | --- |
| 5 | Small label text | 3 to 243 pieces of text per page under 12px. Most were the uppercase labels at 11.2px. | None under 12px on any app page as it opens |
| 7 | Short Study hall links | 311 tap targets under 44px: term names 21px, letters 38px, Watch it buttons 34px | None under 44px in the glossary |

How:
- The label style went from 11.2px to 12px. Its letter spacing came in from 0.2em to 0.14em, so a label is exactly as wide as before. The style is shared, so labels on the business website changed the same way.
- Seven other spots under 12px went to 12px: the If and Then tags and the Test me line in 5 on 5, the day numbers on the makes calendar, the axis on the makes chart, the New tag on the Lab page, and the "Same play. New player." tag in the Film Room.
- Study hall letters are 44px boxes. Term names and Watch it buttons kept their size and reach past their own edges, so the page is not longer.
- Also raised to 44px: Back a step, Next step and the speed button in 5 on 5, "Study hall" at the top of a term page, the two buttons at the bottom of a term page, "What is a badge?", and the old shot tracker link.

Left as they are, on purpose:
- The words under the 30 check-in faces are 9.3px to 10.9px. Coach T's rule is all 30 faces on one phone screen with the whole word showing, and a browser test holds that. At 12px the long words do not fit five across. Changing it means fewer faces per row and a taller screen, which is his call.
- The business website's top menu (11px on small phones) and the name under a quote in the quote bar (10.4px). Both were tuned to fit small phones and are not part of the app.
- The three links in the app's footer sentence (17px tall) and links inside sentences. Stretching them makes them overlap when the line wraps.
- The daily goal box is 36px tall. It sits inside its own label, so the whole row is the tap area.

Found while measuring, not changed: about 79 labels are written to be orange (`label text-btc-orange`) but show gray. The label style sets its own gray after the color is applied, so the gray wins. That is how the app has looked all along, so it was left alone. The label on the white player card is the same gray on white, which is low contrast. Coach T decides whether labels should be orange, gray, or a mix.

Two browser tests keep this closed: no text under 12px on any app page as it opens, and no glossary tap target under 44px.

