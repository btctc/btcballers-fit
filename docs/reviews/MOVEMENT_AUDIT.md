# 5 on 5 movement audit, 2026-11-29

Asked for by Coach T after the High Pick and Roll showed the on-ball defender standing next to a
shooter who was supposed to be open.

## What was measured

All 101 possessions (every play against every coverage), by script.

**Is the shooter open at the end?** Distance from the shooter to the nearest defender:

| Distance | Before | After |
| --- | --- | --- |
| Under 3 ft | 7 | 1 |
| 3 to 4.5 ft | 8 | 2 |
| 4.5 to 6 ft | 13 | 0 |
| 6 ft or more | 73 | 98 |

The three left are on purpose: two post-ups and the switch mismatch, where the defender is meant
to be on the shooter's back.

**Does a defender go around a screen or through it?** 131 screen uses. In 64 the cutter's
defender passed within about a foot and a half of the screener.

## What changed

1. **Open shooter rule** (`toStage` in `plays.ts`). No defender ends within 6.4 ft of the open
   shooter. A defender who would be is shown beaten: on the side he came from, a step and a half
   away. A test now fails if any play breaks this.
2. **Over or under** (`toStage`). A defender placed by rule no longer runs through a screener.
   He goes over, trailing his player on the same side, unless the read says he goes under. A read
   where he gets caught leaves him on the screen. This fixed 14 of the 64.

## Not done yet

The other 50 need a play by play look. They are not all wrong:

- In many the screener is setting the screen on that defender, so contact is the point.
- In many the defender's path was drawn by hand for that read, and the rule above does not touch hand-drawn paths.

Five reads where the words and the picture still disagree. These need the path redrawn:

| Play | Read | Says | Picture shows |
| --- | --- | --- | --- |
| Iverson curl | 2 | Defender on 2 cuts under the screens | Goes over |
| Zoom | 1 | Defender on 2 trails over the top | Goes under |
| Zipper | 1 | Defender on 2 trails behind the screen | Goes under |
| Zipper | 3 | Defender on 2 runs over the top first | Goes under |
| Ram | 2 | Corner defender on 2 comes over | Goes under |

Not checked at all: the angle of the offensive cuts themselves (for example whether a curl is
tight enough, or whether a cutter comes off the screener's shoulder). That needs Coach T's eye on
each play.
