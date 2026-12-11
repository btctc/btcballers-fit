// Role reads for the plays after Iverson Curl: Line, Elbow Scissors and Zoom (2026-12-10).
// Each one starts from the play's own timeline, so the athlete watches the real action run into
// the freeze, then answers as one player. Coach T looked through these on 2026-12-10. Nothing
// here is labeled as approved. He changes a read later if he does not like it after playing.
import type { StagePlay } from "@/components/CourtStage";
import { holderAt, spotAt, type Choice, type Decision, type Drill, type Frame, type Moves, type Possession, type Timeline } from "@/lib/decisions";
import { plays, toStage } from "@/lib/plays";

const frameAt = (stage: StagePlay, t: number): Frame => ({
  spots: Object.fromEntries(stage.actors.map((a) => [a.id, spotAt(stage, a.id, t)!.map(Math.round) as [number, number]])),
  holder: holderAt(stage, t),
});
const moved = (f: Frame, move: Moves, holder = f.holder): Frame => ({ spots: { ...f.spots, ...(move as Record<string, [number, number]>) }, holder });
let n = 0;
type Extra = { passTo?: string; rest?: Timeline; handoff?: Choice["handoff"]; via?: Choice["via"] };
const choice = (best: boolean, label: string, result: string, why: string, move?: Moves, extra: Extra = {}): Choice => ({ id: `r${(n += 1)}`, label, result, why, best, ...(move ? { move } : {}), ...extra });
const best = (label: string, result: string, why: string, move?: Moves, extra?: Extra) => choice(true, label, result, why, move, extra);
const miss = (label: string, result: string, why: string, move?: Moves, extra?: Extra) => choice(false, label, result, why, move, extra);
const PROMPT: Record<string, string> = { cut: "What's your cut?", go: "Where do you go?", act: "What do you do?", ball: "What do you do with the ball?", open: "Who is open?", guard: "How do you guard it?" };
const decide = (actor: string, role: string, ask: keyof typeof PROMPT, situation: string, ...choices: Choice[]): Decision => ({ actor, role, prompt: PROMPT[ask], situation, choices });

type Base = Possession & { frames: Extract<Possession["frames"], { kind: "timeline" }> };
const timelineOf = (p: Possession): Base["frames"] => {
  if (p.frames.kind !== "timeline") throw new Error(`${p.id} has no play timeline`);
  return p.frames;
};
// A role possession on the exact frame the play freezes on, reached by the play's own movement.
// `at` moves the freeze to a later or earlier moment of the same timeline, for a player who decides then.
function onThePlay(base: Possession, id: string, fields: { coverageName: string; plain?: string; cueActor: string; cue: string; decisions: Decision[] }, at?: number, on?: StagePlay): Possession {
  const stage = on ?? timelineOf(base).stage;
  const freezeAt = at ?? timelineOf(base).freezeAt;
  return {
    id: `${base.play}:${id}`, play: base.play, playName: base.playName, action: base.action, actionName: base.actionName,
    coverage: id, review: "In play", ...fields,
    frames: { kind: "authored", start: frameAt(stage, 0), freeze: frameAt(stage, freezeAt), setup: { stage, from: 0, to: freezeAt }, ...(stage.inbounder ? { inbounder: stage.inbounder } : {}) },
  };
}
// The rest of a play's own timeline from its freeze: the real handoff, cut or pass.
const restOf = (base: Possession, stage = timelineOf(base).stage, from = timelineOf(base).freezeAt): Timeline => ({ stage, from, to: 1 });

