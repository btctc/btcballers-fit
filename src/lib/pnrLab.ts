// The Pick and Roll Lab: you are the ballhandler. The defense shows a coverage, the play
// freezes, and you choose what to do. Then the play keeps going and shows what happens.
//
// The setup and the four coverages come from the "High Pick and Roll" play on the Chalkboard,
// so the best answer for each coverage is the one already taught there.
//
// REVIEW STATUS: the grades below the best answer (Strong, Acceptable, Risky, Poor) and the
// when / where / why lines are drafts written from general pick-and-roll teaching. They are
// waiting on Coach T. See docs/reviews/PNR_LAB.md.

import type { StagePlay } from "@/components/CourtStage";
import { toStage, type Play, type Step } from "@/lib/plays";

export const grades = ["Optimal", "Strong", "Acceptable", "Risky", "Poor"] as const;
export type Grade = (typeof grades)[number];

export const choices = [
  { id: "shoot", label: "Shoot" },
  { id: "drive", label: "Drive to the rim" },
  { id: "roller", label: "Pass to 5" },
  { id: "corner", label: "Pass to 2 in the corner" },
] as const;
export type ChoiceId = (typeof choices)[number]["id"];

export type Outcome = {
  grade: Grade;
  steps: Step[]; // what happens after the choice
  result: string; // what happened, in one line
};

export type Coverage = {
  id: string;
  name: string;
  show: Step; // the step where the defense shows the coverage
  when: string; // what you saw
  where: string; // where the space is
  why: string; // why the best answer works
  outcomes: Record<ChoiceId, Outcome>;
};

const start: Play["start"] = { "1": [250, 140], "2": [480, 420], "3": [20, 420], "4": [110, 222], "5": [300, 235] };
const lead: Step = { say: "5 sets a ball screen for you at the top.", go: { "5": [286, 176] }, screen: ["5"] };
const toCorner = (say: string): Step => ({ say, pass: "2" });

