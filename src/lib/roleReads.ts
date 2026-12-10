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
// `at` moves the freeze to a later or earlier moment of the same timeline, for a player who decides then.
function onThePlay(base: Possession, id: string, fields: { coverageName: string; plain?: string; cueActor: string; cue: string; decisions: Decision[] }, at?: number): Possession {
  const { stage } = timelineOf(base);
  const freezeAt = at ?? timelineOf(base).freezeAt;
  return {
    id: `${base.play}:${id}`, play: base.play, playName: base.playName, action: base.action, actionName: base.actionName,
    coverage: id, review: "Coach review required", ...fields,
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
  const driver = (b: Possession, id: string, at: number, coverageName: string, plain: string, cueActor: string, cue: string, d: Decision) => onThePlay(b, id, { coverageName, plain, cueActor, cue, decisions: [d] }, at);
  const corner = driver(watch, "driver-hammer", 0.74, "Hammer is open", "X3 is caught on 4's screen", "x3", "3 is in the corner. X3 is caught on 4's screen, a long way from him.",
    decide("2", "Baseline driver", "ball", "You are on the baseline. 3 has faded to the corner and X3 is caught on the screen.",
      best("Baseline pass to 3 in the corner", "Corner three", "X3 is on 4's screen. The baseline pass gets there before he does.", undefined, { rest: restOf(watch, S(watch), 0.74) }),
      miss("Force the shot at the rim", "X2 and X5 are there", "You drove to make the defense watch you. The shot is the hard play here.", { x5: [372, 384] }),
      miss("Kick it out to 1", "X1 is on him", "X1 never left the top. The open player is behind the hammer screen.", { x1: [254, 186] }, { passTo: "1" })));
  const dump = driver(bigHelps, "driver-big", 0.66, "The big comes to the ball", "X5 left 5 to stop the drive", "x5", "X5 has left 5 and come to the baseline to stop the ball. X3 is tight to 3.",
    decide("2", "Baseline driver", "ball", "You are on the baseline. X5 has come over to stop you and X3 stayed with 3.",
      best("Drop it off to 5 cutting to the rim", "Layup for 5", "X5 left 5 to stop you. 5 cuts behind him with nobody there.", undefined, { rest: restOf(bigHelps, S(bigHelps), 0.66) }),
      miss("Baseline pass to 3 in the corner", "X3 is on him", "X3 stayed connected this time. That pass goes to a covered shooter.", { x3: [44, 396], "3": [22, 420] }, { passTo: "3" }),
      miss("Shoot over X5", "Contested at the rim", "X5 is in front of you with his hands up. His player is the one who is open.", { x5: [404, 410] })));
  const kick = driver(topHelps, "driver-top", 0.62, "The top drops down", "X1 left 1 to stop the drive", "x1", "X1 has dropped all the way from the top to the ball. Nobody is near 1.",
    decide("2", "Baseline driver", "ball", "You are on the baseline. X1 has dropped down from the top to stop you.",
      best("Kick it out to 1 at the top", "Open shot for 1", "X1 came all the way down. The player he left is the open one.", undefined, { rest: restOf(topHelps, S(topHelps), 0.62) }),
      miss("Baseline pass to 3 in the corner", "X3 is on him", "X3 stayed with 3. The help came from the top, so the top is open.", { x3: [44, 396], "3": [22, 420] }, { passTo: "3" }),
      miss("Drop it off to 5", "X5 is with him", "X5 never left 5. That pass goes into a defender.", { x5: [322, 292] })));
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
  return { ...base, possessions: [before, corner, dump, kick, cutter, helpers] };
}

// ---------- Post Splits (2026-12-10, third batch) ----------
// 1 to 2, 2 into 5 in the post, then 2 screens for 1 (the split) while 3 and 4 exchange on the
// weak side. Each read is taken at the moment of the play's own timeline where it can be seen.
function postSplits(base: Drill): Drill {
  const [caught, bothGo, trap] = base.possessions;
  const S = (b: Possession) => timelineOf(b).stage;
  const passer = (b: Possession, id: string, coverageName: string, plain: string, cueActor: string, cue: string, d: Decision) => onThePlay(b, id, { coverageName, plain, cueActor, cue, decisions: [d] }, 0.79);
  const wing = passer(caught, "post-wing", "Caught on the screen", "X1 is stuck on 2's screen", "x1", "1 is on the wing. X1 is still up by 2's screen.",
    decide("5", "Post passer", "ball", "You have it in the post. 1 has come off 2's screen to the wing and X1 is caught.",
      best("Pass out to 1 on the wing", "Open three", "X1 is on the screen. 1 is the open player and it is the shortest pass.", undefined, { rest: restOf(caught, S(caught), 0.79) }),
      miss("Hit 2 going to the rim", "X2 is with him", "X2 stayed with the screener. Nothing opened behind the screen.", { "2": [330, 300], x2: [320, 320] }),
      miss("Skip it to 3", "X3 is with him", "X3 followed 3 on the exchange. That is the longest pass to a covered player.", { x3: [166, 200] }, { passTo: "3" })));
  const rim = passer(bothGo, "post-rim", "Both go with the cutter", "X1 and X2 both followed 1", "x2", "X1 and X2 are both out on the wing with 1. Nobody is guarding 2.",
    decide("5", "Post passer", "ball", "You have it in the post. Both X1 and X2 went out to the wing with 1.",
      best("Hit 2 cutting to the rim", "Layup for 2", "Two defenders went with one cutter. The screener is the one they left.", undefined, { rest: restOf(bothGo, S(bothGo), 0.79) }),
      miss("Pass out to 1 on the wing", "Two defenders on him", "Both of them went to 1. That pass goes into a crowd.", { x1: [424, 250] }, { passTo: "1" }),
      miss("Skip it to 3", "X3 is with him", "The mistake was made on your side of the floor, not the weak side.", { x3: [166, 200] }, { passTo: "3" })));
  const skip = passer(trap, "post-skip", "Trap from the weak side", "X3 left 3 to trap the post", "x3", "X3 has come across the lane to trap you. 3 is alone in the slot.",
    decide("5", "Post passer", "ball", "You have it in the post and X3 has come across the lane to trap you.",
      best("Skip it to 3 on the weak side", "Open shot for 3", "The trap came from 3's defender. The player he left is open.", undefined, { rest: restOf(trap, S(trap), 0.79) }),
      miss("Hold it and go to work", "Trapped", "Two defenders are on you. The ball has to leave before the trap closes.", { x3: [316, 376], x5: [316, 396] }),
      miss("Pass out to 1 on the wing", "X1 is back", "X1 got through the screen this time. The open player is across the floor.", { x1: [424, 266] }, { passTo: "1" })));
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
  return { ...base, possessions: [wing, rim, skip, split, screener, weak] };
}

const BUILD: Record<string, (base: Drill) => Drill> = { line, "elbow-scissors": elbowScissors, zoom, hammer, "post-splits": postSplits };
export const withRoleReads = (base: Drill): Drill => BUILD[base.id]?.(base) ?? base;
// What each seat is called on the role picker.
export const ROLE_NAMES: Record<string, Record<string, string>> = {
  line: { "2": "Corner shooter", "3": "Inbounder", "4": "Screener", "5": "Comes off the screen", x2: "Guarding the corner", x5: "Guarding 5" },
  "elbow-scissors": { "4": "Lifts from the corner", "5": "Has the ball at the elbow", x3: "Guarding the wing", x5: "Guarding 5 at the elbow" },
  zoom: { "2": "Takes the handoff", "5": "Has the ball", x5: "Guarding 5 at the handoff" },
  hammer: { "2": "Baseline driver", "3": "Weak-side shooter", "4": "Hammer screener", "5": "Strong-side big", x1: "Guarding the top", x3: "Guarding the weak-side wing" },
  "post-splits": { "1": "Cutter", "2": "Screener on the split", "3": "Weak-side corner", "5": "Post passer", x1: "Guarding the cutter", x3: "Guarding the weak-side corner" },
};
