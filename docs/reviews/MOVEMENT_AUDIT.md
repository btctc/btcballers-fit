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

## Batch 1, 2026-11-29: cut angles

A second script measured how close each cutter passes to the screener. Under about a foot and a
half means the cutter runs through him. Eight screens failed. All eight are fixed:

| Play | What was wrong | Fix |
| --- | --- | --- |
| Zoom | 2 ran through 4's pindown | 4 sets it a step lower and inside. 2 comes off his shoulder. The trailing defender follows on 2's side. The defender who goes under now goes under. |
| Pindown coverages | Same pindown, same problem | Same fix. The "shoot the gap" defender now goes under the screen, not through it. |
| Stagger slip | 2 ran through the first screen | 4 sets it a step lower and inside. |
| Stagger twirl | 5 dove through 2 | 5's dive goes around him. |
| Ram | 5 and the screener crossed paths as 2 cleared out | 5 comes off the lane side of the screen. His defender trails on the same side. |
| Exit screen | No room between the screener and the baseline | 4 screens a step off the baseline. The defender who stays with 2 trails him instead of cutting through. |
| Box cross | 5 ran through the cross screen | 5 goes baseline side of it. |
| Box screen the screener | Same cross screen | Same fix. |

Also fixed: Zipper read 1 (the trailing defender now follows on the cutter's side) and Iverson
curl read 2 (the defender who goes under now ends up waiting in the lane, as the read says).

Two of the five word-versus-picture flags from the first pass were false alarms. In Zipper read 3
the defender does beat 2 to the slot around the screen. In Ram read 2 "comes over" means help
from the corner, not going over a screen.

Still to look at: 14 screens where no cutter passes close at all. Most are on purpose (a backdoor
cut, a slip, a rejected screen), but each needs a look. And nothing here judges whether a cut is
the cut Coach T teaches. Picture for his review: movement-batch-1.png.

## Batch 2, 2026-11-29: ball screens and the twirl

| Play | What was wrong | Fix |
| --- | --- | --- |
| Horns Twist | 1 dribbled through 4 on the second screen | 1 comes off 4's top shoulder. The defender goes under 4, not through him. |
| Miami (all three reads) | 2 dribbled straight through 5's ball screen | 2 goes over the top of the screen. The defender trails over. |
| Oklahoma | 1 clipped the second drag screen | 1's path is a little higher. |
| Stagger Twirl | 4 clipped 5 on the twirl, and two defenders stood on the same spot | 4 comes off 5's outside shoulder. The helper stands deeper in the lane. |

After batches 1 and 2 no cutter or ballhandler passes through a screener. Two are still tight
(about a foot): Floppy read 1 and Stagger Slip read 2.

Screens where nobody passes within about 4 feet, checked one by one:
- On purpose (backdoor, slip, reject, top lock, Ice): Veer 2, Drag Wide Pin 2, Stagger Slip 3, Pindown coverages 2 and 3, Hammer 2 and 3, Side pick and roll Ice, the first Stagger Twirl screen from 5.
- Loose, about 4 feet, to tighten in batch 3: Horns Flare Dive, Spain, Flare the Flarer, Peja, Box Lob, Elevator.

Line BLOB (Coach T, 2026-11-29): it had no screen in it. Now 4 turns and screens the defender on 5, 5 steps to the ball, and 4 cuts to the opposite block. Reads: defender caught on the screen (5 open), defender fights over and gets in front while the corner defender sinks (2 open in the corner), the two defenders switch (4 open on the other block).

## Batch 3, 2026-11-29: cutters running wide of the screen

| Play | What was wrong | Fix |
| --- | --- | --- |
| Horns Flare Dive | 1 passed about 4 ft above 4's ball screen, and 4 faded about 4 ft off 5's flare | 4 screens higher, so 1 comes off his shoulder. 5 sets the flare higher, so 4 fades right behind it. |
| Spain | 1 passed about 4 ft above the ball screen, and 5's roll clipped the back screener | 5 screens higher. 5 rolls a step wider around 2. |
| Flare the Flarer | 2 faded a little wide of 5's flare, and the caught defender stood on top of the screener | 5 sets the flare higher. The caught defender stands beside the screen. |
| Peja | 3 cut about 3.5 ft off 2's back screen | 2 sets the back screen a step lower and wider, so 3 rubs off it. |

Checked and left alone:
- Box Lob: the measurement was a timing artifact. 2 cuts right off 4's back screen.
- Elevator: 2 runs between 4 and 5 before the doors close. That gap is the play.
- Floppy read 1 and Stagger Slip read 2: about a foot off the screener, which is shoulder to shoulder.

Every screen in the 5 on 5 has now been measured. What a script cannot judge is still open:
whether each cut is the cut Coach T teaches.
