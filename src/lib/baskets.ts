// Which decision branches end in a made basket, and who shoots it (Coach T, 2026-12-10).
//
// A branch is here when the court, after that choice, finishes with an open shot or a finish at
// the rim. A branch that ends in a screen, a spacing move, or a pass that leaves the possession
// live is not here: the athlete still gets the right-read feedback, and no ball goes in.
// A defender's wrong read can end in a basket too. That basket belongs to the offense.
//
// The key is the possession, the player deciding, and the label of the choice. The value is the
// shooter. tests/baskets.test.ts fails if a key matches no branch, or if the shooter is not the
// player holding the ball when that branch ends.
import type { Choice, Drill } from "@/lib/decisions";

const shots = (possession: string, list: Record<string, string>): [string, string][] => Object.entries(list).map(([branch, shooter]) => [`${possession}/${branch}`, shooter]);

export const BASKETS: Record<string, string> = Object.fromEntries([
  // ---- Elbow Scissors ----
  ...shots("elbow-scissors:roles-up", { "x5/Back off into the lane": "5", "x3/Leave 3 to help at the rim": "3", "4/Stay in the corner": "2" }),
  ...shots("elbow-scissors:roles-lift", { "x5/Stay back in the lane": "5" }),
  ...shots("elbow-scissors:roles-handoff", { "x5/Stay back at the rim": "4", "x3/Leave 3 to help at the rim": "3" }),
  ...shots("elbow-scissors:roles-downhill", { "4/Pull up before you reach X5": "4" }),
  ...shots("elbow-scissors:roles-recover", { "x3/Stay in the lane": "3" }),
  // ---- Post Splits ----
  ...shots("post-splits:split-screen", { "1/Come off 2's screen to the wing": "1", "x1/Stop and watch the post": "1", "3/Exchange with 4: lift to the slot": "1", "2/Hold the screen until 1 is past you": "1" }),
  ...shots("post-splits:weak-side-trap", { "x3/Leave 3 to trap the post": "3" }),
  ...shots("post-splits:screener-rim", { "2/Cut to the rim": "2" }),
  ...shots("post-splits:post-wing", { "5/Pass out to 1 on the wing": "1", "x1/Stop and watch the pass": "1" }),
  ...shots("post-splits:post-rim", { "5/Hit 2 cutting to the rim": "2", "1/Stay wide on the wing": "2", "3/Stay in the slot": "2", "x3/Leave 3 to chase 2": "3" }),
  ...shots("post-splits:post-skip", { "5/Skip it to 3 on the weak side": "3", "1/Stay wide on the wing": "3", "2/Stay where the screen was": "3", "3/Stay in the slot with your hands ready": "3", "x1/Go join the trap": "1", "x3/Stop halfway back to 3": "3" }),
  // ---- Iverson Curl ----
  ...shots("iverson-curl:trail", { "2/Curl tight around 5 to the rim": "2", "1/Hit 2 on the curl": "2", "x2/Leave him to go for the steal": "2", "x4/Stay connected to 4": "2", "x3/Run into the lane early": "3", "x3/Hug the corner": "2" }),
  ...shots("iverson-curl:under", { "2/Stop on the wing": "2", "1/Hit 2 on the wing": "2", "x2/Stay in the lane": "2" }),
  ...shots("iverson-curl:step-out", { "5/Roll to the rim": "5", "1/Hit 5 rolling to the rim": "5", "x5/Stay with 2": "5" }),
  ...shots("iverson-curl:switch-slip", { "1/Hit 5 slipping to the rim": "5", "5/Slip to the rim": "5", "x2/Keep chasing 2": "5" }),
  ...shots("iverson-curl:top-lock", { "4/Flash to the ball, then hit 2 on the backcut": "2", "5/Hold the opposite elbow": "2" }),
  ...shots("iverson-curl:top-lock-x3-home", { "1/Hit 2 on the backcut": "2", "x3/Hug the corner": "2", "3/Hold the corner": "2" }),
  ...shots("iverson-curl:top-lock-x3-tags", { "1/Pass to 3 lifting out of the corner": "3", "3/Lift up the sideline into the passer's window": "3", "x3/Leave 2 now and run back to 3": "2" }),
  ...shots("iverson-curl:top-lock-x5-tags", { "5/Move into the open window for 4's pass": "5", "4/Hit 5 in the open window": "5" }),
  // The step-up screen is not here for 5 or 4: it ends with 1 coming off the screen, still live.
  ...shots("iverson-curl:top-lock-step-up", { "x1/Go under the screen": "1" }),
  // ---- Zoom ----
  ...shots("zoom:roles-under", { "2/Stop behind the handoff and shoot": "2" }),
  ...shots("zoom:roles-step-up", { "2/Run through and let 5 keep it": "5" }),
  ...shots("zoom:roles-contain", { "x5/Stay with 5 on the roll": "2", "x5/Run out at 2 above the foul line": "5" }),
  ...shots("zoom:roles-recover", { "x5/Stay with 2": "5" }),
  // ---- Hammer ----
  ...shots("hammer:hammer-coming", { "4/Set the flare screen on X3": "3", "3/Fade to the corner behind 4's screen": "3", "x3/Turn and watch the ball": "3" }),
  ...shots("hammer:help-choices", { "x1/Drop all the way to the ball": "1" }),
  ...shots("hammer:big-leaves", { "5/Cut to the rim behind X5": "5" }),
  ...shots("hammer:driver-hammer", { "2/Baseline pass to 3 in the corner": "3", "5/Stay at the elbow": "3", "x3/Stop and watch the pass": "3" }),
  ...shots("hammer:driver-big", { "2/Drop it off to 5 cutting to the rim": "5", "3/Stay on the wing": "5", "4/Stay where you are": "5", "x3/Leave 3 to help on 5": "3", "x1/Drop all the way to the ball": "1" }),
  ...shots("hammer:driver-top", { "2/Kick it out to 1 at the top": "1", "3/Stay on the wing": "1", "4/Stay where you are": "1", "5/Stay at the elbow": "1", "x1/Stay on the ball": "1" }),
  // ---- Line ----
  ...shots("line:caught", { "3/5 in front of the ball": "5", "5/Step to the ball in front of the rim": "5", "x5/Trail behind the screen": "5", "2/Stay wide in the corner": "5", "4/Hold the screen until 5 is past you": "5", "x2/Stay in the corner with 2": "5" }),
  ...shots("line:fronted", { "3/2 in the corner": "2", "2/Stay wide in the corner, hands ready": "2", "x2/Sink into the lane": "2", "5/Hold X5 on your hip and stay inside": "2", "4/Stay on your block and keep X4 with you": "2", "x5/Slide behind 5": "5" }),
  ...shots("line:switch", { "3/4 on the other block": "4", "4/Open to the ball on the other block": "4", "5/Clear out toward the corner side and take X4 with you": "4", "2/Stay wide so 4 has the block alone": "4", "x5/Stay behind 4": "4", "x2/Run across to help on 4": "2" }),
  // ---- 3 on 3 Lab ----
  ...shots("three-on-three:pnr-drop", { "1/Take the balanced pull-up": "1" }),
  ...shots("three-on-three:pnr-switch", { "x1/Keep chasing the ball": "2" }),
  // Checked against the court on 2026-12-10: who has the ball when the action ends, how far he is
  // from the rim, and how far the nearest defender is. The handoff's "edge to the rim" ends 14 feet
  // out with X2 still below it, so it stays live. A kickout that ends at a catch stays live too.
  ...shots("three-on-three:dho-under", { "x2/Jump to the receiver and leave the giver": "2" }),
  ...shots("three-on-three:give-go-overplay", { "1/Cut behind X1 to the rim": "1", "2/Lead the cutter into space": "1", "3/Stay wide for the kickout": "1" }),
  ...shots("three-on-three:give-go-help", { "x1/Follow directly behind and reach": "1", "x3/Stay glued to the corner": "1" }),
]);

