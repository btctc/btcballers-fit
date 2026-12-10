// Role reads for the plays after Iverson Curl: Line, Elbow Scissors and Zoom (2026-12-10).
// Each one starts from the play's own timeline, so the athlete watches the real action run into
// the freeze, then answers as one player. Every decision here is a coaching draft and is marked
// "Coach review required". Nothing here is labeled as approved.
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
function onThePlay(base: Possession, id: string, fields: { coverageName: string; plain?: string; cueActor: string; cue: string; decisions: Decision[] }): Possession {
  const { stage, freezeAt } = timelineOf(base);
  return {
    id: `${base.play}:${id}`, play: base.play, playName: base.playName, action: base.action, actionName: base.actionName,
    coverage: id, review: "Coach review required", ...fields,
    frames: { kind: "authored", start: frameAt(stage, 0), freeze: frameAt(stage, freezeAt), setup: { stage, from: 0, to: freezeAt }, ...(stage.inbounder ? { inbounder: stage.inbounder } : {}) },
  };
}
// The rest of a play's own timeline from its freeze: the real handoff, cut or pass.
const restOf = (base: Possession, stage = timelineOf(base).stage): Timeline => ({ stage, from: timelineOf(base).freezeAt, to: 1 });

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
    review: "Coach review required", frames: { kind: "authored", start, freeze, screens: [{ actor: "4", t: 0.62 }], inbounder: "3" },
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
  ]);
  const switched = make("switch", "Switch", "X4 takes 5 and X5 takes 4", "x4", "X4 switched onto 5. X5 is behind 4, and 4 is opening to the other block.", at({ x4: [332, 428], x5: [292, 386], "4": [272, 424] }), [
    decide("3", "Inbounder", "open", "X4 has switched onto 5. 4 has X5 on his back at the other block.",
      best("4 on the other block", "4 scores on the seal", "On the switch X5 is behind 4. 4 opened to the ball with nobody between you.", { "4": [266, 426] }, { passTo: "4" }),
      miss("5 in front of the ball", "X4 switched onto him", "X4 took 5 on the switch. That pass goes into a defender.", { x4: [328, 440] }),
      miss("2 in the corner", "X2 is on him", "X2 never left the corner. The switch left 4 open, not 2.", { x2: [452, 414] }, { passTo: "2" })),
    decide("4", "Screener", "act", "You set the screen and X4 switched onto 5. X5 is behind you.",
      best("Open to the ball on the other block", "Sealed, at the rim", "You set the screen first, then turned to the ball with X5 on your back. That is the open spot on a switch.", { "4": [266, 426] }, { passTo: "4" }),
      miss("Follow 5 to the ball", "Two in one spot", "You brought X5 to the same place X4 already is.", { "4": [314, 430], x5: [300, 412] })),
  ]);
  return { ...base, possessions: [caught, fronted, switched] };
}

// ---------- Elbow Scissors ----------
function elbowScissors(base: Drill): Drill {
  const [trail, backsOff] = base.possessions;
  const play = plays.find((p) => p.id === "elbow-scissors")!;
  const helpers = onThePlay(trail, "roles-up", {
    coverageName: "X5 is up on the ball", cueActor: "x5",
    cue: "5 has it at the elbow with X5 up on him. X3 is with 3 on the wing. The cutters are going by.",
    decisions: [
      decide("x5", "Guarding 5 at the elbow", "guard", "5 has the ball at the elbow and two cutters are going by you.",
        best("Stay up on 5 with a hand on the ball", "No shot, harder pass", "The ball is the threat you own. A hand up takes away the jumper and makes the pass to a cutter harder.", { x5: [318, 292] }),
        miss("Back off into the lane", "5 turns and shoots", "The cutters have their own defenders. Backing off gives 5 a face-up shot with nobody on him.", { x5: [316, 330] })),
      decide("x3", "Guarding the wing", "guard", "The cutters are going to the rim and your player is on the far wing.",
        best("Stay with 3, one step toward the lane", "Wing covered", "You can show a hand in the lane and still get back to 3 on the pass.", { x3: [132, 280] }),
        miss("Leave 3 to help at the rim", "3 is open in the corner", "5 sees you go. 3 slides to the corner and the pass beats you there.", { x3: [226, 384], "3": [20, 420] }, { passTo: "3" })),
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
    ],
  });
  return { ...base, possessions: [...base.possessions, helpers, lift] };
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
    ],
  };
}

const BUILD: Record<string, (base: Drill) => Drill> = { line, "elbow-scissors": elbowScissors, zoom };
export const withRoleReads = (base: Drill): Drill => BUILD[base.id]?.(base) ?? base;
// What each seat is called on the role picker.
export const ROLE_NAMES: Record<string, Record<string, string>> = {
  line: { "2": "Corner shooter", "3": "Inbounder", "4": "Screener", "5": "Comes off the screen", x2: "Guarding the corner", x5: "Guarding 5" },
  "elbow-scissors": { "4": "Lifts from the corner", "5": "Has the ball at the elbow", x3: "Guarding the wing", x5: "Guarding 5 at the elbow" },
  zoom: { "2": "Takes the handoff", "5": "Has the ball", x5: "Guarding 5 at the handoff" },
};
