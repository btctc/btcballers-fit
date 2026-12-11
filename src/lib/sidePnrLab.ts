// The Side Pick and Roll Lab. You have the ball on the wing and 5 comes to screen.
//
// The looks and the best plays are Coach T's (docs/reviews/SIDE_PNR_LAB.md, 2026-11-29):
//   Ice, big low            -> take the sideline, floater or pull-up before the big. Or flip the screen.
//   Ice, big comes up       -> throw it back to 5 in the middle. He plays 4 on 3.
//   Defender cheats over    -> reject the screen and drive baseline.
//   Drop                    -> use the screen to the middle, or snake it.
//   Switch                  -> feed 5 with the guard on him, or attack the big yourself.
//
// REVIEW STATUS: draft. Every grade that is not Optimal, the when / where / why lines, and how the
// flip and the snake are drawn are Claude's, waiting on Coach T.

import type { StagePlay } from "@/components/CourtStage";
import { leftWeakSideExchange, toStage, type Play, type Step } from "@/lib/plays";
import { toPossession, type Possession } from "@/lib/possession";
import type { Grade, Lab, LabCoverage, Outcome } from "@/lib/pnrLab";

type Go = NonNullable<Step["go"]>;

const choices = [
  { id: "pullup", label: "Sideline, pull up" },
  { id: "rim", label: "Reject, drive baseline" },
  { id: "middle", label: "Use the screen, middle" },
  { id: "snake", label: "Snake the screen" },
  { id: "throwback", label: "Pass to 5" },
  { id: "flip", label: "Flip the screen" },
  { id: "corner", label: "Pass to 2 (corner)" },
] as const;
type ChoiceId = (typeof choices)[number]["id"];

const start: Play["start"] = { "1": [420, 215], "2": [480, 420], "3": [20, 420], "4": [110, 222], "5": [330, 300] };
const lead: Step = { say: "5 comes up and sets a ball screen on the wing, on the middle side of you.", go: { "5": [386, 204] }, screen: ["5"] };
const YOU: [number, number] = [440, 232]; // where you are when the play freezes

const one = (grade: Grade, say: string, go: Go, result: string, pass?: string): Outcome => ({ grade, steps: [{ say, go, ...(pass ? { pass } : {}) }], result });
const corner = (result: string): Outcome => ({ grade: "Acceptable", steps: [{ say: "You pass to 2 in the corner. His defender never left him.", pass: "2" }], result });
// 5 turns the screen around so it is set below your defender, and you drive the sideline off it.
const flip = (grade: Grade, x5: [number, number], result: string, say2: string): Outcome => ({
  grade,
  steps: [
    { say: "You back the ball out a step. 5 flips the screen and sets it below your defender.", go: { "1": [456, 224], "5": [430, 246] }, screen: ["5"] },
    { say: say2, go: { "1": [460, 272, 434, 346], "x1": [434, 228], "x5": x5, "5": [398, 300, 352, 382] } },
  ],
  result,
});
const stuck = "Your defender is sitting on the top side. There is no way to the screen.";