// ---------- Line (baseline out of bounds) ----------
// The play draws one defense for all three reads, so each coverage gets a freeze of its own here,
// where the athlete can see it: X5 caught behind the screen, X5 in front with X2 sunk in, and the switch.
function line(base: Drill): Drill {
  const [first] = base.possessions;
  const { stage, freezeAt } = timelineOf(first);
  const start = frameAt(stage, 0);
  const at = (move: Moves) => moved(frameAt(stage, freezeAt), move);
  const make = (id: string, coverageName: string, plain: string, cueActor: string, cue: string, freeze: Frame, decisions: Decision[]): Possession => ({
    id: `line:${id}`, play: "line", playName: first.playName, action: first.action, actionName: first.actionName, coverage: id, coverageName, plain, cueActor, cue, decisions,
    review: "In play", frames: { kind: "authored", start, freeze, screens: [{ actor: "4", t: 0.62 }], inbounder: "3" },
  });
  const caught = make("caught", "Caught on the screen", "X5 is stuck behind 4", "x5", "4 screened X5. X5 is behind the screen and 5 is alone in front of the ball.", at({ x5: [288, 384] }), [
    decide("3", "Inbounder", "open", "X5 is caught behind 4's screen. 5 is in front of you.",
      best("5 in front of the ball", "Layup for 5", "X5 is behind the screen. 5 is the closest player to you and nobody is between you.", { "5": [318, 428] }, { passTo: "5" }),
      miss("2 in the corner", "X2 is on him", "X2 never left the corner. The closer pass was open.", { x2: [452, 414] }, { passTo: "2" }),
      miss("4 on the other block", "X4 is with him", "4 is still screening and X4 is attached to him.", { x4: [290, 414] })),
    decide("5", "Comes off the screen", "cut", "4 has screened your defender and you have a step.",
      best("Step to the ball in front of the rim", "Open at the rim", "X5 is behind the screen. Go to the ball now, while he is still there.", { "5": [318, 428] }, { passTo: "5" }),
      miss("Wait behind the screen", "X5 gets back", "Standing still gives X5 time to get around 4 and back to you.", { x5: [322, 392] })),
    decide("x5", "Guarding 5", "guard", "4 is screening you and 5 is stepping to the ball.",
      best("Get over the screen on the ball side", "Between 5 and the ball", "The pass comes from under the basket. Stay between your player and the ball.", { x5: [330, 426] }),
      miss("Trail behind the screen", "5 is open at the rim", "Behind the screen you are on the wrong side of 5. The inbounder throws it right to him.", { "5": [318, 428], x5: [302, 400] }, { passTo: "5" })),
    decide("2", "Corner shooter", "go", "4 has screened X5 and 5 is stepping to the ball. X2 is next to you in the corner.",
      best("Stay wide in the corner", "X2 stays out of the lane", "X2 has to stay with you out there. That keeps the help away from 5 at the rim.", { "5": [318, 428] }, { passTo: "5" }),
      miss("Cut along the baseline to the ball", "X2 comes with you", "You brought your defender to the spot 5 is stepping into.", { "2": [392, 446], x2: [370, 436] })),
    decide("4", "Screener", "act", "You have screened X5 and 5 has a step toward the ball.",
      best("Hold the screen until 5 is past you", "5 is open at the rim", "X5 is on your back. One more second of screen is the whole play.", { "5": [318, 428] }, { passTo: "5" }),
      miss("Leave early for the other block", "X5 gets free", "You let X5 go. He is back in front of 5 before the pass.", { "4": [272, 424], x5: [326, 414] })),
    decide("x2", "Guarding the corner", "guard", "4 has screened X5 and 5 is open in front of the ball. You are on 2 in the corner.",
      best("Sink in front of 5, then get back out to 2", "No layup", "Your teammate is caught on the screen and you are the closest help. The rim comes first. The corner pass is longer and you can run it down.", { x2: [356, 426] }),
      miss("Stay in the corner with 2", "Layup for 5", "X5 is beaten and nobody else is close. The pass under the rim is the one you cannot give up.", { "5": [318, 428] }, { passTo: "5" })),
  ]);
  const fronted = make("fronted", "Front and sink", "X5 is in front of 5 and X2 sinks in", "x2", "X5 jumped in front of 5. X2 left the corner and sank toward the lane.", at({ x5: [332, 442], x2: [398, 428] }), [
    decide("3", "Inbounder", "open", "X5 is in front of 5 and X2 has sunk in toward the lane.",
      best("2 in the corner", "Open shot in the corner", "X2 left 2 to help inside. The corner is the open player.", { x2: [432, 420] }, { passTo: "2" }),
      miss("5 in front of the ball", "X5 is in the way", "X5 is between you and 5. That pass gets tipped.", { x5: [332, 456] }),
      miss("4 on the other block", "X4 is with him", "X4 stayed with 4. Nothing changed on that side.", { x4: [290, 414] })),
    decide("2", "Corner shooter", "go", "X2 has left you and sunk toward the lane.",
      best("Stay wide in the corner, hands ready", "Open shot", "Your defender left. The farther you are from the lane, the longer his run back.", { x2: [432, 420] }, { passTo: "2" }),
      miss("Cut to the ball", "X2 guards two", "You ran to where X2 already is. Now one defender has you and 5.", { "2": [404, 448] })),
    decide("x2", "Guarding the corner", "guard", "X5 has fronted 5 and the ball is still out of bounds.",
      best("Stay home on 2, one step toward the lane", "Corner covered", "X5 has 5 fronted. You can show help with one step and still take away the corner.", { x2: [444, 418] }),
      miss("Sink into the lane", "2 is open in the corner", "X5 already has 5. Leaving the corner gives the inbounder his easiest pass.", { x2: [398, 428] }, { passTo: "2" })),
    decide("5", "Comes off the screen", "cut", "X5 has jumped in front of you, between you and the ball. X2 has sunk in behind you.",
      best("Hold X5 on your hip and stay inside", "2 is open in the corner", "While you keep X5 and X2 busy inside, nobody can get back out to the corner.", { x2: [432, 420] }, { passTo: "2" }),
      miss("Run out to the corner", "Two players in one spot", "You took your defender to the open shooter.", { "5": [432, 434], x5: [412, 440] })),
    decide("4", "Screener", "act", "X5 got in front of 5 and X2 has sunk into the lane. X4 is still on you.",
      best("Stay on your block and keep X4 with you", "2 is open in the corner", "X4 cannot help on the corner pass while he is guarding you on the other side of the lane.", { x2: [432, 420] }, { passTo: "2" }),
      miss("Cut across to the corner side", "X4 comes with you", "You brought one more defender to the side where the open shot was.", { "4": [376, 414], x4: [362, 400] })),
    decide("x5", "Guarding 5", "guard", "You got around 4's screen and 5 is stepping to the ball.",
      best("Stay in front of 5, between him and the ball", "No pass to 5", "The inbounder is a few feet away. If you are in front, he cannot throw it to 5.", { x5: [332, 446] }),
      miss("Slide behind 5", "5 catches at the rim", "Behind him you are no help. The pass is short and he scores before you can react.", { x5: [334, 386], "5": [322, 430] }, { passTo: "5" })),
  ]);
  const switched = make("switch", "Switch", "X4 takes 5 and X5 takes 4", "x4", "X4 switched onto 5. X5 is behind 4, and 4 is opening to the other block.", at({ x4: [332, 428], x5: [292, 386], "4": [272, 424] }), [
    decide("3", "Inbounder", "open", "X4 has switched onto 5. 4 has X5 on his back at the other block.",
      best("4 on the other block", "4 scores on the seal", "On the switch X5 is behind 4. 4 opened to the ball with nobody between you.", { "4": [266, 426] }, { passTo: "4" }),
      miss("5 in front of the ball", "X4 switched onto him", "X4 took 5 on the switch. That pass goes into a defender.", { x4: [328, 440] }),
      miss("2 in the corner", "X2 is on him", "X2 never left the corner. The switch left 4 open, not 2.", { x2: [452, 414] }, { passTo: "2" })),
    decide("4", "Screener", "act", "You set the screen and X4 switched onto 5. X5 is behind you.",
      best("Open to the ball on the other block", "Sealed, at the rim", "You set the screen first, then turned to the ball with X5 on your back. That is the open spot on a switch.", { "4": [266, 426] }, { passTo: "4" }),
      miss("Follow 5 to the ball", "Two in one spot", "You brought X5 to the same place X4 already is.", { "4": [314, 430], x5: [300, 412] })),
    decide("5", "Comes off the screen", "go", "X4 has switched onto you. 4 is opening to the other block with X5 behind him.",
      best("Clear out toward the corner side and take X4 with you", "4 has the block alone", "The open player is 4. Take your new defender away so nobody can help on him.", { "5": [378, 410], x4: [364, 420], "4": [266, 426] }, { passTo: "4" }),
      miss("Stay in front of the ball", "X4 can help on 4", "Standing there keeps X4 one step from the pass to 4.", { x4: [306, 432] })),
    decide("2", "Corner shooter", "go", "X4 and X5 have switched. 4 is opening to the other block. X2 is still on you.",
      best("Stay wide so 4 has the block alone", "4 scores on the seal", "The switch left 4 open. Your job is to keep X2 as far from him as you can.", { "4": [266, 426] }, { passTo: "4" }),
      miss("Come to the block to help", "X2 is in the lane", "You brought a third defender to the block 4 was sealing.", { "2": [384, 428], x2: [362, 424] })),
    decide("x5", "Guarding 5", "guard", "You switched: X4 took 5 and you have 4 now. 4 is opening to the other block.",
      best("Get in front of 4 on the ball side", "No pass to 4", "After a switch on an inbound, get between your new player and the ball right away.", { x5: [290, 440] }),
      miss("Stay behind 4", "4 scores on the seal", "Behind him you are sealed. The inbounder throws it to his hands.", { "4": [266, 426] }, { passTo: "4" })),
    decide("x2", "Guarding the corner", "guard", "X4 and X5 have switched. 4 is opening to the other block with X5 behind him.",
      best("Stay with 2 in the corner", "Corner covered", "The pass to 4 is on the other side of the lane. You cannot get there, and leaving gives up the corner too.", { x2: [446, 416] }),
      miss("Run across to help on 4", "2 is open in the corner", "You are too far away to stop 4. All you did was leave the shooter.", { x2: [364, 432] }, { passTo: "2" })),
  ]);
  return { ...base, possessions: [caught, fronted, switched] };
}

