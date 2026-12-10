// Authored half-court practice. The scene and the answer motion share an exact freeze frame.
import type { StagePlay } from "@/components/CourtStage";
import type { Point } from "@/lib/courtMath";
import { consequenceTimeline, stageBetween, type Possession } from "@/lib/decisions";

export const actors = ["1", "2", "3", "x1", "x2", "x3"] as const;
export type Actor = (typeof actors)[number];
export type Side = "offense" | "defense";
export type Role = 0 | 1 | 2;
type Offense = "1" | "2" | "3";
type Frame = { spots: Record<Actor, Point>; holder: Offense };
type Plays = Partial<Frame["spots"]>;
export type Choice = {
  label: string;
  why: string;
  result: string;
  won: boolean;
  move: Plays;
  passTo?: Offense;
};
type Read = { prompt: string; choices: readonly [Choice, Choice] };
type Scene = {
  id: string;
  action: string;
  conceptId: string;
  coverage: string;
  side: Side;
  start: Frame;
  freeze: Frame;
  cueActor: Actor;
  cue: string;
  screen?: Offense;
  roles: readonly [string, string, string];
  reads: readonly [Read, Read, Read];
};

export const actorFor = (side: Side, role: Role): Actor =>
  actors[role + (side === "defense" ? 3 : 0)];

const outcome = (won: boolean, label: string, result: string, why: string, move: Plays = {}, passTo?: Offense): Choice =>
  ({ label, result, why, won, move, passTo });
const win = (label: string, result: string, why: string, move?: Plays, passTo?: Offense) =>
  outcome(true, label, result, why, move, passTo);
const lose = (label: string, result: string, why: string, move?: Plays, passTo?: Offense) =>
  outcome(false, label, result, why, move, passTo);
const read = (prompt: string, first: Choice, second: Choice): Read => ({ prompt, choices: [first, second] });

const screenEntry: Frame = {
  holder: "1",
  spots: { "1": [175, 149], "2": [242, 257], "3": [442, 390], x1: [184, 179], x2: [249, 292], x3: [401, 375] },
};
const handoffEntry: Frame = {
  holder: "2",
  spots: { "1": [427, 276], "2": [343, 192], "3": [70, 376], x1: [402, 289], x2: [326, 223], x3: [103, 361] },
};
const giveGoEntry: Frame = {
  holder: "1",
  spots: { "1": [266, 148], "2": [404, 247], "3": [67, 377], x1: [278, 181], x2: [375, 260], x3: [105, 362] },
};
const frame = (start: Frame, moves: Plays, holder: Offense = start.holder): Frame =>
  ({ spots: { ...start.spots, ...moves }, holder });