export const coverages: Coverage[] = [
  {
    id: "drop",
    name: "Drop",
    show: { say: "You come off the screen. The defender on 5 backs up toward the paint.", go: { "1": [320, 155, 352, 206], "x1": [298, 158, 328, 184], "x5": [318, 298] } },
    when: "The big backs up and stays below the screen. Your defender is trailing behind you.",
    where: "The open space is right in front of you, between you and the big.",
    why: "Nobody is up on the ball. The big is protecting the rim, so the pull-up is the shot the defense is giving you.",
    outcomes: {
      shoot: {
        grade: "Optimal",
        steps: [{ say: "5 rolls. You pull up in the space the big left and shoot.", go: { "5": [300, 290, 280, 372], "x5": [296, 346], "1": [342, 236] } }],
        result: "Open pull-up jumper. This is the shot Drop gives up.",
      },
      drive: {
        grade: "Strong",
        steps: [{ say: "You keep driving. The big is waiting in the paint, so you shoot a floater before you reach him.", go: { "1": [338, 262, 318, 318], "5": [262, 280, 226, 372], "x5": [308, 352] } }],
        result: "A floater over the big. A good shot, but harder than the open pull-up you passed up.",
      },
      roller: {
        grade: "Risky",
        steps: [{ say: "5 rolls and you pass. The big never left the paint.", go: { "5": [300, 290, 284, 360], "x5": [296, 388] }, pass: "5" }],
        result: "5 catches it with the big standing between him and the rim. Tough finish.",
      },
      corner: {
        grade: "Acceptable",
        steps: [toCorner("You pass to 2 in the corner. His defender never left him.")],
        result: "Safe pass, but 2 is guarded. You gave the advantage back.",
      },
    },
  },
  {
    id: "blitz",
    name: "Blitz",
    show: { say: "You come off the screen. The defender on 5 jumps out above the screen and two defenders trap you.", go: { "1": [320, 155, 352, 196], "x1": [298, 160, 326, 182], "x5": [374, 208] } },
    when: "The big jumps out above the screen. Two defenders are on the ball.",
    where: "The open space is behind the trap, in the middle of the floor near the free-throw line.",
    why: "Two on the ball means one of your teammates is open. 5 on the short roll gets it with four attackers against three defenders.",
    outcomes: {
      roller: {
        grade: "Optimal",
        steps: [{ say: "5 stops his roll near the free-throw line. You pass out of the trap to him.", go: { "5": [300, 262], "x5": [372, 206] }, pass: "5" }],
        result: "5 catches the short roll with four attackers against three defenders.",
      },
      corner: {
        grade: "Acceptable",
        steps: [{ say: "You throw over the trap to 2 in the corner. 5 slides to the free-throw line.", go: { "5": [300, 262] }, pass: "2" }],
        result: "You beat the trap, but it is a long pass. The defense has time to get back to 2.",
      },
      shoot: {
        grade: "Poor",
        steps: [{ say: "You rise up to shoot with two defenders on you.", go: { "x5": [364, 202], "x1": [338, 186] } }],
        result: "A shot over two defenders. This is what the trap wants.",
      },
      drive: {
        grade: "Poor",
        steps: [{ say: "You try to dribble through the trap. Both defenders close on the ball.", go: { "1": [356, 222], "x5": [370, 232], "x1": [340, 212] } }],
        result: "You dribbled into two defenders. Likely a turnover.",
      },
    },
  },
  {
    id: "switch",
    name: "Switch",
    show: { say: "You come off the screen. The two defenders trade players. The big is on you now, and your defender is on 5.", go: { "1": [320, 155, 352, 206], "x5": [344, 238], "x1": [296, 200] } },
    when: "The two defenders trade players. A big is guarding you and a guard is guarding 5.",
    where: "There are two mismatches. The best one is at the rim, where 5 has a smaller defender behind him.",
    why: "5 rolling with a guard on his back is the closest, easiest shot. You beating the big off the dribble is the next best.",
    outcomes: {
      roller: {
        grade: "Optimal",
        steps: [{ say: "5 rolls with the smaller defender behind him and seals under the rim. You throw it inside.", go: { "5": [300, 290, 276, 384], "x1": [304, 300, 298, 352], "x5": [344, 240] }, pass: "5" }],
        result: "5 catches it at the rim against a smaller defender.",
      },
      drive: {
        grade: "Strong",
        steps: [{ say: "You attack the big off the dribble and get a step on him. 5 pops out to give you room.", go: { "1": [386, 262, 330, 366], "x5": [372, 276, 344, 350], "5": [250, 150] } }],
        result: "You beat the slower defender to the rim. A good shot, just farther from the basket than 5 was.",
      },
      shoot: {
        grade: "Acceptable",
        steps: [{ say: "You pull up over the big.", go: { "1": [350, 222], "x5": [344, 250] } }],
        result: "You got a shot, but over a taller, longer defender. You did not use the mismatch.",
      },
      corner: {
        grade: "Acceptable",
        steps: [toCorner("You pass to 2 in the corner. His defender never left him.")],
        result: "Safe pass, but both mismatches go unused.",
      },
    },
  },
  {
    id: "under",
    name: "Under",
    show: { say: "You come off the screen. Your defender slides under the screen to meet you on the other side.", go: { "1": [316, 152, 338, 168], "x1": [282, 214, 326, 226], "x5": [300, 236] } },
    when: "Your defender goes under the screen instead of chasing you over it.",
    where: "The open space is right where you are standing, behind the screen.",
    why: "While your defender is under the screen, nobody can contest you. Shoot before he gets back.",
    outcomes: {
      shoot: {
        grade: "Optimal",
        steps: [{ say: "Your defender went under, so nobody is on the ball. You stop behind the screen and shoot the three." }],
        result: "Open three behind the screen.",
      },
      corner: {
        grade: "Acceptable",
        steps: [toCorner("You pass to 2 in the corner. His defender never left him.")],
        result: "Safe pass, but you passed up an open three.",
      },
      drive: {
        grade: "Risky",
        steps: [{ say: "You drive. Your defender went under, so he is already in your path.", go: { "1": [346, 226], "x1": [340, 256] } }],
        result: "You drove straight into the defender who was waiting for you.",
      },
      roller: {
        grade: "Risky",
        steps: [{ say: "5 rolls and you pass. His defender never left him.", go: { "5": [298, 250, 286, 336] }, pass: "5" }],
        result: "5 is guarded the whole way. A hard pass into a crowd.",
      },
    },
  },
];

// The steps for one coverage, up to the freeze and then on through a choice.
export const labSteps = (c: Coverage, choice?: ChoiceId): Step[] => [lead, c.show, ...(choice ? c.outcomes[choice].steps : [])];
export const FREEZE_AFTER = 2; // steps shown before the athlete is asked

// The same engine the Chalkboard uses turns the steps into movement, defense included.
export function labStage(c: Coverage, choice?: ChoiceId): StagePlay {
  const steps = labSteps(c, choice);
  const play: Play = {
    id: `pnr-lab-${c.id}`,
    name: "Pick and Roll Lab",
    category: "coverages",
    level: 2,
    goal: "Read the coverage and make the right play.",
    start,
    ball: "1",
    steps,
    shot: "1",
    actions: ["Ball screen"],
    entry: "Live ball",
    reads: { from: 0, options: [{ see: c.when, open: c.where }] },
  };
  return toStage(play, 0);
}

export const bestChoice = (c: Coverage): ChoiceId => choices.find((x) => c.outcomes[x.id].grade === "Optimal")!.id;
