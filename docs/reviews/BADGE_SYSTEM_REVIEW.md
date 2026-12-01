# Badge system: first review

Date: 2026-11-30. Status: Draft. Concept artwork for Coach T's review. Not final production art.

Brief: "BTC Ballers IQ Premium Achievement Badge Design System" (Coach T, 2026-11-30).

## What is built

One component, `src/components/BadgeIcon.tsx`, draws every badge from separate parts:

| Part | Choices |
|---|---|
| Family (the shape) | medal, shield, hex, diamond, medallion, crest |
| Symbol (the picture) | 28 drawings, 14 of them the ones named in the brief |
| Tier (the metal and the detail) | Bronze, Silver, Gold, Platinum, Diamond |
| State | locked, in progress, earned, featured |
| Progress | 0 to 1, drawn on the edge |
| Small version | `simple`, for 24 and 32 pixels |
| Banner | signature badges only |

Each tier adds something, it is not only a new color: Silver adds an engraved inner line, Gold adds engraved ticks, Platinum adds four studs, Diamond turns the studs into cut gems and adds facets.

The list of badges is one registry with permanent ids: `src/lib/achievements.ts`. Badges are worked out from the athlete's record, so nothing can be handed out twice by a refresh or a restored backup.

The 21 badges already in the app now use this renderer: Shooting on the medal, Knowledge on the shield, Reads on the hex.

## Not built yet. Each one waits on a decision.

1. **Consistency, Character and Exceptional badges.** The shapes exist. No badge uses them, because nothing is defined to earn. Two rules already in force get in the way: nothing is awarded for days in a row, and nothing is awarded for a feelings check-in. Coach T has to say what record earns a Consistency badge and a Character badge.
2. **The new names in the brief** (Touch Specialist, Floor General, Defensive Mind and the rest). The pictures are drawn. The earning rules are not written. Each needs a number from Coach T.
3. **"Do not imply shooting proficiency solely from made-shot volume."** Today's Mid-Range Game, Finisher and Charity Stripe are earned by volume only. Either rename them to say volume (for example "1,000 Mid-Range Makes") or wait until the tracker records attempts.
4. **Tiers per achievement.** The brief wants one achievement to climb five tiers. Today each badge has one fixed tier. Coach T sets the five numbers for each.
5. **Featured badges on the player card.** Shown as a mock. Needs one small saved record (three badge ids) per athlete.
6. **Earned dates.** Badges are worked out fresh each time, so no date is kept today. Needs a small saved record of the first day each badge was seen.
7. **PNG export.** The art is SVG, so a transparent PNG can be made on the device with no new service. Not built.
8. **The reveal.** Today a new badge pops once, about 600 ms, and respects reduced motion. The metal sweep and the "at the end of a session" timing are not built.
9. **Hall of Fame.** Concept only. Nothing awards it.
10. **Filter by category** in the collection. Not built. The collection is grouped by family today.