export const scenes: readonly Scene[] = [
  {
    id: "pnr-drop", action: "Pick and roll", conceptId: "ball-screen", coverage: "Drop", side: "offense",
    start: screenEntry, screen: "2", cueActor: "x2",
    freeze: frame(screenEntry, { "1": [304, 245], "2": [236, 208], x1: [261, 196], x2: [264, 330] }),
    cue: "X2 stays below the ball near the paint. X1 is behind the screen.",
    roles: ["Ball handler", "Screener", "Corner spacer"],
    reads: [
      read("X1 trails and X2 is deep. Where is your window?",
        lose("Drive straight into X2", "Rim protected", "The drop defender is already between you and the rim.", { "1": [267, 365], x2: [261, 379], x1: [277, 324] }),
        win("Take the balanced pull-up", "Open pull-up", "Stop in the space between the trailing guard and the big in drop.", { "1": [312, 273], x1: [289, 230], x2: [275, 327] })),
      read("Your guard has turned the corner. How do you occupy X2?",
        win("Roll down the open lane", "Roll threat", "A hard roll makes the big guard the rim and the ball handler at the same time.", { "1": [322, 279], "2": [222, 372], x2: [243, 344] }),
        lose("Stand at the screen", "One threat", "Standing lets X2 load up on the ball without tracking a roller.", { "1": [317, 280], x2: [283, 313] })),
      read("Your teammate has two defenders to read. Where do you space?",
        lose("Cut into the roller’s lane", "Crowded lane", "A second cut lets your defender help on both you and the roll.", { "3": [267, 394], "2": [228, 367], x3: [290, 366] }),
        win("Hold the weak-side corner", "Passing window", "Your width keeps the low defender stretched and leaves a target for the kickout.", { "3": [449, 411], "2": [224, 373], "1": [328, 273], x3: [396, 376] })),
    ],
  },
  {
    id: "pnr-switch", action: "Pick and roll", conceptId: "ball-screen", coverage: "Switch", side: "defense",
    start: screenEntry, screen: "2", cueActor: "2",
    freeze: frame(screenEntry, { "1": [320, 241], "2": [224, 237], x1: [241, 207], x2: [304, 278], x3: [393, 374] }),
    cue: "X2 has stepped up to the handler. The screener is sending their chest to the rim.",
    roles: ["Guard defender", "Screen defender", "Weak-side defender"],
    reads: [
      read("X2 has the ball. Who is your new assignment?",
        win("Get goal-side of the roller", "Switch completed", "Take the screener as soon as your teammate takes the ball. Get low before the seal.", { x1: [226, 320], "2": [219, 285], "1": [351, 263], x2: [330, 286] }),
        lose("Keep chasing the ball", "Free roll", "Two defenders stay with the dribble and the screener gets a clean lane.", { x1: [318, 248], "2": [237, 393], x2: [333, 284] }, "2")),
      read("Your guard called the switch. How do you keep the ball out of the lane?",
        lose("Sink back to the screener", "Downhill lane", "Dropping early gives the handler space before X1 can recover.", { x2: [240, 348], "1": [300, 380], x1: [221, 310] }),
        win("Square the handler outside the paint", "Ball contained", "Meet the drive with your chest while X1 finds the roll.", { x2: [319, 288], "1": [346, 258], x1: [225, 321], "2": [223, 292] })),
      read("The switch is covered. What do you do away from the ball?",
        win("Stay connected to the corner", "No free kickout", "Hold a position with sight of both players. You can help late if the ball actually gets downhill.", { x3: [411, 381], "3": [449, 407], "1": [357, 259], x2: [331, 282] }),
        lose("Commit to the paint early", "Corner exposed", "Giving up the corner before there is a drive creates an easy kickout.", { x3: [275, 360], "3": [451, 408] }, "3")),
    ],
  },
  {
    id: "dho-chase", action: "Dribble handoff", conceptId: "dho", coverage: "Chase", side: "offense",
    start: handoffEntry, screen: "2", cueActor: "x1",
    freeze: frame(handoffEntry, { "1": [360, 222], "2": [326, 219], x1: [395, 244], x2: [306, 258] }),
    cue: "X1 is on the receiver’s back hip. X2 is still below the exchange.",
    roles: ["Handoff receiver", "Handoff giver", "Weak-side spacer"],
    reads: [
      read("X1 trails. How do you take the handoff?",
        lose("Loop wide around the ball", "Defender recovers", "The wider route gives X1 room to slide between you and the rim.", { "1": [445, 175], x1: [407, 206] }, "1"),
        win("Take it outside and turn downhill", "Edge to the rim", "Brush the giver’s perimeter shoulder to put their body between you and the chaser.", { "1": [365, 334], x1: [389, 294], "2": [275, 260] }, "1")),
      read("X1 is chasing. What makes the exchange useful?",
        win("Hand it off and seal the chase line", "Receiver turns the corner", "A legal stationary body position protects the exchange, then you can open to the ball.", { "1": [346, 333], "2": [285, 245], x1: [376, 294] }, "1"),
        lose("Pass early and step away", "No separation", "The early pass turns a protected exchange into a regular catch against pressure.", { "2": [245, 199], "1": [391, 276], x1: [367, 300] }, "1")),
      read("The receiver turns the corner. Where do you go?",
        win("Give the drive width and stay ready", "Weak-side outlet", "Staying wide creates a long recovery for the help defender.", { "3": [49, 398], "1": [347, 335], x3: [140, 362] }, "1"),
        lose("Run toward the handoff", "Help comes for free", "Bringing your defender to the exchange closes the receiver’s driving window.", { "3": [257, 287], x3: [267, 317], "1": [365, 281] }, "1")),
    ],
  },
  {
    id: "dho-under", action: "Dribble handoff", conceptId: "dho", coverage: "Under", side: "defense",
    start: handoffEntry, screen: "2", cueActor: "1",
    freeze: frame(handoffEntry, { "1": [367, 206], "2": [319, 225], x1: [359, 288], x2: [294, 255], x3: [113, 367] }),
    cue: "The receiver approaches high. X1 is already on the rim side of the exchange.",
    roles: ["Receiver defender", "Giver defender", "Weak-side defender"],
    reads: [
      read("After going under, how do you contest the catch?",
        win("Relocate into the catch with high hands", "Catch contested", "Take away the quick pull-up while keeping a cushion against the drive.", { x1: [342, 214], "1": [355, 177], "2": [270, 257] }, "1"),
        lose("Stay parked in the lane", "Open catch", "Too much depth gives the receiver room to square up on the catch.", { x1: [314, 333], "1": [369, 173] }, "1")),
      read("X1 is going under. How do you protect both the handoff and a keeper?",
        lose("Jump to the receiver and leave the giver", "Keeper lane", "A premature switch lets the giver keep it and attack the gap you left.", { x2: [375, 192], "2": [249, 368] }),
        win("Show a body and recover to the giver", "Keeper contained", "A short show buys X1 recovery time while keeping you in position for the fake.", { x2: [295, 264], x1: [348, 227], "2": [275, 247], "1": [362, 185] }, "1")),
      read("Both teammates are in position. What closes the weak-side outlet?",
        lose("Chase across the floor", "Weak-side kickout", "Leaving your player to join a contained action gives the ball an easy release.", { x3: [274, 295], "3": [61, 394] }, "3"),
        win("Stay between your player and the rim", "Weak side covered", "Keep the corner attached and see both the pass and a late drive.", { x3: [122, 375], "3": [58, 400], "1": [354, 184] }, "1")),
    ],
  },
  {
    id: "give-go-overplay", action: "Give and go", conceptId: "give-and-go", coverage: "Overplay", side: "offense",
    start: giveGoEntry, cueActor: "x1",
    freeze: frame(giveGoEntry, { "1": [290, 198], x1: [323, 198], "2": [416, 254] }, "2"),
    cue: "After the wing pass, X1 steps into the return lane and opens the space behind them.",
    roles: ["Passer and cutter", "Wing passer", "Weak-side spacer"],
    reads: [
      read("X1 jumps the return pass. Where can you cut?",
        win("Cut behind X1 to the rim", "Behind the denial", "The defender’s feet are in the passing lane, leaving their back exposed.", { "1": [246, 385], x1: [308, 274] }, "1"),
        lose("Step back toward the ball", "Denial holds", "Moving toward the pass runs straight into the defender’s leverage.", { "1": [335, 202], x1: [353, 221] })),
      read("Your teammate cuts behind the denial. What gives them a clean catch?",
        lose("Force the pass across X1", "Passing lane covered", "A flat pass through the denial gives X1 a play on the ball.", { "1": [319, 237], x1: [345, 242] }),
        win("Lead the cutter into space", "Rim catch", "Deliver the pass away from the defender once the cutter clears their shoulder.", { "1": [244, 385], x1: [296, 291] }, "1")),
      read("The middle is opening for the cutter. Where do you go?",
        win("Stay wide for the kickout", "Two threats", "Spacing stretches the help defense across the floor and leaves the cutter a clear lane.", { "1": [248, 385], "3": [45, 412], x3: [111, 373] }, "1"),
        lose("Cut through the same lane", "Spacing lost", "Cutting into the same gap brings a second defender to the layup.", { "1": [244, 385], "3": [184, 391], x3: [207, 349] })),
    ],
  },
  {
    id: "give-go-help", action: "Give and go", conceptId: "give-and-go", coverage: "Rim help", side: "defense",
    start: giveGoEntry, cueActor: "1",
    freeze: frame(giveGoEntry, { "1": [262, 266], x1: [286, 212], "2": [415, 251], x3: [164, 364] }, "2"),
    cue: "O1 cuts after the pass. X1 is late to the rim and X3 is closest to the help line.",
    roles: ["Cutter defender", "Ball defender", "Low helper"],
    reads: [
      read("The cutter is ahead of you. What can you recover to?",
        lose("Follow directly behind and reach", "Layup lane stays open", "Reaching from behind can’t replace getting between the cutter and the rim.", { x1: [268, 328], "1": [250, 395] }, "1"),
        win("Sprint to the cutter’s inside shoulder", "Return pass squeezed", "Recover to the rim line and use your body to narrow the pass.", { x1: [248, 363], "1": [281, 357], x3: [185, 364] })),
      read("Ball on the wing. How can you help the late defender?",
        win("Pressure the pass while staying square", "Return pass delayed", "An active hand on the passing lane buys recovery time while your feet protect the drive.", { x2: [379, 252], "2": [424, 217], x1: [251, 363] }),
        lose("Turn toward the cutter and lose the ball", "Wing drive opens", "Turning away gives the passer a driving lane as the help is occupied.", { x2: [325, 289], "2": [382, 366] })),
      read("You are the low helper. What stops the layup while accounting for the corner?",
        win("Tag the cutter as X1 recovers", "Rim protected", "Show at the rim just long enough for X1 to recover, then get back to your shooter.", { x3: [215, 366], "1": [260, 339], x1: [280, 357] }),
        lose("Stay glued to the corner", "Unprotected rim", "With X1 behind the play, staying home concedes the return pass at the basket.", { x3: [95, 374], "1": [252, 395], x1: [275, 326] }, "1")),
    ],
  },
];