const coverages: LabCoverage[] = [
  {
    id: "ice-low",
    concept: "Ice",
    name: "Ice, big low",
    show: { say: "Your defender jumps to your top side and takes the screen away. The big waits low. This is Ice. Some coaches call it Down.", go: { "1": YOU, "x1": [416, 210], "x5": [414, 304] } },
    when: "Your defender is on your top side, between you and the screen. The big is sitting low.",
    where: "The open floor is the sideline, in front of the big. The top of the floor is open too, behind your defender.",
    why: "Ice gives you the sideline on purpose. Take it and score before you reach the big, or have 5 flip the screen so your defender is the one who gets screened.",
    outcomes: {
      pullup: one("Optimal", "You take the sideline they give you and pull up before you reach the big.", { "1": [452, 256, 450, 288], "x1": [436, 238], "x5": [420, 334], "5": [350, 236] }, "An open pull-up in front of a big who stayed low."),
      flip: flip("Optimal", [414, 336], "Your defender is screened and it is you and 5 against one big.", "You drive the sideline off the new screen. Your defender is stuck behind it and 5 rolls."),
      throwback: one("Strong", "5 pops to the middle and you throw it back to him.", { "5": [336, 196], "x5": [414, 304], "x1": [418, 210] }, "5 is open at the top with room. A good play, but your own shot was there.", "5"),
      rim: one("Risky", "You drive the sideline all the way to the rim.", { "1": [458, 290, 402, 380], "x1": [438, 300], "x5": [384, 372] }, "The big was waiting for you at the rim. That is what Ice wants."),
      middle: one("Poor", "You try to use the screen and go middle.", { "1": [436, 222], "x1": [414, 206] }, stuck),
      snake: one("Poor", "You try to come over the screen and snake it.", { "1": [436, 222], "x1": [414, 206] }, stuck),
      corner: corner("Safe. But Ice left you the sideline and you did not take it."),
    },
  },
  {
    id: "ice-up",
    concept: "Ice",
    name: "Ice, big comes up",
    show: { say: "Your defender jumps to your top side. This time the big comes up to stop you on the sideline. Two defenders are on your side of the floor.", go: { "1": YOU, "x1": [416, 210], "x5": [438, 282] } },
    when: "Your defender is on your top side and the big has come up to meet you on the sideline.",
    where: "The open floor is the middle, behind both of them. That is where 5 is.",
    why: "Two defenders are below the screen with you. Nobody is left to guard 5. Throw it back to him and he plays four against three.",
    outcomes: {
      throwback: one("Optimal", "5 pops to the middle, where nobody is, and you throw it back to him.", { "5": [336, 196], "x5": [436, 270], "x1": [418, 210] }, "5 catches it in the middle with four attackers against three defenders.", "5"),
      flip: flip("Strong", [432, 320], "5 is free on the roll, but the drive is crowded because the big was already up.", "You drive the sideline off the new screen. The big is already there, and 5 rolls behind him."),
      pullup: one("Risky", "You take the sideline and rise up.", { "1": [452, 256, 450, 286], "x1": [436, 238], "x5": [438, 310] }, "The big is right in front of you. A hard shot over a bigger player."),
      rim: one("Risky", "You try to drive the sideline to the rim.", { "1": [458, 290, 424, 356], "x1": [440, 300], "x5": [412, 346] }, "You drove into the big with your own defender on your back."),
      middle: one("Poor", "You try to use the screen and go middle.", { "1": [436, 222], "x1": [414, 206] }, stuck),
      snake: one("Poor", "You try to come over the screen and snake it.", { "1": [436, 222], "x1": [414, 206] }, stuck),
      corner: corner("Safe. But 5 was alone in the middle of the floor."),
    },
  },
  {
    id: "cheat",
    concept: "Ball screen",
    name: "Defender cheats over the top",
    show: { say: "Before you move, your defender jumps over the top of the screen to beat you to the middle.", go: { "1": YOU, "x1": [372, 186], "x5": [350, 262] } },
    when: "Your defender has already gone over the screen. He is on the middle side, waiting for you to use it.",
    where: "The open floor is the baseline side, away from the screen. Nobody is between you and the rim on that side.",
    why: "He guessed. Do not go where he is waiting. Reject the screen and drive baseline, away from it.",
    outcomes: {
      rim: one("Optimal", "You reject the screen and drive baseline, away from it.", { "1": [458, 290, 322, 402], "x1": [404, 214, 420, 290], "x5": [340, 318] }, "Your defender went the wrong way. You are at the rim before the help gets there."),
      pullup: one("Strong", "You go away from the screen and pull up on the sideline.", { "1": [452, 256, 448, 300], "x1": [412, 230], "x5": [372, 300] }, "An open shot. But the whole baseline was open and you stopped short."),
      middle: one("Risky", "You use the screen and go middle anyway.", { "1": [398, 182], "x1": [374, 186] }, "He beat you to the spot. He was waiting there."),
      snake: one("Poor", "You come over the screen and try to snake it.", { "1": [398, 182, 396, 236], "x1": [374, 196, 378, 232], "x5": [356, 262] }, "You dribbled into two defenders in the middle."),
      throwback: one("Acceptable", "5 pops and you pass it back to him.", { "5": [336, 196], "x5": [342, 230] }, "The ball moved. But your defender was out of the play and you did not attack.", "5"),
      flip: flip("Acceptable", [372, 330], "It works. But the baseline was already open. You did not need a second screen.", "You drive the sideline off the new screen and 5 rolls."),
      corner: corner("Safe. But your defender took himself out of the play and you did not attack."),
    },
  },
  {
    id: "drop",
    concept: "Drop",
    name: "Drop",
    show: { say: "Your defender stays on your hip and will chase you over the screen. The big backs up toward the paint. This is Drop.", go: { "1": YOU, "x1": [448, 208], "x5": [350, 290] } },
    when: "Your defender is trailing you, ready to follow over the screen. The big is backing up.",
    where: "The open floor is the middle, between your trailing defender and the big.",
    why: "Use the screen. Your defender ends up behind you and the big is backing away. Get to the middle and play in front of the big, or snake it to keep your defender on your back. Keeping him back there is called putting him in jail.",
    outcomes: {
      middle: one("Optimal", "You come off the screen to the middle. Your defender trails over the top and 5 rolls.", { "1": [372, 168, 320, 248], "x1": [396, 178, 358, 214], "x5": [320, 332], "5": [392, 290, 356, 374] }, "You are in the middle with your defender behind you and the big backing up. Then it is the same read as the high pick and roll."),
      snake: one("Optimal", "You come off the screen, then cut back in front of your defender. That is snaking the screen. 5 rolls the other way.", { "1": [366, 172, 374, 262], "x1": [396, 178, 376, 226], "x5": [340, 332], "5": [350, 270, 306, 372] }, "Your defender is stuck on your back. You are going downhill at a big who is backing up."),
      pullup: one("Risky", "You go away from the screen and pull up on the sideline.", { "1": [452, 256, 448, 300], "x1": [440, 276] }, "Your defender was on your hip the whole way. You gave up the screen for a guarded shot."),
      rim: one("Risky", "You reject the screen and drive baseline.", { "1": [458, 290, 404, 378], "x1": [440, 300, 418, 362], "x5": [372, 368] }, "Your defender stayed with you and the big was already near the rim."),
      throwback: one("Acceptable", "5 pops and you pass it back to him.", { "5": [336, 196], "x5": [348, 286] }, "5 has room. But the screen gave you the middle and you did not use it.", "5"),
      flip: flip("Acceptable", [396, 340], "It can work. But the first screen already gave you the middle.", "You drive the sideline off the new screen and 5 rolls."),
      corner: corner("Safe. But the screen gave you the middle and you did not use it."),
    },
  },
  {
    id: "switch",
    concept: "Switch",
    name: "Switch",
    show: { say: "The two defenders switch players. The big steps out to take you, and your defender takes 5.", swap: ["x1", "x5"], go: { "1": YOU, "x5": [400, 240], "x1": [372, 216] } },
    when: "The big is guarding you now. A guard is guarding 5.",
    where: "There are two mismatches. 5 has a smaller defender on him. You have a slower defender on you.",
    why: "A switch gives you two things to attack. Get it to 5 with a guard on his back, or take the slower big off the dribble yourself. Either is the right play.",
    outcomes: {
      throwback: one("Optimal", "5 rolls with the smaller defender behind him and seals. You throw it inside.", { "5": [392, 290, 342, 380], "x1": [380, 280, 356, 360], "x5": [404, 242] }, "5 has a guard on his back at the rim.", "5"),
      // After a switch, x1 belongs to 5 (see swap on the show step). When 5 pops, x1 goes with him. The weak side helps on the drive: x4 steps to the nail, x3 pulls in from the corner.
      middle: one("Optimal", "You use the screen and attack the big off the dribble to the middle. 5 pops out to give you room.", { "1": [372, 168, 304, 296], "x5": [384, 190, 340, 262], "5": [440, 250], "x3": [176, 252], "x4": [84, 392] }, "You beat the slower defender. Attacking the big after a switch is exactly what you want."),
      snake: one("Strong", "You come off the screen and cut back in front of the big. 5 pops out to give you room.", { "1": [366, 172, 372, 264], "x5": [384, 190, 372, 226], "5": [440, 250], "x3": [190, 250], "x4": [84, 392] }, "You are past the big. A good play, though the straight line to the rim was quicker."),
      rim: one("Strong", "You go away from the screen and drive the big baseline.", { "1": [458, 290, 336, 400], "x5": [436, 280, 384, 372], "x1": [376, 220] }, "You beat the slower defender to the rim the long way around."),
      pullup: one("Acceptable", "You take the sideline and pull up over the big.", { "1": [452, 256, 448, 296], "x5": [432, 276] }, "A shot over a bigger defender. You had a mismatch and settled."),
      // A second screen against a switching defense gets switched again. x1 takes the ball back
      // and x5 goes back to 5, so both mismatches are gone. (Claude's read, waiting on Coach T.)
      flip: {
        grade: "Acceptable",
        steps: [
          { say: "You back the ball out a step. 5 flips the screen and sets it below the big.", go: { "1": [456, 224], "5": [430, 246], "x5": [436, 236], "x1": [416, 262] }, screen: ["5"] },
          { say: "You drive the sideline off the new screen. They switch again. Your own defender picks you up and the big goes back to 5.", swap: ["x1", "x5"], go: { "1": [460, 272, 434, 346], "x1": [432, 300, 414, 362], "5": [398, 300, 352, 382], "x5": [404, 290, 338, 372] } },
        ],
        result: "They switched again. You are back to your own defender and the mismatch is gone.",
      },
      corner: corner("Safe. But there were two mismatches on the floor and you used neither."),
    },
  },
];