// The Pick and Roll Lab and the Side Pick and Roll Lab: lab, coverage, choice. A choice that
// gets the ball out of a trap, or gets downhill with the read still to make, leaves the
// possession live and is not here.
export const LAB_BASKETS: Record<string, string> = Object.fromEntries([
  ...shots("pnr/low-drop", { shoot: "1", floater: "1" }),
  ...shots("pnr/drop-up", { lob: "5", pocket: "5" }),
  ...shots("pnr/drop-between", { pocket: "5", shoot: "1", floater: "1" }),
  ...shots("pnr/switch", { drive: "1", pocket: "5", lob: "5" }),
  ...shots("pnr/under", { shoot: "1" }),
  ...shots("side-pnr/ice-low", { pullup: "1" }),
  ...shots("side-pnr/cheat", { rim: "1", pullup: "1" }),
  ...shots("side-pnr/switch", { rim: "1", middle: "1", snake: "1", throwback: "5" }),
]);
export const labShot = (lab: string, coverage: string, choice: string | null | undefined): string | undefined => (choice ? LAB_BASKETS[`${lab}/${coverage}/${choice}`] : undefined);

export const basketKey = (possessionId: string, actor: string, choice: Pick<Choice, "label">) => `${possessionId}/${actor}/${choice.label}`;
// Put the shooter on each branch that ends in a basket.
export const withBaskets = (drill: Drill): Drill => ({
  ...drill,
  possessions: drill.possessions.map((p) => ({
    ...p,
    decisions: p.decisions.map((d) => ({
      ...d,
      choices: d.choices.map((c) => {
        const shot = BASKETS[basketKey(p.id, d.actor, c)];
        return shot ? { ...c, shot } : c;
      }),
    })),
  })),
});
