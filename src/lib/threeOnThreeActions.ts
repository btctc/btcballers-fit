import type { Choice, scenes } from "@/lib/threeOnThree";

type ShotChoice = Choice & { shoot?: boolean };
export type CpuChoice = ShotChoice & { next?: { prompt: string; choices: readonly ShotChoice[] } };
type CpuRead = { prompt: string; choices: readonly [CpuChoice, CpuChoice] };
type CpuScene = Omit<(typeof scenes)[number], "reads"> & { reads: readonly [CpuRead, CpuRead, CpuRead] };

const option = (won: boolean, label: string, result: string, why: string, move: Choice["move"], passTo?: Choice["passTo"]): Choice =>
  ({ won, label, result, why, move, passTo });

// Coaching draft. One driver, one teammate moving behind help, one weak-side outlet.
const baseline: CpuScene = {
  id: "baseline-drive",
  action: "Baseline drive",
  conceptId: "drive-and-kick",
  coverage: "Baseline help",
  side: "offense",
  cueActor: "x2",
  cue: "X1 is behind the drive. X2 is near the rim and the weak side has room to move.",
  start: {
    holder: "1",
    spots: { "1": [430, 293], "2": [246, 376], "3": [62, 397], x1: [400, 313], x2: [288, 385], x3: [112, 368] },
  },
  freeze: {
    holder: "1",
    spots: { "1": [419, 392], "2": [249, 378], "3": [62, 397], x1: [428, 354], x2: [297, 385], x3: [112, 368] },
  },
  roles: ["Baseline driver", "Inside spacer", "Weak-side outlet"],
  reads: [
    {
      prompt: "X1 is behind you. What’s your move?",
      choices: [
        {
          ...option(true, "Turn the corner on the baseline", "Help commits", "Make X2 step toward the ball so a teammate can open up.", { "1": [353, 404], "2": [243, 390], x2: [314, 402], x1: [401, 383] }),
          next: {
            prompt: "X2 stepped to you. What’s open?",
            choices: [
              option(true, "Drop it off to 2", "Open layup", "2 slid behind the help. Give him the ball before X3 can get to the rim.", { "2": [242, 399], x3: [140, 380] }, "2"),
              { ...option(false, "Shoot over X2", "Rim contested", "X2 is between you and the basket. Taking the layup through his chest leaves 2's opening unused.", { "1": [342, 411], x2: [315, 411] }), shoot: true },
              option(false, "Force the corner pass", "Corner covered", "X3 is still in the passing lane to 3. The open player is behind the help.", { x3: [91, 390] }, "3"),
            ],
          },
        },
        option(false, "Drive through X2’s chest", "Help gets set", "Going straight into the help gives X2 an easy contest and closes your passing window.", { "1": [324, 376], x2: [297, 389] }),
      ],
    },
    {
      prompt: "Your teammate turned the corner. Where do you move?",
      choices: [
        option(false, "Run toward the ball", "Two players in one lane", "Moving toward 1 brings your defender into the same space as the drive.", { "2": [349, 372], x2: [330, 385] }),
        {
          ...option(true, "Slide behind the help", "Inside window", "X2 is watching the drive. Move across his back and show your hands.", { "1": [355, 404], x2: [317, 403], "2": [227, 386], x3: [153, 378] }),
          next: {
            prompt: "The pass is coming. How do you finish?",
            choices: [
              { ...option(true, "Step to the pass and finish", "Catch and finish", "Step into the open space and finish before X3 can get there.", { "2": [238, 401], x3: [178, 389] }, "2"), shoot: true },
              option(false, "Fade away from the rim", "The lane closes", "Fading takes you out of layup range and gives X3 time to get between you and the rim.", { "2": [215, 334], x3: [207, 365] }, "2"),
              option(false, "Cut behind the backboard", "No passing angle", "The backboard and baseline take away the pass. Give 1 a target inside the court.", { "2": [219, 443], x3: [185, 412] }),
            ],
          },
        },
      ],
    },
    {
      prompt: "The driver is below the wing. Where can he see you?",
      choices: [
        {
          ...option(true, "Lift up the weak-side wing", "Passing window opens", "Move up where 1 can see your hands. X3 stepped toward 2 to protect the rim.", { "1": [354, 401], x2: [309, 400], "2": [240, 389], "3": [72, 311], x3: [158, 369] }, "3"),
          next: {
            prompt: "You catch with space. What’s your move?",
            choices: [
              { ...option(true, "Take the open jumper", "Open jumper", "X3 is still recovering from the lane. Get balanced while the space is there.", { "3": [73, 310], x3: [149, 360] }), shoot: true },
              option(false, "Dribble toward X3", "The defender catches up", "Dribbling toward the closeout gives up the space you made with your lift.", { "3": [117, 348], x3: [143, 348] }),
              option(false, "Send it back into the help", "The drive is covered", "X2 already stopped the baseline drive. The open look is on your catch.", { x2: [328, 399] }, "1"),
            ],
          },
        },
        option(false, "Follow 2 into the paint", "No weak-side outlet", "A second cut crowds 2 and lets X3 help on both of you.", { "3": [191, 391], x3: [166, 380], "1": [356, 404] }),
      ],
    },
  ],
};

// Coaching draft. The weak-side screener sets the pindown; the wing passer
// waits for the cutter, and the three defenders share the screen and recovery.
const pindown: CpuScene = {
  id: "wing-pindown",
  action: "Weak-side pindown",
  conceptId: "pindown",
  coverage: "Trail",
  side: "defense",
  screen: "3",
  cueActor: "x1",
  cue: "1 comes up the weak-side wing off 3’s screen. X1 is behind the cutter.",
  start: {
    holder: "2",
    spots: { "1": [90, 402], "2": [374, 201], "3": [150, 325], x1: [115, 385], x2: [343, 226], x3: [174, 340] },
  },
  freeze: {
    holder: "2",
    spots: { "1": [108, 293], "2": [374, 201], "3": [134, 329], x1: [101, 335], x2: [343, 226], x3: [163, 349] },
  },
  roles: ["Cutter defender", "Passer defender", "Screen defender"],
  reads: [
    {
      prompt: "You’re behind the cutter. What now?",
      choices: [
        option(true, "Trail tight and contest the catch", "Catch contested", "Stay on the cutter’s hip so you can contest the catch.", { "1": [123, 251], x1: [132, 280] }, "1"),
        option(false, "Stop at the screen", "Open wing catch", "Stopping at the screen leaves the cutter room to catch and shoot.", { "1": [107, 244], x1: [102, 333] }, "1"),
      ],
    },
    {
      prompt: "You guard the passer. What’s your job?",
      choices: [
        option(true, "Pressure the pass, stay square", "No easy pass", "Use an active hand to make the wing pass harder while guarding the ball.", { "2": [378, 215], x2: [348, 234], x1: [121, 276] }),
        option(false, "Turn to watch the cutter", "Open driving lane", "You lost sight of the ball and gave the passer an open lane.", { "2": [337, 340], x2: [297, 252] }),
      ],
    },
    {
      prompt: "X1 is trailing. How do you help?",
      choices: [
        option(true, "Show on the curl, then find 3", "Curl contained", "Show your chest in the cutter’s lane until X1 gets back. Then find your own player.", { x3: [170, 323], x1: [125, 271], "1": [145, 269] }, "1"),
        option(false, "Chase 1 and leave the screener", "3 rolls free", "Chasing the cutter sends two defenders to one player and leaves 3 open at the rim.", { x3: [135, 259], "3": [216, 393] }, "3"),
      ],
    },
  ],
};

export const cpuActions = [baseline, pindown] as const;
