// The Pick and Roll Lab: you are the ballhandler. The defense shows a coverage, the play
// freezes, and you choose what to do. Then the play keeps going and shows what happens.
//
// The setup and the coverages come from the "High Pick and Roll" play on the Chalkboard.
//
// Coach T, 2026-11-29: Drop is not one thing. The right play depends on how low the big is.
//   Low Drop, big sinks all the way back to the rim -> floater, or the pull-up before you reach him
//   Drop, big comes up to stop the ball             -> lob over the top to 5
//   Drop, big sits in between                       -> pocket pass to 5 as he rolls
// The ballhandler reads the big's feet. If he stays back, you score. If he steps up, 5 scores.
//
// REVIEW STATUS: the best answers above are Coach T's. The best answers for Blitz, Switch and
// Under come from the Chalkboard. Every other grade (Strong, Acceptable, Risky, Poor) and the
// when / where / why lines are drafts waiting on him. See docs/reviews/PNR_LAB.md.

import type { StagePlay } from "@/components/CourtStage";
import { leftWeakSideExchange, toStage, type Play, type Step } from "@/lib/plays";
import { toPossession, type Possession } from "@/lib/possession";

export const grades = ["Optimal", "Strong", "Acceptable", "Risky", "Poor"] as const;
export type Grade = (typeof grades)[number];

export const choices = [
  { id: "shoot", label: "Shoot" },
  { id: "floater", label: "Floater" },
  { id: "drive", label: "Drive to the rim" },
  { id: "pocket", label: "Pocket pass to 5" },
  { id: "lob", label: "Lob to 5" },
  { id: "rescreen", label: "Rescreen" },
  { id: "corner", label: "Pass to 2 (corner)" },
  { id: "flash", label: "Pass to 4" },
] as const;
export type ChoiceId = (typeof choices)[number]["id"];

export type Outcome = {
  grade: Grade;
  steps: Step[]; // what happens after the choice
  result: string; // what happened, in one line
};

export type Coverage = {
  id: string;
  concept: string; // the Study hall term this coverage belongs to
  name: string;
  show: Step; // the step where the defense shows the coverage
  when: string; // what you saw
  where: string; // where the space is
  why: string; // why the best answer works
  outcomes: Record<ChoiceId, Outcome>;
};

const start: Play["start"] = { "1": [250, 140], "2": [480, 420], "3": [20, 420], "4": [110, 222], "5": [300, 235] };
const lead: Step = { say: "5 sets a ball screen for you at the top.", go: { "5": [286, 176] }, screen: ["5"] };
const corner = (result: string): Outcome => ({
  grade: "Acceptable",
  steps: [{ say: "You pass to 2 in the corner. His defender never left him.", pass: "2" }],
  result,
});
// 4 on the weak side. Against most coverages nothing has pulled his defender away.
const weak: Outcome = {
  grade: "Acceptable",
  steps: [{ say: "You swing it to 4 on the weak side. His defender never left him.", pass: "4" }],
  result: "The ball moved, but the screen gave you an advantage and you did not use it.",
};
// Rescreen: 5 turns around and sets a second ball screen the other way, and you come back over
// it to the middle. Coach T approved adding it as a choice on 2026-11-30. The grades and the
// result lines below are Claude's, waiting on Coach T. It is the answer for a defender who goes
// under. Against anything else you are dribbling back toward a defender you had already beaten.
const rescreen = (grade: Grade, x1: [number, number], x5: [number, number], result: string, more: Partial<Step> = {}): Outcome => ({
  grade,
  steps: [{ say: "5 turns around and sets the screen again, going the other way. You come back over it to the middle.", go: { "5": [322, 204], "1": [300, 178, 266, 232], "x1": x1, "x5": x5 }, screen: ["5"], ...more }],
  result,
});
// you come off the screen with your defender trailing over the top
const off: NonNullable<Step["go"]> = { "1": [320, 155, 352, 206], "x1": [298, 158, 328, 184] };