const FREEZE_AFTER = 2;
const steps = (c: LabCoverage, choice?: string): Step[] => [
  lead,
  { ...c.show, say: `${c.show.say} 3 lifts and 4 fills the weak-side corner.`, go: { ...leftWeakSideExchange("3", "4"), ...c.show.go } },
  ...(choice ? c.outcomes[choice].steps : []),
];
function play(c: LabCoverage, choice?: string): Play {
  const s = steps(c, choice);
  return {
    id: `side-pnr-lab-${c.id}`,
    name: "Side Pick and Roll Lab",
    category: "coverages",
    level: 2,
    goal: "Read the coverage on a side ball screen and make the right play.",
    contested: true,
    start,
    ball: "1",
    steps: s,
    shot: s.reduce((who, x) => x.pass ?? who, "1"),
    actions: ["Side ball screen"],
    entry: "Live ball",
    reads: { from: 0, options: [{ see: c.when, open: c.where }] },
  };
}

export const sidePnrLab: Lab = {
  id: "side-pnr",
  title: "Side Pick and Roll Lab.",
  ready: "You are 1, on the wing. 5 is coming to set a screen for you.",
  watch: "Where is your defender?",
  youSide: "right",
  concepts: ["Side ball screen"],
  freezeAfter: FREEZE_AFTER,
  choices,
  coverages,
  targets: [
    { at: "rim", label: "Drive", tag: "Drive", ask: { title: "You drive. Which way?", options: [{ choice: "middle", label: "Off the screen, middle" }, { choice: "snake", label: "Snake the screen" }, { choice: "rim", label: "Reject, baseline" }, { choice: "pullup", label: "Sideline, pull up" }] } },
    { at: "5", label: "Use 5", ask: { title: "5. What do you want?", options: [{ choice: "throwback", label: "Pass to 5" }, { choice: "flip", label: "Flip the screen" }] } },
    { at: "2", label: "Pass to 2 in the corner", choice: "corner" },
  ],
  tapHelp: [],
  steps,
  stage: (c, choice): StagePlay => toStage(play(c, choice), 0),
  possession: (c, choice): Possession => toPossession(play(c, choice), 0),
};
export const sideChoiceIds: readonly ChoiceId[] = choices.map((x) => x.id);
