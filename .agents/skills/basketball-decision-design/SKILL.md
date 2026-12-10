---
name: basketball-decision-design
description: Author and review realistic basketball possessions, defensive coverages, read trees, and animated diagrams for BTC Ballers IQ. Use for Film Room, Chalkboard, Pick and Roll Lab, 3v3, role-based reads, playbook expansion, counters, or grading coaching decisions.
---

# Basketball Decision Design

Build a possession an athlete could actually see in a high-level game. Coach the timing of the decision and the space that makes it available.

1. Start from the current play data, recorded Coach T rulings in `CLAUDE.md`, and supplied film or verified terminology. A recreation counts as film-based only when the source supports the details. Identify new personnel, coverage and grading assumptions as coaching drafts.
2. Write the possession in beats. Start with alignment, ball ownership and defensive matchups. Identify the trigger, the coverage, the weak-side action, the cue freeze and the consequence. Name where the advantage appears and when it closes.
3. Give each offensive and defensive player a job. Author playable reads for the players with meaningful choices, including cutters, screeners, spacers, the low helper and the next rotator. Cover the remaining seats in a role-complete drill. Use separate freezes when different players would decide at different moments.
4. Give the 5v5 weak side a coordinated assignment while the main action runs. Choose an exchange, downscreen or pindown, Hammer on a baseline drive, or another lift, fill or relocation tied to an actual passing window. Time the action to occupy a real helper. Preserve corner depth, a safety outlet, and space for the drive and roll. Call out a deliberate hold when that spot pins help or preserves the only outlet. Give the rest of the weak side an assignment that fits it.
5. Give each defender a position that makes sense for ball location, assignment, distance and scheme. Show the on-ball defender's route, the screener defender's depth, and the help and recovery behind them. A switch trades assignments. A step-out buys time for the original defender to recover. When the low defender tags, show who covers the next pass.
6. Make the freeze answerable from the court. Ask a short neutral question for scored reads. Put the explicit cue in the optional hint and the review. Grade the options against the displayed spacing, timing and matchup. Accept multiple best answers when the same frame supports them. When an elbow defender backs off, allow a face-up shot if 5 has room and a dribble handoff if a teammate has a clean lift and a usable shoulder. Change the read when the receiver is denied or a second defender has taken away the exchange. Animate the result of each scored choice, including the mistake and the defender's response. Keep incomplete play adaptations in guided practice.
7. Set the tempo from how much ground the players cover. Use the shared game clock in `src/lib/courtPlayback.ts`. Mark a play step with extra time when it needs a gather, exchange, or downhill turn. Stretch the clock in teaching mode while preserving the same sequence. Play the scene continuously at game speed before stepping through individual frames.
8. Review the actual playback. Scrub setup, cue, pass release, catch and outcome. Keep player colors and labels consistent, preserve first and second passes in order, and check both the animated and reduced-motion views. Validate the court and answers together above navigation on phone, tablet and desktop. Show the inbounder and ball beyond the baseline when the play starts out of bounds. Assign a sole available role automatically and give the athlete one start button. Use a role picker when there is a real choice. When a recap opens a coaching term, give the athlete a direct route back to the same session report.

## Where to work

- `src/lib/plays.ts` owns Chalkboard play steps, reads, and the shared stage compiler. Film Room lists playable drills from this catalog.
- `src/lib/decisions.ts` owns possession, assignment, branching and consequence behavior. `src/lib/decisionLibrary.ts` registers the drills and their guided or scored reads.
- `src/lib/iversonCurl.ts` is the role-complete 5v5 example. `src/lib/pnrLab.ts`, `src/lib/sidePnrLab.ts`, and `src/lib/threeOnThree.ts` cover the other Lab surfaces.
- `src/lib/courtMath.ts` owns common geometry. Use its outside-shoulder handoff path for a true DHO. Keep a pass, a fake handoff and a keeper distinct.
- `src/components/CourtStage.tsx` and `src/components/DecisionDrill.tsx` render the shared court and read flow. Use the current assignments, player colors and session state.

Read [Possession review](references/possession-review.md) for examples and acceptance checks before marking a play ready for coaching review.