// ---------- Elbow Scissors ----------
function elbowScissors(base: Drill): Drill {
  const [trail, backsOff, helps] = base.possessions;
  const play = plays.find((p) => p.id === "elbow-scissors")!;
  const counter = toStage(play, 1, true); // the handoff counter: 5 dribbles at 4, who turns the corner
  const helpers = onThePlay(trail, "roles-up", {
    coverageName: "X5 is up on the ball", cueActor: "x5",
    cue: "5 has it at the elbow with X5 up on him. X3 is with 3 on the wing. The cutters are going by.",
    decisions: [
      decide("x5", "Guarding 5 at the elbow", "guard", "5 has the ball at the elbow and two cutters are going by you.",
        best("Stay up on 5 with a hand on the ball", "No shot, harder pass", "The ball is the threat you own. A hand up takes away the jumper and makes the pass to a cutter harder.", { x5: [318, 292] }),
        miss("Back off into the lane", "5 turns and shoots", "The cutters have their own defenders. Backing off gives 5 a face-up shot with nobody on him.", { x5: [316, 330] })),
      decide("x3", "Guarding 3 on the weak side", "guard", "The cutters are going to the rim and your player is on the far wing.",
        best("Stay with 3, one step toward the lane", "Wing covered", "You can show a hand in the lane and still get back to 3 on the pass.", { x3: [132, 280] }),
        miss("Leave 3 to help at the rim", "3 is open in the corner", "5 sees you go. 3 slides to the corner and the pass beats you there.", { x3: [226, 384], "3": [20, 420] }, { passTo: "3" })),
      decide("4", "Lifts from the corner", "go", "5 has it at the elbow and the cutters are going by. You are in the corner with X4.",
        best("Stay in the corner", "X4 is too far to help", "The cut finishes on your side of the rim. If you stay wide, X4 has a long way to go.", undefined, { rest: restOf(trail) }),
        miss("Cut to the rim too", "Three cutters, no room", "You brought X4 into the lane the cutters were using.", { "4": [404, 398], x4: [384, 388] })),
    ],
  });
  const lift = onThePlay(backsOff, "roles-lift", {
    coverageName: "X5 backs off and X4 trails the lift", cueActor: "x4",
    cue: "Both cutters are covered and X5 has backed off. 4 is lifting out of the corner with X4 behind him.",
    decisions: [
      decide("4", "Lifts from the corner", "go", "5 has it at the elbow with room. You are lifting and X4 is trailing you.",
        best("Keep lifting to 5's outside shoulder for the handoff", "Handoff, then downhill", "X4 is behind you. Take it on 5's outside shoulder and turn the corner before he catches up.", undefined, { rest: restOf(backsOff, toStage(play, 1, true)) }),
        miss("Stop on the wing", "X4 catches up", "Stopping gives the trailing defender time to get back in front of you.", { x4: [446, 330] }),
        miss("Go back to the corner", "No exchange", "5 was dribbling at you. Going away from him ends the action.", { "4": [480, 420], x4: [452, 404] })),
      decide("x5", "Guarding 5 at the elbow", "guard", "Both cutters are covered. You backed into the lane and 5 is facing the basket.",
        best("Close back out to 5 with a hand up", "No free shot", "The cutters have defenders. The ball at the elbow is yours, so take the shot away.", { x5: [322, 294] }),
        miss("Stay back in the lane", "5 turns and shoots", "Nobody else can get to 5. From the lane you are watching an open shot.", undefined, { rest: restOf(backsOff) })),
    ],
  });
  // After the handoff: the same counter, a moment later, for the two defenders who can still change it.
  const handoff = onThePlay(backsOff, "roles-handoff", {
    coverageName: "Handoff with X4 trailing", cueActor: "x4",
    cue: "4 has taken the handoff from 5 and X4 is behind him. X5 is back in the lane.",
    decisions: [
      decide("x5", "Guarding 5 at the elbow", "guard", "5 handed it to 4 and X4 is trailing the handoff. You are back in the lane.",
        best("Come up and contain the ball until X4 is back", "4 has to slow down", "X4 is behind the play. You are the one defender in front of the ball, so meet it before 4 gets a free pull-up.", { x5: [358, 298], "4": [394, 258] }),
        miss("Stay back at the rim", "4 pulls up in space", "With X4 trailing and you at the rim, the space in between belongs to 4.", undefined, { rest: restOf(backsOff, counter, 0.9) })),
      decide("x3", "Guarding 3 on the weak side", "guard", "4 has the handoff on the other side with X4 trailing. X5 is in the lane.",
        best("Stay with 3, one step toward the lane", "Wing covered", "X5 is already between the ball and the rim. You can show a hand and still get back to 3.", { x3: [132, 280] }),
        miss("Leave 3 to help at the rim", "3 is open on the wing", "X5 had the rim. 4 sees you go and throws it across to 3.", { x3: [226, 360] }, { passTo: "3" })),
    ],
  }, 0.9, counter);
  // Coach T: against a low drop, the pull-up before you reach the big.
  const downhill = onThePlay(backsOff, "roles-downhill", {
    coverageName: "X5 sits back", plain: "Low drop", cueActor: "x5",
    cue: "4 has the handoff and is turning the corner. X5 is back in the lane and X4 is behind the ball.",
    decisions: [
      decide("4", "Lifts from the corner", "ball", "You took the handoff and you are turning the corner. X5 is sitting back in the lane and X4 is behind you.",
        best("Pull up before you reach X5", "Open pull-up", "X5 is back at the rim and X4 is trailing. The space in between is your shot.", { "4": [388, 284], x4: [412, 262] }),
        miss("Drive all the way into X5", "X5 is waiting", "He stayed back to take the rim away. You dribbled into the one place he is guarding.", { "4": [340, 352], x5: [326, 374], x4: [366, 330] }),
        miss("Stop and hold the ball", "X4 catches up", "The handoff put X4 behind you. Stopping gives that back.", { "4": [400, 250], x4: [392, 272] })),
    ],
  }, 0.92, counter);
  const recover = onThePlay(helps, "roles-recover", {
    coverageName: "X3 helped on the cutters", cueActor: "3",
    cue: "X3 left the corner to help in the lane. 3 is alone in the corner and 5 still has the ball.",
    decisions: [
      decide("x3", "Guarding 3 on the weak side", "guard", "You left 3 to help on the cutters. 5 still has the ball and 3 is alone in the corner.",
        best("Sprint back out to 3 with a hand up", "Shot contested", "You helped. Now the cutters are covered, so get back before the pass does.", { x3: [58, 404] }, { passTo: "3" }),
        miss("Stay in the lane", "Open corner three", "The cutters have their defenders. You are guarding nobody, and 5 throws it to your player.", undefined, { rest: restOf(helps) })),
    ],
  });
  return { ...base, possessions: [...base.possessions, helpers, lift, handoff, downhill, recover] };
}