// The court timeline comes from the shared decision engine, the same one the 5 on 5 drills use.
const stage = (from: Frame, to: Frame, screen?: Offense): StagePlay =>
  stageBetween(from, to, screen ? [{ actor: screen, t: 0.47 }] : undefined);

export const setupStage = (scene: Scene) => stage(scene.start, scene.freeze, scene.screen);
export const choiceStage = (scene: Scene, choice: Choice) => consequenceTimeline({
  frames: { kind: "authored", start: scene.start, freeze: scene.freeze },
}, { id: scene.id, best: choice.won, ...choice, handoff: exchangeFor(scene, choice) })!.stage;

const exchangeFor = (scene: Scene, choice: Choice) => scene.conceptId === "dho" && choice.passTo === "1" && choice.label !== "Pass early and step away"
  ? { exchange: scene.freeze.spots["2"], clearance: choice.label === "Loop wide around the ball" ? 55 : 36 } : undefined;

export type Match = {
  phase: "ready" | "setup" | "read" | "outcome" | "review" | "summary";
  turn: number;
  roles: Record<Side, Role>;
  picks: (0 | 1)[];
  replay: number;
};

export const firstMatch: Match = { phase: "ready", turn: 0, roles: { offense: 0, defense: 0 }, picks: [], replay: 0 };