export const coverages: Coverage[] = [
  {
    id: "low-drop",
    concept: "Drop",
    name: "Low Drop",
    show: { say: "You come off the screen. The big sinks all the way back to the rim.", go: { ...off, "x5": [300, 366] } },
    when: "The big sinks all the way back to the rim. Your defender is trailing behind you. Keep him there. That is called putting him in jail.",
    where: "The open space is in front of the big, from the elbow down to the middle of the lane.",
    why: "The big is giving you everything in front of him to protect the rim. Score before you reach him: the floater, or the pull-up.",
    outcomes: {
      rescreen: rescreen("Risky", [284, 204], [296, 352], "Your defender was stuck behind you. Going back the other way let him catch up. The floater was already there."),
      flash: weak,
      floater: {
        grade: "Optimal",
        steps: [{ say: "You get into the lane and float it up before you reach the big.", go: { "1": [338, 262, 322, 306], "5": [262, 280, 232, 360], "x5": [300, 368] } }],
        result: "A floater in the space the big gave up. He never left the rim.",
      },
      shoot: {
        grade: "Optimal",
        steps: [{ say: "5 rolls. You pull up in the space the big left and shoot.", go: { "5": [300, 280, 268, 330], "1": [342, 236], "x5": [292, 372] } }],
        result: "Open pull-up jumper. Nobody is up on the ball.",
      },
      drive: {
        grade: "Risky",
        steps: [{ say: "You drive all the way to the rim. The big is standing there waiting.", go: { "1": [338, 270, 314, 372], "5": [262, 280, 226, 366], "x5": [296, 394] } }],
        result: "You took it into the one place the big was guarding.",
      },
      pocket: {
        grade: "Risky",
        steps: [{ say: "5 rolls and you bounce it to him. The big is still at the rim.", go: { "5": [300, 280, 282, 342], "x5": [286, 376] }, pass: "5" }],
        result: "5 catches it with the big standing between him and the rim.",
      },
      lob: {
        grade: "Poor",
        steps: [{ say: "5 rolls and you throw the lob. The big never left the rim.", go: { "5": [300, 280, 270, 372], "x5": [284, 396] }, pass: "5" }],
        result: "You threw it to where the big was standing. Likely a turnover.",
      },
      corner: corner("Safe pass, but 2 is guarded. You gave the advantage back."),
    },
  },
  {
    id: "drop-up",
    concept: "Drop",
    name: "Drop, big steps up",
    show: { say: "You come off the screen. The big comes up to stop the ball.", go: { ...off, "x5": [344, 246] } },
    when: "The big comes up toward you to stop the ball.",
    where: "The open space is behind the big, at the rim.",
    why: "The big can not guard you and the roller at once. He stepped up to you, so 5 is alone behind him. Throw it over the top.",
    outcomes: {
      rescreen: rescreen("Risky", [284, 204], [300, 250], "Your defender was behind you and the big was up. Going back gave both of them time to get set."),
      flash: weak,
      lob: {
        grade: "Optimal",
        steps: [{ say: "5 rolls behind the big. You throw the lob over the top.", go: { "5": [300, 280, 274, 382], "x5": [346, 242] }, pass: "5" }],
        result: "5 catches the lob at the rim with the big still up on you.",
      },
      pocket: {
        grade: "Strong",
        steps: [{ say: "5 rolls and you bounce it past the big.", go: { "5": [300, 270, 296, 318], "x5": [346, 242] }, pass: "5" }],
        result: "5 catches it on the move behind the big. Good, though the lob over the top was the easier pass.",
      },
      shoot: {
        grade: "Risky",
        steps: [{ say: "You pull up with the big right in front of you.", go: { "x5": [350, 236] } }],
        result: "A jumper over a big who came up to take it away.",
      },
      floater: {
        grade: "Risky",
        steps: [{ say: "You try a floater, but the big is already up on you.", go: { "1": [348, 232], "x5": [344, 260] } }],
        result: "No room for the floater. The big is too close.",
      },
      drive: {
        grade: "Risky",
        steps: [{ say: "You try to go around the big. He slides and cuts you off.", go: { "1": [374, 246, 360, 288], "x5": [352, 314] } }],
        result: "The big stayed in front. You are stuck with the ball and 5 was open.",
      },
      corner: corner("Safe pass, but 5 was open behind the big."),
    },
  },
  {
    id: "drop-between",
    concept: "Drop",
    name: "Drop, big in between",
    show: { say: "You come off the screen. The big sits in between, not up on you and not back at the rim.", go: { ...off, "x5": [324, 290] } },
    when: "The big is in between. He has not come up to you and he has not gone back to the rim.",
    where: "The open space is the gap between the big and your trailing defender.",
    why: "A big in between is guarding nobody yet. Hit 5 early through the gap, before the big can choose.",
    outcomes: {
      rescreen: rescreen("Risky", [284, 204], [290, 286], "Your defender was behind you. Going back the other way let him catch up, and the big never had to choose."),
      flash: weak,
      pocket: {
        grade: "Optimal",
        steps: [{ say: "5 rolls into the gap. You bounce it to him between the two defenders.", go: { "5": [296, 250, 292, 322], "x5": [330, 292] }, pass: "5" }],
        result: "5 catches the pocket pass on the move with the big beside him, not in front.",
      },
      floater: {
        grade: "Strong",
        steps: [{ say: "You stop short and float it over the big.", go: { "1": [346, 246], "x5": [326, 288], "5": [262, 270, 236, 352] } }],
        result: "A floater over a big who is not all the way up. A fair shot.",
      },
      shoot: {
        grade: "Strong",
        steps: [{ say: "The big is not up on you, so you pull up and shoot.", go: { "1": [342, 232], "x5": [322, 292], "5": [262, 270, 236, 352] } }],
        result: "A clean look, but 5 was open on the roll for something closer.",
      },
      lob: {
        grade: "Risky",
        steps: [{ say: "5 rolls and you throw the lob. The big sinks back with him.", go: { "5": [296, 280, 274, 382], "x5": [306, 356] }, pass: "5" }],
        result: "The big was low enough to get back under the lob.",
      },
      drive: {
        grade: "Risky",
        steps: [{ say: "You drive at the big. He backs up and stays between you and the rim.", go: { "1": [340, 262, 324, 316], "x5": [314, 344], "5": [262, 270, 232, 360] } }],
        result: "The big kept you in front of him. A tough shot over size.",
      },
      corner: corner("Safe pass, but 5 was open through the gap."),
    },
  },
  {
    id: "blitz",
    concept: "Blitz",
    name: "Blitz",
    show: { say: "You come off the screen. The big jumps out and two defenders trap you. The defender on 4 drops in to take 5. 4 flashes to the elbow.", go: { "1": [320, 155, 352, 196], "x1": [298, 160, 326, 182], "x5": [374, 208], "4": [186, 266], "x4": [256, 304] } },
    when: "The big jumps out above the screen. Two defenders are on the ball.",
    where: "The open space is behind the trap, in the middle of the floor: the nail and the elbows.",
    why: "Two on the ball means somebody is open. Find the opening: 5 on the short roll or a teammate flashing to the middle. Either one catches it with four attackers against three defenders.",
    outcomes: {
      rescreen: rescreen("Poor", [290, 202], [300, 220], "Two defenders were already on the ball. Dribbling back kept you in the trap."),
      flash: {
        grade: "Optimal",
        steps: [{ say: "You pass out of the trap to 4 at the elbow. 5 dives to the rim.", go: { "5": [300, 280, 278, 378], "x5": [372, 206], "x4": [268, 352] }, pass: "4" }],
        result: "4 catches in the middle of the floor with two defenders still on you. He has 5 diving and a shooter on each side.",
      },
      pocket: {
        grade: "Optimal",
        steps: [{ say: "5 stops his roll near the free-throw line. You pass out of the trap to him.", go: { "5": [300, 262], "x5": [372, 206] }, pass: "5" }],
        result: "5 catches the short roll with four attackers against three defenders.",
      },
      lob: {
        grade: "Risky",
        steps: [{ say: "5 rolls all the way and you throw the lob over the trap.", go: { "5": [300, 280, 278, 378], "x5": [372, 206] }, pass: "5" }],
        result: "A long lob over two defenders. The weak side has time to get to it.",
      },
      corner: { ...corner("You beat the trap with the pass. It is a long one, so the defense has time to get back to 2, but getting it out of the trap is a win."), grade: "Strong", steps: [{ say: "You throw over the trap to 2 in the corner. 5 slides to the free-throw line.", go: { "5": [300, 262] }, pass: "2" }] },
      shoot: {
        grade: "Poor",
        steps: [{ say: "You rise up to shoot with two defenders on you.", go: { "x5": [364, 202], "x1": [338, 186] } }],
        result: "A shot over two defenders. This is what the trap wants.",
      },
      floater: {
        grade: "Poor",
        steps: [{ say: "You try to get to a floater. There is no room with two defenders on you.", go: { "1": [350, 214], "x5": [366, 224], "x1": [334, 204] } }],
        result: "You never got out of the trap.",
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
    concept: "Switch",
    name: "Switch",
    show: { say: "You come off the screen. The two defenders switch players. The big is on you now, and your defender is on 5.", swap: ["x1", "x5"], go: { "1": [320, 155, 352, 206], "x5": [344, 238], "x1": [296, 200] } },
    when: "The two defenders switch players. A big is guarding you and a guard is guarding 5.",
    where: "There are two mismatches. One is at the rim, where 5 has a smaller defender behind him. The other is you against the big.",
    why: "A switch gives you two things to attack. Get it to 5 with a guard on his back, or take the slower big off the dribble yourself. Either is the right play.",
    outcomes: {
      rescreen: rescreen("Acceptable", [286, 250], [306, 222], "They just switch again. You are back to your own defender and both mismatches are gone.", { swap: ["x1", "x5"] }),
      flash: weak,
      lob: {
        grade: "Optimal",
        steps: [{ say: "5 rolls with the smaller defender behind him and seals under the rim. You throw it over the top.", go: { "5": [300, 290, 276, 384], "x1": [304, 300, 298, 352], "x5": [344, 240] }, pass: "5" }],
        result: "5 catches it at the rim against a smaller defender.",
      },
      pocket: {
        grade: "Optimal",
        steps: [{ say: "5 rolls with the smaller defender behind him. You bounce it to him on the way to the rim.", go: { "5": [300, 280, 290, 340], "x1": [306, 280, 304, 312], "x5": [344, 240] }, pass: "5" }],
        result: "5 catches it going to the rim with a smaller defender on his back.",
      },
      drive: {
        grade: "Optimal",
        steps: [{ say: "You attack the big off the dribble and get a step on him. 5 pops out to give you room.", go: { "1": [386, 262, 330, 366], "x5": [372, 276, 344, 350], "5": [250, 150] } }],
        result: "You beat the slower defender to the rim. Attacking the big after a switch is exactly what you want.",
      },
      shoot: {
        grade: "Acceptable",
        steps: [{ say: "You pull up over the big.", go: { "1": [350, 222], "x5": [344, 250] } }],
        result: "You got a shot, but over a taller, longer defender. You did not use the mismatch.",
      },
      floater: {
        grade: "Acceptable",
        steps: [{ say: "You take two dribbles and float it over the big.", go: { "1": [354, 248], "x5": [346, 276], "5": [250, 150] } }],
        result: "A floater over a taller defender. He can still bother it.",
      },
      corner: corner("Safe pass, but both mismatches go unused."),
    },
  },
  {
    id: "under",
    concept: "Under",
    name: "Under",
    show: { say: "You come off the screen. Your defender slides under the screen to meet you on the other side.", go: { "1": [316, 152, 338, 168], "x1": [282, 214, 326, 226], "x5": [300, 236] } },
    when: "Your defender goes under the screen instead of chasing you over it.",
    where: "The open space is right where you are standing, behind the screen.",
    why: "While your defender is under the screen, nobody can contest you. Shoot before he gets back. If you are not a shooter yet, call for the rescreen: 5 turns and screens again the other way.",
    outcomes: {
      rescreen: rescreen("Strong", [322, 224], [304, 306], "He went under, so the second screen caught him. You are going downhill with a step. A shooter takes the open three first."),
      flash: weak,
      shoot: {
        grade: "Optimal",
        steps: [{ say: "Your defender went under, so nobody is on the ball. You stop behind the screen and shoot the three." }],
        result: "Open three behind the screen.",
      },
      corner: corner("Safe pass, but you passed up an open three."),
      floater: {
        grade: "Risky",
        steps: [{ say: "You go for a floater. Your defender went under, so he is already there.", go: { "1": [346, 214], "x1": [338, 242] } }],
        result: "No room. The defender who went under beat you to the spot.",
      },
      drive: {
        grade: "Risky",
        steps: [{ say: "You drive. Your defender went under, so he is already in your path.", go: { "1": [358, 236, 350, 268], "x1": [342, 296] } }],
        result: "You drove straight into the defender who was waiting for you.",
      },
      pocket: {
        grade: "Risky",
        steps: [{ say: "5 rolls and you bounce it to him. His defender never left him.", go: { "5": [298, 250, 286, 336] }, pass: "5" }],
        result: "5 is guarded the whole way. A hard pass into a crowd.",
      },
      lob: {
        grade: "Risky",
        steps: [{ say: "5 rolls and you throw the lob. His defender never left him.", go: { "5": [298, 260, 276, 380] }, pass: "5" }],
        result: "5 is guarded the whole way. The lob has to be perfect.",
      },
    },
  },
];

// The steps for one coverage, up to the freeze and then on through a choice.
export const labSteps = (c: Coverage, choice?: ChoiceId): Step[] => {
  // The blitz already has an elbow flash. Keep that window and lift the corner as an outlet.
  const flash = c.id === "blitz";
  const spacing: Step["go"] = flash ? { "3": [36, 345, 71, 268] } : leftWeakSideExchange("3", "4");
  const show: Step = {
    ...c.show,
    say: `${c.show.say} ${flash ? "3 lifts on the weak side as 4 flashes to the elbow." : "3 lifts and 4 fills the weak-side corner."}`,
    go: { ...spacing, ...c.show.go },
  };
  return [lead, show, ...(choice ? c.outcomes[choice].steps : [])];
};
export const FREEZE_AFTER = 2; // steps shown before the athlete is asked

// One coverage (and a choice, once made) written as a play the Chalkboard engine understands.
function labPlay(c: Coverage, choice?: ChoiceId): Play {
  const steps = labSteps(c, choice);
  // whoever is holding the ball when the steps run out
  const holder = steps.reduce((who, s) => s.pass ?? who, "1");
  return {
    id: `pnr-lab-${c.id}`,
    name: "Pick and Roll Lab",
    category: "coverages",
    level: 2,
    goal: "Read the coverage and make the right play.",
    contested: true,
    start,
    ball: "1",
    steps,
    shot: holder,
    actions: ["Ball screen"],
    entry: "Live ball",
    reads: { from: 0, options: [{ see: c.when, open: c.where }] },
  };
}

// The same engine the Chalkboard uses turns the steps into movement, defense included.
export const labStage = (c: Coverage, choice?: ChoiceId): StagePlay => toStage(labPlay(c, choice), 0);

// The same moment in feet and beats, for the 3D view. Built from the same play, so the
// 2D court and the 3D court can never show different things.
export const labPossession = (c: Coverage, choice?: ChoiceId): Possession => toPossession(labPlay(c, choice), 0);

// The best play, or plays. Some coverages have two answers that are both right.
export const bestChoices = (c: Coverage): ChoiceId[] => choices.filter((x) => c.outcomes[x.id].grade === "Optimal").map((x) => x.id);

// ---- A lab, described as data ----
// The lab screen (components/PnrLab.tsx) can run any lab written this way, so a new lab is new
// content, not new code.
export type LabTarget = {
  at: string; // a player id, or "rim"
  label: string; // what a screen reader says
  tag?: string; // a word drawn above the target
  choice?: string; // tapping it makes this choice right away
  ask?: { title: string; options: { choice: string; label: string }[] }; // or it asks one more thing first
};
export type LabCoverage = Omit<Coverage, "outcomes"> & { outcomes: Record<string, Outcome> };
export type Lab = {
  id: string; // used to save progress, so never change it once athletes have played
  title: string;
  ready: string; // the line under the court before the lab starts
  watch?: string; // the question shown while the defense sets up
  youSide?: "left" | "right" | "top" | "bottom"; // where the "You" label sits, to keep it off the defender
  concepts: string[]; // Study hall terms every read in this lab counts toward
  freezeAfter: number; // steps shown before the athlete is asked
  choices: readonly { id: string; label: string }[];
  coverages: LabCoverage[];
  targets: LabTarget[];
  tapHelp: [string, string][]; // "Yourself" / "to shoot it."
  steps: (c: LabCoverage, choice?: string) => Step[];
  stage: (c: LabCoverage, choice?: string) => StagePlay;
  possession: (c: LabCoverage, choice?: string) => Possession;
};
export const bestOf = (lab: Lab, c: LabCoverage): string[] => lab.choices.filter((x) => c.outcomes[x.id].grade === "Optimal").map((x) => x.id);

export const pnrLab: Lab = {
  id: "pnr",
  title: "Pick and Roll Lab.",
  ready: "You are 1. 5 is coming to set a screen for you.",
  concepts: ["Ball screen"],
  freezeAfter: FREEZE_AFTER,
  choices,
  coverages,
  targets: [
    { at: "rim", label: "Drive to the rim", tag: "Drive", choice: "drive" },
    { at: "2", label: "Pass to 2 in the corner", choice: "corner" },
    { at: "4", label: "Pass to 4", choice: "flash" },
    { at: "5", label: "Use 5", ask: { title: "5. What do you want?", options: [{ choice: "pocket", label: "Pocket pass" }, { choice: "lob", label: "Lob" }, { choice: "rescreen", label: "Rescreen" }] } },
    { at: "1", label: "Keep it and shoot", ask: { title: "You keep it. How?", options: [{ choice: "shoot", label: "Shoot" }, { choice: "floater", label: "Floater" }] } },
  ],
  tapHelp: [
    ["Yourself", "to shoot it."],
    ["The rim", "to drive."],
    ["5, 2 or 4", "to pass. Tap 5 for a rescreen too."],
  ],
  steps: (c, choice) => labSteps(c as Coverage, choice as ChoiceId | undefined),
  stage: (c, choice) => labStage(c as Coverage, choice as ChoiceId | undefined),
  possession: (c, choice) => labPossession(c as Coverage, choice as ChoiceId | undefined),
};