// ---------- Zoom ----------
function zoom(base: Drill): Drill {
  const [trail, under, stepsUp] = base.possessions;
  const receiver = (b: Possession, id: string, coverageName: string, cueActor: string, d: Decision) => onThePlay(b, id, { coverageName, cueActor, cue: b.cue, decisions: [d] });
  return {
    ...base,
    possessions: [
      ...base.possessions,
      onThePlay(trail, "roles-trail", {
        coverageName: "Trail", cueActor: "x2", cue: "X2 is behind 2, following him over the top to the handoff. X5 is still with 5.",
        decisions: [
          decide("2", "Takes the handoff", "cut", "You are coming to 5's outside shoulder and X2 is trailing you.",
            best("Take it and turn the corner", "Downhill off the handoff", "X2 is behind you. Turn the corner tight off 5 and he stays there.", undefined, { rest: restOf(trail) }),
            miss("Stop behind the handoff", "X2 catches up", "Stopping lets the trailing defender get back in front of you.", { x2: [352, 226] }, { passTo: "2" })),
          decide("x5", "Guarding 5 at the handoff", "guard", "2 is coming to the handoff with X2 trailing him.",
            best("Stay connected to 5 and stay below the ball", "Two on two", "You can slow 2's turn for a step and still have 5. That gives X2 time to get back.", { x5: [318, 222] }),
            miss("Step up to take 2", "5 keeps it and drives", "When you jump to 2, 5 fakes the handoff and nobody is between him and the rim.", { x5: [342, 224], "5": [298, 300] })),
        ],
      }),
      receiver(under, "roles-under", "Under", "x2", decide("2", "Takes the handoff", "cut", "You are coming to the handoff and X2 has gone under it.",
        best("Stop behind the handoff and shoot", "Open shot behind 5", "X2 went under, so 5 is between you and him. Stop where the screen is.", undefined, { rest: restOf(under) }),
        miss("Turn the corner", "X2 is waiting", "X2 went under to meet you on the other side. You dribbled into him.", { "2": [296, 244], x2: [300, 268] }, { passTo: "2" }))),
      receiver(stepsUp, "roles-step-up", "X5 steps up", "x5", decide("2", "Takes the handoff", "cut", "You are coming to the handoff and X5 has stepped up to take you.",
        best("Run through and let 5 keep it", "5 drives the open lane", "X5 left 5 to take you. Keep going so X5 goes with you, and 5 has the lane.", undefined, { rest: restOf(stepsUp) }),
        miss("Take the handoff anyway", "X5 is on you", "X5 stepped up to take exactly this. You caught it with two defenders near you.", { "2": [330, 206], x5: [344, 224] }, { passTo: "2" }))),
      // X5's other two reads come later in the same action: after the handoff, and after he gets it wrong.
      onThePlay(trail, "roles-contain", {
        coverageName: "Trail", plain: "2 has turned the corner", cueActor: "x2",
        cue: "2 has the ball going downhill with X2 behind him. 5 is rolling to the rim.",
        decisions: [
          decide("x5", "Guarding 5 at the handoff", "guard", "2 turned the corner off the handoff with X2 trailing. 5 is rolling next to you.",
            best("Stay between the ball and the rim until X2 is back", "Ball contained", "You are the only defender in front of 2. Slow him down, then find 5 again.", { x5: [252, 318], x2: [256, 250], "2": [236, 286] }),
            miss("Stay with 5 on the roll", "Layup for 2", "Nobody is in front of the ball. X2 is behind it and you went with the roller.", undefined, { rest: restOf(trail, timelineOf(trail).stage, 0.9) }),
            miss("Run out at 2 above the foul line", "5 is behind you", "You left the rim. 2 drops it to 5 rolling with nobody there.", { x5: [252, 272], "5": [300, 372] }, { passTo: "5" })),
        ],
      }, 0.9),
      onThePlay(stepsUp, "roles-recover", {
        coverageName: "X5 steps up", plain: "5 kept the ball", cueActor: "5",
        cue: "X5 stepped up to take 2 and 5 kept the ball. 5 is turning to the rim with X5 above him.",
        decisions: [
          decide("x5", "Guarding 5 at the handoff", "guard", "You stepped up to 2, and 5 faked the handoff and kept it.",
            best("Turn and sprint to the rim, inside 5", "Contested at the rim", "You are beaten for a step. The way back is a straight line to the rim, not a chase from behind.", { x5: [286, 340], "5": [286, 300] }),
            miss("Stay with 2", "Layup for 5", "2 does not have the ball. 5 is driving and nobody is between him and the rim.", undefined, { rest: restOf(stepsUp, timelineOf(stepsUp).stage, 0.85) })),
        ],
      }, 0.85),
    ],
  };
}