export type MatchEvent =
  | { type: "role"; side: Side; role: Role }
  | { type: "start" | "next" | "replay" | "restart" }
  | { type: "settle"; phase: "setup" | "outcome"; turn: number; replay: number }
  | { type: "pick"; choice: 0 | 1; turn: number };

export function playMatch(match: Match, event: MatchEvent): Match {
  switch (event.type) {
    case "role":
      return match.phase === "ready" ? { ...match, roles: { ...match.roles, [event.side]: event.role } } : match;
    case "start":
      return match.phase === "ready" ? { ...match, phase: "setup" } : match;
    case "settle":
      if (match.phase !== event.phase || match.turn !== event.turn || match.replay !== event.replay) return match;
      return { ...match, phase: event.phase === "setup" ? "read" : "review" };
    case "pick":
      return match.phase === "read" && match.turn === event.turn
        ? { ...match, phase: "outcome", picks: [...match.picks, event.choice] }
        : match;
    case "replay":
      return match.phase === "review" ? { ...match, phase: "outcome", replay: match.replay + 1 } : match;
    case "next":
      if (match.phase !== "review") return match;
      return match.turn + 1 === scenes.length
        ? { ...match, phase: "summary" }
        : { ...match, phase: "setup", turn: match.turn + 1, replay: 0 };
    case "restart":
      return match.phase === "summary" ? { ...firstMatch, roles: match.roles } : match;
  }
}

export function resultFor(match: Match, turn: number) {
  const scene = scenes[turn];
  return scene.reads[match.roles[scene.side]].choices[match.picks[turn]];
}

// The same six possessions in the shared decision model: one decision for each of the three
// players on the side the athlete is playing. The game above keeps its own six-possession loop
// and score; this is the data every other screen and the rollout matrix read.
export const possessions: Possession[] = scenes.map((scene) => ({
  id: `three-on-three:${scene.id}`,
  play: "three-on-three",
  playName: "3v3 Lab",
  action: scene.conceptId,
  actionName: scene.action,
  coverage: `${scene.id}:${scene.side}`,
  coverageName: scene.coverage,
  cueActor: scene.cueActor,
  cue: scene.cue,
  review: "Coach review required",
  frames: { kind: "authored", start: scene.start, freeze: scene.freeze, ...(scene.screen ? { screens: [{ actor: scene.screen, t: 0.47 }] } : {}) },
  decisions: scene.reads.map((r, i) => ({
    actor: actorFor(scene.side, i as Role),
    role: scene.roles[i],
    // Coach T, 2026-12-09: a scored prompt is neutral. What the athlete is looking at stays on the court.
    prompt: scene.side === "defense" ? "How do you guard it?" : actorFor(scene.side, i as Role) === scene.freeze.holder ? "What do you do with the ball?" : "What's your move?",
    situation: r.prompt,
    choices: r.choices.map((c, k) => ({ id: `${scene.id}:${i}:${k}`, label: c.label, result: c.result, why: c.why, best: c.won, move: c.move, passTo: c.passTo, handoff: exchangeFor(scene, c) })),
  })),
}));