// ---------- Hammer (2026-12-10, third batch) ----------
// 2 drives the baseline from the right wing. On the weak side 4 sets the hammer screen on X3 and
// 3 fades to the corner. The play draws one defense at its freeze, so each read gets the moment
// of the play's own timeline where the athlete can see that coverage.
function hammer(base: Drill): Drill {
  const [watch, bigHelps, topHelps] = base.possessions;
  const S = (b: Possession) => timelineOf(b).stage;
  const before = onThePlay(watch, "hammer-coming", {
    coverageName: "Ball watching on the weak side", cueActor: "x3",
    cue: "2 is driving the baseline. X3 has turned his head to the ball and 4 is below him, ready to screen.",
    decisions: [
      decide("4", "Hammer screener", "act", "2 is driving the baseline and X3 has turned to watch the ball.",
        best("Set the flare screen on X3", "Hammer screen is set", "X3 is watching the ball. Screen him now and 3 fades behind you to the corner.", undefined, { rest: restOf(watch) }),
        miss("Cut to the rim", "X4 is in the lane", "You brought your defender to the ball and left 3 with no screen.", { "4": [226, 392], x4: [250, 380] }),
        miss("Stay where you are", "No screen for 3", "X3 can turn back and find 3. The corner pass is gone.", { x3: [112, 270] })),
      decide("3", "Weak-side shooter", "go", "2 is driving the baseline. 4 is coming to screen your defender, who is watching the ball.",
        best("Fade to the corner behind 4's screen", "Open in the corner", "The baseline pass comes to the corner. Stay wide and let 4 take X3 off you.", undefined, { rest: restOf(watch) }),
        miss("Cut toward the ball", "Into the help", "You ran into the defenders who are already watching the ball.", { "3": [196, 300], x3: [200, 320] }),
        miss("Stay on the wing", "No passing lane", "From the baseline 2 cannot see or reach the wing. The corner is the window.", { x3: [112, 262] })),
      decide("x3", "Guarding the weak-side wing", "guard", "2 is driving the baseline on the other side and your player is on the wing behind you.",
        best("See the ball and your player, and stay connected", "3 is covered", "Help with your eyes and one step. If you lose 3, the screen and the corner three come next.", { x3: [108, 272] }),
        miss("Turn and watch the ball", "Hammer three", "You never saw 4 coming. He screens you and 3 is alone in the corner.", undefined, { rest: restOf(watch) })),
    ],
  });
  const driver = (b: Possession, id: string, at: number, coverageName: string, plain: string, cueActor: string, cue: string, ...decisions: Decision[]) => onThePlay(b, id, { coverageName, plain, cueActor, cue, decisions }, at);
  const corner = driver(watch, "driver-hammer", 0.74, "Hammer is open", "X3 is late getting to the corner", "x3", "3 is in the corner. X3 lost him on the screen and is late getting back out to him.",
    decide("2", "Baseline driver", "ball", "You are on the baseline. 3 has faded to the corner and X3 is late getting out to him.",
      best("Baseline pass to 3 in the corner", "Corner three", "X3 lost 3 on the screen and is still on his way back. The baseline pass gets there before he does.", undefined, { rest: restOf(watch, S(watch), 0.74) }),
      miss("Force the shot at the rim", "X2 and X5 are there", "You drove to make the defense watch you. The shot is the hard play here.", { x5: [372, 384] }),
      miss("Kick it out to 1", "X1 is on him", "X1 never left the top. The open player is behind the hammer screen.", { x1: [254, 186] }, { passTo: "1" })),
    decide("5", "Strong-side big", "cut", "2 is on the baseline. X5 is still with you at the elbow.",
      best("Stay at the elbow", "Corner three", "X5 never left you. If you stay high, he stays out of the baseline pass to the corner.", undefined, { rest: restOf(watch, S(watch), 0.74) }),
      miss("Cut to the rim behind X5", "X5 comes with you", "Your defender did not leave. You brought him into the lane the baseline pass goes through.", { "5": [318, 372], x5: [304, 388] }),
      miss("Go set a screen for 1", "Away from the play", "Nobody needs a screen at the top. The shot is in the corner.", { "5": [286, 196], x5: [292, 226] })),
    decide("x3", "Guarding the weak-side wing", "guard", "4's screen took you off 3. He is in the corner and 2 is looking at him.",
      best("Sprint to the corner with a hand up", "Shot contested", "You are beaten for a step. Take the shortest way to the shooter and get a hand in his eyes.", { x3: [50, 414] }, { passTo: "3" }),
      miss("Stop and watch the pass", "Open corner three", "Slowing down leaves 3 alone for the catch and the shot.", undefined, { rest: restOf(watch, S(watch), 0.74) })));
  const dump = driver(bigHelps, "driver-big", 0.66, "The big comes to the ball", "X5 left 5 to stop the drive", "x5", "X5 has left 5 and come to the baseline to stop the ball. X3 is tight to 3.",
    decide("2", "Baseline driver", "ball", "You are on the baseline. X5 has come over to stop you and X3 stayed with 3.",
      best("Drop it off to 5 cutting to the rim", "Layup for 5", "X5 left 5 to stop you. 5 cuts behind him with nobody there.", undefined, { rest: restOf(bigHelps, S(bigHelps), 0.66) }),
      miss("Baseline pass to 3 in the corner", "X3 is on him", "X3 stayed connected this time. That pass goes to a covered shooter.", { x3: [44, 396], "3": [22, 420] }, { passTo: "3" }),
      miss("Shoot over X5", "Contested at the rim", "X5 is in front of you with his hands up. His player is the one who is open.", { x5: [404, 410] })),
    decide("3", "Weak-side shooter", "go", "2 is on the baseline and X5 went to the ball. X3 is sitting below you, on the way to the corner.",
      best("Stay on the wing", "X3 stays out of the lane", "X3 is guarding the corner fade. Keep him out there, away from 5's cut.", undefined, { rest: restOf(bigHelps, S(bigHelps), 0.66) }),
      miss("Fade to the corner behind 4's screen", "X3 is already there", "X3 is below you, on that path. You ran into your own defender.", { "3": [40, 372], x3: [50, 350] }),
      miss("Cut toward the ball", "Into 5's cut", "5 is cutting to the rim. You brought X3 to the one place the ball is going.", { "3": [200, 320], x3: [196, 344] })),
    decide("4", "Hammer screener", "act", "X3 stayed tight to 3. X5 has gone to the ball and 5 is about to cut.",
      best("Stay where you are", "The rim is clear for 5", "There is nobody to screen. Staying wide keeps X4 out of the lane 5 is cutting into.", undefined, { rest: restOf(bigHelps, S(bigHelps), 0.66) }),
      miss("Cut to the rim", "Two cutters, one lane", "5 is already cutting there. You brought X4 to him.", { "4": [210, 388], x4: [232, 384] }),
      miss("Set the flare screen on X3", "Nobody to screen", "X3 is already below 3. The screen hits nobody, and the play is on the other side.", { "4": [84, 296] })),
    decide("x3", "Guarding the weak-side wing", "guard", "2 is on the baseline. X5 went to the ball and 5 is cutting to the rim. 3 is next to you.",
      best("Stay with 3", "3 is covered", "You are the farthest defender from the rim. The low help comes from X4, not from the wing.", { x3: [62, 268] }),
      miss("Leave 3 to help on 5", "3 is open in the corner", "You cannot get to the rim in time. 3 fades to the corner and the pass finds him.", { x3: [170, 340], "3": [22, 420] }, { passTo: "3" })),
    decide("x1", "Guarding the top", "guard", "X5 has already gone to the baseline to stop 2. You are at the top with 1.",
      best("Stay in the gap, one step down", "1 is still covered", "One helper is already on the ball. Stay where you can still get to 1 on the kick out.", { x1: [270, 232] }),
      miss("Drop all the way to the ball", "1 is open at the top", "Now two of you left your players. 2 kicks it out to 1.", { x1: [384, 380] }, { passTo: "1" })));
  const kick = driver(topHelps, "driver-top", 0.62, "The top drops down", "X1 left 1 to stop the drive", "x1", "X1 has dropped all the way from the top to the ball. Nobody is near 1.",
    decide("2", "Baseline driver", "ball", "You are on the baseline. X1 has dropped down from the top to stop you.",
      best("Kick it out to 1 at the top", "Open shot for 1", "X1 came all the way down. The player he left is the open one.", undefined, { rest: restOf(topHelps, S(topHelps), 0.62) }),
      miss("Baseline pass to 3 in the corner", "X3 is on him", "X3 stayed with 3. The help came from the top, so the top is open.", { x3: [44, 396], "3": [22, 420] }, { passTo: "3" }),
      miss("Drop it off to 5", "X5 is with him", "X5 never left 5. That pass goes into a defender.", { x5: [322, 292] })),
    decide("3", "Weak-side shooter", "go", "2 is on the baseline and X1 dropped down to him. X3 is sitting below you, on the way to the corner.",
      best("Stay on the wing", "The kick out goes to 1", "X3 has the corner covered. 1 is the open player, and you keep X3 away from him by staying wide.", undefined, { rest: restOf(topHelps, S(topHelps), 0.62) }),
      miss("Fade to the corner behind 4's screen", "X3 is already there", "X3 is below you, on that path. You ran into your own defender.", { "3": [40, 372], x3: [50, 350] }),
      miss("Cut toward the ball", "Into the help", "X1 and X2 are both at the ball. You ran to the crowd.", { "3": [200, 320], x3: [196, 344] })),
    decide("4", "Hammer screener", "act", "X3 stayed tight to 3 and X1 has dropped to the ball. 1 is alone at the top.",
      best("Stay where you are", "Open shot for 1", "The help came from the top. Stay wide and keep X4 from running out at 1.", undefined, { rest: restOf(topHelps, S(topHelps), 0.62) }),
      miss("Cut to the rim", "X4 is in the lane", "You brought another defender toward the ball and 2 has less room.", { "4": [210, 388], x4: [232, 384] }),
      miss("Set the flare screen on X3", "Nobody to screen", "X3 is already below 3. The open player is 1 at the top.", { "4": [84, 296] })),
    decide("5", "Strong-side big", "cut", "2 is on the baseline and X1 dropped down to him. X5 is still with you at the elbow.",
      best("Stay at the elbow", "Open shot for 1", "X5 never left you. Stay put and the kick out to 1 has a clear path.", undefined, { rest: restOf(topHelps, S(topHelps), 0.62) }),
      miss("Cut to the rim behind X5", "X5 comes with you", "Your defender did not leave. Now three defenders are near the ball.", { "5": [318, 372], x5: [304, 388] }),
      miss("Go set a screen for 1", "You brought X5 to the shooter", "1 is open. Walking X5 up to him takes the shot away.", { "5": [286, 196], x5: [280, 216] })),
    decide("x1", "Guarding the top", "guard", "You dropped all the way to the ball. 1 is alone at the top and 2 is looking at him.",
      best("Sprint back to 1 with a hand up", "Shot contested", "You left him, so the pass is coming. Get back on a straight line and take away the easy shot.", { x1: [262, 190] }, { passTo: "1" }),
      miss("Stay on the ball", "Open shot for 1", "2 already has a defender. The player you left is the one who shoots.", undefined, { rest: restOf(topHelps, S(topHelps), 0.62) })));
  const cutter = onThePlay(bigHelps, "big-leaves", {
    coverageName: "The big comes to the ball", plain: "X5 left 5 to stop the drive", cueActor: "x5", cue: "X5 has left 5 and gone to the baseline to stop the ball.",
    decisions: [
      decide("5", "Strong-side big", "cut", "2 is on the baseline and X5 has left you to stop him.",
        best("Cut to the rim behind X5", "Open at the rim", "Your defender left. Go to the space he left, where 2 can drop it off.", undefined, { rest: restOf(bigHelps, S(bigHelps), 0.6) }),
        miss("Stay at the elbow", "No drop-off", "From the baseline 2 cannot reach the elbow. He needs you at the rim.", { x5: [396, 398] }),
        miss("Go set a screen for 1", "Away from the ball", "X5 already left you. Moving away from the rim wastes the advantage.", { "5": [286, 196] })),
    ],
  }, 0.6);
  const helpers = onThePlay(topHelps, "help-choices", {
    coverageName: "Baseline drive", cueActor: "2", cue: "2 has beaten X2 to the baseline. X1 is at the top with 1 and X5 is with 5 at the elbow.",
    decisions: [
      decide("x1", "Guarding the top", "guard", "2 is driving the baseline and you are guarding 1 at the top.",
        best("Stay in the gap, one step down", "1 is still covered", "You can show a hand and still get back to 1 on the kick out.", { x1: [270, 232] }),
        miss("Drop all the way to the ball", "1 is open at the top", "You left the easiest pass on the floor. 2 kicks it out to your player.", undefined, { rest: restOf(topHelps) })),
    ],
  });
  // in the order the action happens, so each player's three reads build on each other
  return { ...base, possessions: [before, helpers, cutter, corner, dump, kick] };
}

// ---------- Post Splits (2026-12-10, third batch) ----------
// 1 to 2, 2 into 5 in the post, then 2 screens for 1 (the split) while 3 and 4 exchange on the
// weak side. Each read is taken at the moment of the play's own timeline where it can be seen.
function postSplits(base: Drill): Drill {
  const [caught, bothGo, trap] = base.possessions;
  const S = (b: Possession) => timelineOf(b).stage;
  const passer = (b: Possession, id: string, coverageName: string, plain: string, cueActor: string, cue: string, ...decisions: Decision[]) => onThePlay(b, id, { coverageName, plain, cueActor, cue, decisions }, 0.79);
  const wing = passer(caught, "post-wing", "Caught on the screen", "X1 is stuck on 2's screen", "x1", "1 is on the wing. X1 is still up by 2's screen.",
    decide("5", "Post passer", "ball", "You have it in the post. 1 has come off 2's screen to the wing and X1 is caught.",
      best("Pass out to 1 on the wing", "Open three", "X1 is on the screen. 1 is the open player and it is the shortest pass.", undefined, { rest: restOf(caught, S(caught), 0.79) }),
      miss("Hit 2 going to the rim", "X2 is with him", "X2 stayed with the screener. Nothing opened behind the screen.", { "2": [330, 300], x2: [320, 320] }),
      miss("Skip it to 3", "X3 is with him", "X3 followed 3 on the exchange. That is the longest pass to a covered player.", { x3: [166, 200] }, { passTo: "3" })),
    decide("x1", "Guarding the cutter", "guard", "You got caught on 2's screen. 1 is on the wing and 5 is looking at him.",
      best("Sprint to 1 with a hand up", "Shot contested", "The pass is coming. Run at the shooter's hands and make him shoot over you.", { x1: [420, 250] }, { passTo: "1" }),
      miss("Stop and watch the pass", "Open three for 1", "You stayed on the screen. 1 catches and shoots with nobody near him.", undefined, { rest: restOf(caught, S(caught), 0.79) })));
  const rim = passer(bothGo, "post-rim", "Both go with the cutter", "X1 and X2 both followed 1", "x2", "X1 and X2 are both out on the wing with 1. Nobody is guarding 2.",
    decide("5", "Post passer", "ball", "You have it in the post. Both X1 and X2 went out to the wing with 1.",
      best("Hit 2 cutting to the rim", "Layup for 2", "Two defenders went with one cutter. The screener is the one they left.", undefined, { rest: restOf(bothGo, S(bothGo), 0.79) }),
      miss("Pass out to 1 on the wing", "Two defenders on him", "Both of them went to 1. That pass goes into a crowd.", { x1: [424, 250] }, { passTo: "1" }),
      miss("Skip it to 3", "X3 is with him", "The mistake was made on your side of the floor, not the weak side.", { x3: [166, 200] }, { passTo: "3" })),
    decide("1", "Cutter", "cut", "You came off the screen to the wing and both X1 and X2 came with you.",
      best("Stay wide on the wing", "Layup for 2", "You have two defenders. Keep them both out here and 2 has the rim alone.", undefined, { rest: restOf(bothGo, S(bothGo), 0.79) }),
      miss("Cut down the middle to the post", "Two defenders back in the lane", "2 was open because both of them were with you. Now they are back at the rim.", { "1": [372, 330], x1: [356, 312], x2: [384, 340] }),
      miss("Come back to the top", "X2 can get back", "Moving away from the wing lets X2 leave you and find 2 again.", { "1": [372, 190], x2: [352, 250] })),
    decide("3", "Weak-side corner", "go", "You lifted to the slot on the exchange. X3 came with you and 2 is cutting to the rim.",
      best("Stay in the slot", "Layup for 2", "X3 has to guard you up here. That keeps him out of the lane 2 is cutting into.", undefined, { rest: restOf(bothGo, S(bothGo), 0.79) }),
      miss("Cut to the rim", "You brought the help", "You walked X3 into the lane. Now he is standing where 2 wanted to score.", { "3": [214, 330], x3: [236, 352] })),
    decide("x3", "Guarding the weak-side corner", "guard", "X1 and X2 both went with 1. 2 is cutting to the rim alone and you are in the slot with 3.",
      best("Stay with 3", "3 is covered", "You are too far from the rim to get there. Leaving only opens a second player.", { x3: [172, 210] }),
      miss("Leave 3 to chase 2", "3 is open in the slot", "You were never going to reach the rim. 5 throws it out to the player you left.", { x3: [236, 330] }, { passTo: "3" })));
  const skip = passer(trap, "post-skip", "Trap from the weak side", "X3 left 3 to trap the post", "x3", "X3 has come across the lane to trap you. 3 is alone in the slot.",
    decide("5", "Post passer", "ball", "You have it in the post and X3 has come across the lane to trap you.",
      best("Skip it to 3 on the weak side", "Open shot for 3", "The trap came from 3's defender. The player he left is open.", undefined, { rest: restOf(trap, S(trap), 0.79) }),
      miss("Hold it and go to work", "Trapped", "Two defenders are on you. The ball has to leave before the trap closes.", { x3: [316, 376], x5: [316, 396] }),
      miss("Pass out to 1 on the wing", "X1 is back", "X1 got through the screen this time. The open player is across the floor.", { x1: [424, 266] }, { passTo: "1" })),
    decide("1", "Cutter", "cut", "X3 has come across to trap 5. X1 is back on you on the wing.",
      best("Stay wide on the wing", "Skip pass to 3", "The open player is across the floor. Stay wide so X1 cannot help on the trap or the skip.", undefined, { rest: restOf(trap, S(trap), 0.79) }),
      miss("Cut down the middle to the post", "Into the trap", "Two defenders are already on 5. You brought a third.", { "1": [372, 330], x1: [360, 316] }),
      miss("Come back to the top", "In the way of the skip", "The pass to 3 goes over the top. You and X1 are now standing in its path.", { "1": [340, 180], x1: [330, 204] })),
    decide("2", "Screener on the split", "cut", "You set the screen and 1 used it. X3 has come across to trap 5 and X2 is still on you.",
      best("Stay where the screen was", "Skip pass to 3", "X2 is with you this time. Hold your spot above the post so the pass over the top stays open.", undefined, { rest: restOf(trap, S(trap), 0.79) }),
      miss("Cut to the rim", "Into the trap", "The lane already has two defenders on 5. You brought X2 too.", { "2": [330, 300], x2: [320, 320] }),
      miss("Follow 1 to the wing", "Two players in one spot", "You took X2 to the wing, where X1 already is.", { "2": [408, 224], x2: [392, 240] })),
    decide("3", "Weak-side corner", "go", "You lifted to the slot. X3 has left you and gone across the lane to trap 5.",
      best("Stay in the slot with your hands ready", "Open shot", "Your defender left. Stand where 5 can see you and be ready to shoot.", undefined, { rest: restOf(trap, S(trap), 0.79) }),
      miss("Cut to the rim", "Into the crowd", "X3 and X5 are both in the lane with 5. The room is where you already were.", { "3": [214, 330] }),
      miss("Go back to the corner", "Out of the passer's view", "4 is already down there, and 5 cannot throw it that far out of a trap.", { "3": [60, 380] })),
    decide("x1", "Guarding the cutter", "guard", "X3 has gone to trap the post. You are back on 1 on the wing.",
      best("Stay between 1 and the ball", "No easy pass out", "The wing is the short pass out of the trap. Take it away and 5 has to throw the long one.", { x1: [404, 292] }),
      miss("Go join the trap", "1 is open on the wing", "Two defenders are enough. You left the closest pass out.", { x1: [352, 350] }, { passTo: "1" })),
    decide("x3", "Guarding the weak-side corner", "guard", "You came across the lane to trap 5. He is looking over the top at 3.",
      best("Stay on the trap with your hands high", "The skip pass is slow", "You already left. Make the long pass go over your hands so a teammate has time to get to 3.", { x3: [312, 374] }, { passTo: "3" }),
      miss("Stop halfway back to 3", "Guarding nobody", "Halfway is the worst place to be. 5 has room again and 3 is still open.", { x3: [236, 300] }, { passTo: "3" })));
  const split = onThePlay(caught, "split-screen", {
    coverageName: "Split cut", cueActor: "x1", cue: "2 has set the screen next to 1. X1 is on the high side of it.",
    decisions: [
      decide("1", "Cutter", "cut", "The ball is in the post and 2 has set a screen for you.",
        best("Come off 2's screen to the wing", "Open on the wing", "2 is set. Use his shoulder and X1 runs into the screen.", undefined, { rest: restOf(caught) }),
        miss("Cut down the middle to the post", "You brought X1 to 5", "Now three defenders are near the ball and 5 has no room.", { "1": [330, 296], x1: [318, 280] }),
        miss("Stay at the top", "The screen is wasted", "2 came to screen for you. Standing still gives the defense nothing to guard.", {})),
      decide("x1", "Guarding the cutter", "guard", "The ball is in the post and 2 is screening you.",
        best("Get over the screen and stay with 1", "1 is covered", "1 is going to the wing for a shot. Go over the top so you arrive with him.", { x1: [360, 178], "1": [436, 262] }),
        miss("Stop and watch the post", "Open three for 1", "You ran into the screen with your eyes on the ball. 1 is alone on the wing.", undefined, { rest: restOf(caught) })),
      decide("3", "Weak-side corner", "go", "The ball is in the post on the other side. You are in the weak-side corner and 4 is above you.",
        best("Exchange with 4: lift to the slot", "X3 has to follow", "The exchange moves both weak-side defenders. X3 cannot sit in the lane and still guard you.", undefined, { rest: restOf(caught) }),
        miss("Stay in the corner", "X3 sits in the lane", "Standing still lets X3 leave you and help on the post.", { x3: [206, 378] })),
      decide("2", "Screener on the split", "act", "The ball is in the post. You have set the screen next to 1 and he has not used it yet.",
        best("Hold the screen until 1 is past you", "1 comes off open", "You passed, then you screened for the next player. Stay set until he has used it.", undefined, { rest: restOf(caught) }),
        miss("Leave for the rim now", "X2 is with you", "1 had not used the screen yet, and X2 never left you. Nobody got open.", { "2": [340, 300], x2: [330, 318], "1": [436, 262], x1: [416, 250] }),
        miss("Go to the wing with 1", "Two players in one spot", "You took X2 to the same place 1 is cutting to.", { "2": [420, 236], x2: [402, 250] })),
    ],
  });
  const screener = onThePlay(bothGo, "screener-rim", {
    coverageName: "Both go with the cutter", plain: "X1 and X2 both followed 1", cueActor: "x2", cue: "Your defender left you and went with 1. X1 went too.",
    decisions: [
      decide("2", "Screener on the split", "cut", "You set the screen. Both X1 and X2 went out to the wing with 1.",
        best("Cut to the rim", "Open at the rim", "You set the screen first and your defender left with the cutter. The rim is open behind them.", undefined, { rest: restOf(bothGo, S(bothGo), 0.79) }),
        miss("Stay where the screen was", "Nobody to pass to", "5 needs a target. Two defenders left you and you gave them nothing to worry about.", {}),
        miss("Follow 1 to the wing", "Four players in one spot", "You ran to the two defenders who left you.", { "2": [408, 224] })),
    ],
  }, 0.79);
  const weak = onThePlay(trap, "weak-side-trap", {
    coverageName: "Post entry", cueActor: "5", cue: "5 has the ball in the post. You are on the weak side with 3 in the corner.",
    decisions: [
      decide("x3", "Guarding the weak-side corner", "guard", "5 has the ball in the post and your player is in the weak-side corner.",
        best("Stay with 3 through the exchange", "3 is covered", "3 and 4 are about to exchange so you cannot help. Go with your player and keep the skip pass covered.", { "3": [150, 175], x3: [176, 217], "4": [22, 418], x4: [83, 407] }),
        miss("Leave 3 to trap the post", "Skip pass to 3", "5 sees you coming. He throws it over the top to the player you left.", undefined, { rest: restOf(trap) })),
    ],
  });
  // the split first, then what each coverage leaves open
  return { ...base, possessions: [split, weak, screener, wing, rim, skip] };
}

const BUILD: Record<string, (base: Drill) => Drill> = { line, "elbow-scissors": elbowScissors, zoom, hammer, "post-splits": postSplits };
export const withRoleReads = (base: Drill): Drill => BUILD[base.id]?.(base) ?? base;
// What each seat is called on the role picker.
export const ROLE_NAMES: Record<string, Record<string, string>> = {
  line: { "2": "Corner shooter", "3": "Inbounder", "4": "Screener", "5": "Comes off the screen", x2: "Guarding the corner", x5: "Guarding 5" },
  "elbow-scissors": { "4": "Lifts from the corner", "5": "Has the ball at the elbow", x3: "Guarding 3 on the weak side", x5: "Guarding 5 at the elbow" },
  zoom: { "2": "Takes the handoff", "5": "Has the ball", x5: "Guarding 5 at the handoff" },
  hammer: { "2": "Baseline driver", "3": "Weak-side shooter", "4": "Hammer screener", "5": "Strong-side big", x1: "Guarding the top", x3: "Guarding the weak-side wing" },
  "post-splits": { "1": "Cutter", "2": "Screener on the split", "3": "Weak-side corner", "5": "Post passer", x1: "Guarding the cutter", x3: "Guarding the weak-side corner" },
};
