// Iverson Curl, every coverage, as possessions for the shared decision engine.
//
// The first three keep the reads the play already had (src/lib/plays.ts, "iverson-curl"): curl
// when the defender trails, stop on the wing when he goes under, and 5 rolls when X5 steps out.
// The switch and the top-lock come from the starter Coach T reviewed on 2026-12-09. His rulings:
//   - The step-out and the switch are separate reads. On the step-out X5 stops 2 while X2 works
//     back to 2. On the switch X5 takes 2 and X2 takes 5. The freeze has to show which.
//   - The switch is graded by the window the athlete can see. Lane to 5 clean: feed 5. A clean
//     catch for 2 with room to go downhill at X5, in its own freeze: attack the mismatch.
//   - X3 starts in normal weak-side help, seeing the ball and his player. The top-lock tells 2 to
//     backcut. X3 tells the passer what is open. Hugging the corner is a separate mistake.
//   - "Top-lock", with "Deny the cut" as the plain words. 5 slips when he leaves before setting
//     the screen. 5 rolls when he sets it and then turns to the basket.
// Every decision here still needs his review. None is marked as approved.
import type { Point } from "@/lib/courtMath";
import type { Choice, Decision, Drill, Frame, Moves, Possession } from "@/lib/decisions";

const START: Frame = {
  holder: "1",
  spots: {
    "1": [250, 138], "2": [72, 270], "3": [480, 420], "4": [170, 272], "5": [330, 272],
    x1: [250, 172], x2: [100, 288], x3: [430, 388], x4: [184, 302], x5: [316, 302],
  },
};
const at = (moves: Moves, holder = START.holder): Frame => ({ spots: { ...START.spots, ...(moves as Record<string, Point>) }, holder });
const OVER_THE_TOP: Point[] = [[170, 232], [250, 236]]; // 2's Iverson cut, over 4 and then 5

let n = 0;
const choice = (best: boolean, label: string, result: string, why: string, move?: Moves, passTo?: string | readonly string[], via?: Choice["via"]): Choice => ({ id: `c${(n += 1)}`, label, result, why, best, move, ...(typeof passTo === "string" ? { passTo } : passTo ? { passes: passTo } : {}), ...(via ? { via } : {}) });
const best = (label: string, result: string, why: string, move?: Moves, passTo?: string | readonly string[], via?: Choice["via"]) => choice(true, label, result, why, move, passTo, via);
const miss = (label: string, result: string, why: string, move?: Moves, passTo?: string | readonly string[], via?: Choice["via"]) => choice(false, label, result, why, move, passTo, via);
// The third argument is what the athlete is looking at. It goes to the coach's review sheet. The
// prompt the athlete is scored on is neutral and is filled in below (Coach T, 2026-12-09).
const decide = (actor: string, role: string, situation: string, ...choices: Choice[]): Decision => ({ actor, role, prompt: "", situation, choices });
const NEUTRAL: Record<string, string> = { "2": "What's your cut?", "3": "Where do you go?", "4": "What do you do?", "5": "What do you do?" };
const neutral = (p: Possession): Possession => ({
  ...p,
  decisions: p.decisions.map((d) => ({
    ...d,
    prompt: d.actor.startsWith("x") ? "How do you guard it?" : p.frames.kind === "authored" && p.frames.freeze.holder === d.actor ? "What do you do with the ball?" : (NEUTRAL[d.actor] ?? "What do you do?"),
  })),
});

const base = { play: "iverson-curl", playName: "Iverson Curl", action: "iverson", actionName: "Iverson cut", review: "In play" as const };

const trail: Possession = {
  ...base, id: "iverson-curl:trail", coverage: "trail", coverageName: "Trail",
  cueActor: "x2", cue: "X2 is following 2 over the top of both screens. X5 is still with 5.",
  frames: {
    kind: "authored", start: START,
    freeze: at({ "2": [374, 248], x2: [320, 234] }),
    screens: [{ actor: "4", t: 0.35 }, { actor: "5", t: 0.8 }],
    via: { "2": OVER_THE_TOP, x2: [[150, 252], [236, 226]] },
  },
  decisions: [
    decide("2", "Cutter", "X2 is trailing you over the screens. What is your cut?",
      best("Curl tight around 5 to the rim", "Curl to the rim", "A trailing defender is behind you. Curling keeps him there all the way to the rim.", { "2": [296, 378], x2: [352, 318] }, "2"),
      miss("Stop on the wing", "X2 catches up", "Stopping gives the trailing defender time to get back in front of you.", { "2": [426, 240], x2: [404, 250] })),
    decide("1", "Ball handler", "2 curls with X2 on his back. What do you do with the ball?",
      best("Hit 2 on the curl", "Curl to the rim", "2 is ahead of his defender now. The pass has to leave while he is still ahead.", { "2": [296, 378], x2: [352, 318] }, "2"),
      miss("Hold it and wait", "The gap closes", "Waiting lets X2 catch up. The advantage was 2's head start.", { "2": [296, 378], x2: [292, 352] })),
    decide("x2", "Guarding the cutter", "You trailed 2 over the screens and he curls. How do you guard it?",
      best("Stay on his hip to the rim", "Still attached", "Chasing on his hip keeps you close enough to bother the catch.", { "2": [296, 378], x2: [318, 362] }),
      miss("Leave him to go for the steal", "2 is alone at the rim", "If you miss the ball, nobody is guarding the cutter.", { "2": [296, 378], x2: [300, 250] }, "2")),
    // Coach T, 2026-12-09: X1 contains 1 and pressures the pass while staying in position to guard the drive.
    decide("x1", "Guarding the ball", "2 is curling off the screens and you are on the ball.",
      best("Contain 1 and pressure the pass", "Ball contained", "You stay between 1 and the rim with a hand in the passing lane. The pass is harder and the drive is still guarded.", { x1: [252, 164], "2": [318, 318], x2: [330, 286] }),
      miss("Jump the passing lane", "1 drives past you", "Reaching for the pass takes you out of position. 1 has an open lane.", { x1: [296, 196], "1": [232, 236] }),
      miss("Drop off to help on the curl", "1 has a free look", "Nobody is on the ball. 1 can shoot it or throw any pass he wants.", { x1: [270, 250], "2": [296, 378], x2: [352, 318] })),
    // Coach T, 2026-12-09: X4 gives a quick bump and recovers when X2 is trailing and 2 has a clear curl into the lane.
    decide("x4", "Guarding the first screener", "X2 is trailing and 2 has a clear curl into the lane.",
      best("Bump the cutter, then recover to 4", "Bump, then back to 4", "X2 is behind and nobody is between 2 and the lane. One quick bump gives X2 time to catch up, and you are back on 4 before the outlet is there.", { x4: [186, 300], "2": [304, 336], x2: [322, 312] }, undefined, { x4: [[262, 322]], "2": [[322, 286]] }),
      miss("Stay connected to 4", "2 has a free run", "Nobody slowed the curl. 2 gets to the rim ahead of X2.", { "2": [296, 378], x2: [352, 318] }, "2"),
      miss("Chase 2 and leave 4 open", "4 is the outlet", "A bump is one step and back. You stayed with the cutter after the bump, so 1 throws it to 4 at the elbow.", { x4: [286, 356], "2": [296, 378], x2: [322, 352] }, "4", { x4: [[262, 322]] })),
    // Coach T, 2026-12-09: X3 starts in normal weak-side help: off the corner, not in the lane, able to get back.
    decide("x3", "Low helper", "2 is curling to the rim with X2 on his hip. You are the low help, off 3 in the corner.",
      best("Hold your help spot, off the corner and out of the lane", "Ready to help and to get back", "X2 is still attached and X4 can bump the curl. From here you can reach the rim or the corner.", { "2": [304, 336], x2: [322, 312] }),
      miss("Run into the lane early", "3 is open in the corner", "X2 is on the cutter's hip. Leaving now gives 1 an easy pass to the corner.", { x3: [330, 384], "2": [296, 378], x2: [318, 362] }, "3"),
      miss("Hug the corner", "No help at the rim", "From the corner you cannot get to the rim if the curl gets free.", { x3: [464, 412], "2": [296, 378], x2: [352, 318] }, "2")),
  ],
};

const under: Possession = {
  ...base, id: "iverson-curl:under", coverage: "under", coverageName: "Under",
  cueActor: "x2", cue: "X2 cut under the screens and is waiting in the lane.",
  frames: {
    kind: "authored", start: START,
    freeze: at({ "2": [374, 248], x2: [300, 304] }),
    screens: [{ actor: "4", t: 0.35 }, { actor: "5", t: 0.8 }],
    via: { "2": OVER_THE_TOP, x2: [[160, 304], [240, 312]] },
  },
  decisions: [
    decide("2", "Cutter", "X2 went under the screens and is waiting in the lane. What is your cut?",
      best("Stop on the wing", "Open on the wing", "The defender is in the lane, so the room is on the wing.", { "2": [426, 240], x2: [286, 306] }, "2"),
      miss("Curl into the lane", "X2 is waiting", "Curling takes you straight to the defender who went under.", { "2": [316, 344], x2: [304, 332] })),
    decide("1", "Ball handler", "X2 is in the lane and 2 stops on the wing. What do you do with the ball?",
      best("Hit 2 on the wing", "Open on the wing", "2 has room because his defender chose the lane.", { "2": [426, 240], x2: [286, 306] }, "2"),
      miss("Wait for the curl", "No curl is coming", "2 will not curl into a defender who is waiting. The wing is open now.", { "2": [426, 240], x2: [372, 262] })),
    decide("x2", "Guarding the cutter", "You went under and 2 stops on the wing with the ball coming. What now?",
      best("Close out under control", "Shot contested", "Going under gives up room. Close it with a hand up, on balance.", { "2": [426, 240], x2: [398, 256] }, "2"),
      miss("Stay in the lane", "2 is open", "Nobody is near the shooter.", { "2": [426, 240] }, "2")),
    // Coach T, 2026-12-09: X4 bumps only when the curl is clear. Here X2 already has the lane.
    decide("x4", "Guarding the first screener", "2 is coming over the screens and X2 has gone under, into the lane.",
      best("Stay connected to 4", "4 is covered", "X2 is already in the lane ahead of the cutter. There is nothing to bump, so stay with your player.", { "2": [426, 240], x2: [398, 256] }, "2"),
      miss("Bump the cutter, then recover to 4", "Two defenders in the lane", "X2 is already waiting there. The bump takes you off 4 for nothing.", { x4: [262, 322], "2": [426, 240] }, "4"),
      miss("Chase 2 and leave 4 open", "4 is the outlet", "X2 has the cutter. You left the screener alone at the elbow.", { x4: [330, 286], "2": [426, 240] }, "4")),
  ],
};

const stepOut: Possession = {
  ...base, id: "iverson-curl:step-out", coverage: "step-out", coverageName: "Step out", plain: "X5 steps out, then X2 works back to 2",
  cueActor: "x5", cue: "X5 has stepped out to stop 2. X2 is working back to 2, not taking 5.",
  frames: {
    kind: "authored", start: START,
    freeze: at({ "2": [352, 318], x2: [380, 280], x5: [326, 336] }),
    screens: [{ actor: "4", t: 0.3 }, { actor: "5", t: 0.62 }],
    via: { "2": [[250, 236], [374, 248]], x2: [[236, 226], [330, 236]] },
  },
  decisions: [
    decide("5", "Screener", "You set the screen. X5 stepped out to stop 2. What do you do?",
      best("Roll to the rim", "Roll to the rim", "You set the screen, then turn to the basket. Nobody is on you while X5 is out on 2.", { "5": [286, 376], x5: [330, 336], x2: [362, 300] }, "5"),
      miss("Hold the screen", "X5 gets back", "Standing still gives X5 time to get back to you once X2 is on 2.", { x2: [356, 306], x5: [322, 306] })),
    decide("1", "Ball handler", "X5 stepped out to stop 2 and X2 is working back. What is open?",
      best("Hit 5 rolling to the rim", "Roll to the rim", "X5 left 5 to stop the curl. 5 is open until X5 gets back.", { "5": [286, 376], x5: [330, 336], x2: [362, 300] }, "5"),
      miss("Force it to 2", "Two on the ball", "X5 is in front of 2 and X2 is arriving. That is two defenders on one player.", { x2: [364, 300], x5: [334, 330] })),
    decide("x5", "Guarding the screener", "You stepped out to stop the curl and 5 rolls behind you. What now?",
      best("Get back to 5 when X2 is on 2", "Back on 5", "The step-out is only for a moment. Once X2 has 2, your player is 5 again.", { "5": [286, 376], x5: [296, 356], x2: [354, 312] }),
      miss("Stay with 2", "5 is alone", "Two defenders are on 2 and nobody is on 5.", { "5": [286, 376], x2: [358, 306] }, "5")),
    decide("x2", "Guarding the cutter", "X5 stepped out to stop 2 for you. What is your job?",
      best("Work back to 2", "Back on 2", "X5 can only go back to 5 once you have 2 again.", { x2: [356, 310], x5: [318, 314] }),
      miss("Stop and take 5", "Nobody called a switch", "X5 is stepping out, not switching. If you stay, both of you are guessing.", { "5": [286, 376], x2: [338, 276] }, "5")),
    // Coach T, 2026-12-09: if X5 already has the curl contained, X4 stays connected to 4.
    decide("x4", "Guarding the first screener", "X5 has stepped out and has the curl contained.",
      best("Stay connected to 4", "4 is covered", "X5 already stopped the curl. Leaving 4 now only opens the elbow.", { x4: [186, 298] }),
      miss("Leave 4 to bump the cutter", "4 is open at the elbow", "Two defenders are on a cut that was already stopped, and nobody is on 4.", { x4: [262, 300] }, "4")),
  ],
};

const switchSlip: Possession = {
  ...base, id: "iverson-curl:switch-slip", coverage: "switch", coverageName: "Switch", plain: "X5 takes 2 and X2 takes 5",
  cueActor: "x2", cue: "X5 is in the passing lane to 2. X2 has 5 now, but is not between 5 and the rim yet. 5 left before setting the screen.",
  frames: {
    kind: "authored", start: START,
    freeze: at({ "2": [366, 244], x5: [318, 200], x2: [326, 270], "5": [322, 300] }),
    screens: [{ actor: "4", t: 0.35 }], // 5 slips: he never sets his screen
    via: { "2": OVER_THE_TOP, x2: [[150, 252], [240, 228]] },
  },
  decisions: [
    decide("1", "Ball handler", "X5 is in the lane to 2. X2 is not between 5 and the rim. What is open?",
      best("Hit 5 slipping to the rim", "Slip to the rim", "5 left early and X2 is still on his high side. The lane to 5 is clean right now.", { "5": [276, 388], x2: [314, 332] }, "5"),
      miss("Force the wing pass to 2", "X5 is in the lane", "X5 is standing between the ball and 2. That pass goes to a defender's hands.", { x5: [328, 204] })),
    decide("5", "Screener", "X5 jumped out to take 2 before you set your screen. What do you do?",
      best("Slip to the rim", "Slip to the rim", "Leaving before the screen is a slip. X2 is not between you and the rim yet.", { "5": [276, 388], x2: [314, 332] }, "5"),
      miss("Stop and set the screen", "X2 gets goal-side", "While you stand, X2 gets between you and the rim and the window is gone.", { x2: [318, 322] })),
    decide("x2", "Takes the screener on the switch", "X5 called the switch and took 2. What is your job?",
      best("Get between 5 and the rim", "Slip covered", "On a switch you take the screener. Getting goal-side early shuts the slip.", { x2: [306, 330], "5": [312, 322] }),
      miss("Keep chasing 2", "Nobody has 5", "Two defenders are on the cutter. 5 slips to the rim alone.", { x2: [350, 224], "5": [276, 388] }, "5")),
    decide("x5", "Takes the cutter on the switch", "You switched onto 2. Where do you play him?",
      best("Stay in the passing lane to 2", "No pass to 2", "Taking away the wing pass makes the offense find something else.", { x5: [336, 216] }),
      miss("Drop back toward 5", "2 catches alone", "You and X2 are both near 5 and 2 is open on the wing.", { x5: [322, 268], "2": [404, 238] }, "2")),
  ],
};

const switchMismatch: Possession = {
  ...base, id: "iverson-curl:switch-mismatch", coverage: "switch-mismatch", coverageName: "Switch", plain: "2 has the ball with X5 on him",
  cueActor: "x5", cue: "2 caught it clean with X5, a big, closing from above. X2 is already between 5 and the rim.",
  frames: {
    kind: "authored", start: START,
    freeze: at({ "2": [404, 238], x5: [378, 210], x2: [312, 320], "5": [326, 292] }, "2"),
    screens: [{ actor: "4", t: 0.3 }, { actor: "5", t: 0.6 }],
    via: { "2": OVER_THE_TOP, x2: [[150, 252], [250, 260]] },
  },
  decisions: [
    decide("2", "Cutter", "You caught it clean and X5 is on you. X2 is between 5 and the rim. What is your advantage?",
      best("Attack X5 downhill", "Downhill at a big", "You have room and a bigger, slower defender. Go before help is set.", { "2": [346, 348], x5: [368, 318] }),
      miss("Throw it inside to 5", "X2 is in front of 5", "X2 already has goal-side position. That window is closed in this picture.", { x2: [318, 310] })),
    decide("x5", "Takes the cutter on the switch", "You switched onto 2 and he has the ball with room. How do you guard him?",
      best("Stay in front and keep him out of the lane", "Contained", "You are giving up speed. Stay between him and the rim and make him shoot over you.", { x5: [386, 276], "2": [404, 262] }),
      miss("Reach for the ball", "2 is past you", "A reach takes you off balance against a quicker player.", { "2": [346, 348], x5: [392, 250] })),
  ],
};

const TOP_LOCK = { coverage: "top-lock", coverageName: "Top-lock", plain: "Deny the cut" };
const topLock: Possession = {
  ...base, ...TOP_LOCK, id: "iverson-curl:top-lock",
  cueActor: "x2", cue: "X2 is above 2's route, between 2 and the ball. The space behind X2 is open.",
  frames: { kind: "authored", start: START, freeze: at({ "2": [84, 262], x2: [112, 240] }) },
  decisions: [
    decide("2", "Cutter", "X2 is sitting on your route over the top. Where do you go?",
      best("Backcut behind X2", "Backcut", "He took away the high route. The open space is behind him, toward the rim.", { "2": [190, 366], x2: [140, 300] }),
      miss("Run the high route anyway", "X2 owns that route", "Running into the denial delays the catch and leaves the open lane unused.", { "2": [150, 240], x2: [164, 224] })),
    decide("x2", "Guarding the cutter", "You are top-locking 2 and he backcuts. What now?",
      best("Turn and chase him to the rim", "Chasing the backcut", "A top-lock gives up the backcut. You have to run with it and trust your help.", { "2": [190, 366], x2: [170, 334] }),
      miss("Stay high", "2 is behind you", "Your player is cutting to the rim and you are still guarding a route he left.", { "2": [190, 366] })),
    // Coach T, 2026-12-09: with 2 denied, 4 can go to the slot and screen for the ball handler, or
    // flash and hit the backdoor cutter.
    decide("4", "First screener", "X2 is denying 2, so your screen is dead. What can you do?",
      best("Step up to the slot and screen for 1", "Ball screen for 1", "With 2 denied, a screen on the ball gives 1 a new way to attack.", { "4": [206, 158], x4: [204, 196] }),
      best("Flash to the ball, then hit 2 on the backcut", "Flash and backdoor", "1 hits you at the top with X2 still high. 2 clears X2 on the backcut and you hit him at the rim.", { "4": [212, 206], x4: [196, 236], "2": [232, 400], x2: [150, 318] }, ["4", "2"], { "2": [[112, 312]] }),
      miss("Hold the screen and wait for 2", "Nobody can use it", "X2 is standing between 2 and your screen. Waiting there helps nobody.", { "2": [150, 240], x2: [164, 224] })),
    // One big initiates and the other spaces (Coach T, 2026-12-09). Here 4 goes to the ball.
    decide("5", "Second screener", "2 is denied and 4 is going to the ball.",
      best("Hold the opposite elbow", "Backdoor lane stays clear", "X5 is attached to you and the lane behind X2 is clear. Holding the elbow keeps it that way while 4 makes the play.", { "4": [212, 206], x4: [196, 236], "2": [232, 400], x2: [150, 318] }, ["4", "2"], { "2": [[112, 312]] }),
      miss("Go to the ball too", "Two bigs at the ball", "Now X4 and X5 are both at the top and nobody has room to work.", { "4": [212, 206], x4: [196, 236], "5": [290, 204], x5: [284, 234] })),
  ],
};
const BACKCUT = { "2": [190, 364] as Point, x2: [140, 300] as Point };
const topLockHome: Possession = {
  ...base, ...TOP_LOCK, id: "iverson-curl:top-lock-x3-home", coverage: "top-lock-x3-home",
  cueActor: "x3", cue: "2 is behind X2 on the backcut. X3 is in help, off the corner, but has not stepped into the lane.",
  frames: { kind: "authored", start: START, freeze: at(BACKCUT), via: { "2": [[110, 310]] } },
  decisions: [
    decide("1", "Ball handler", "2 backcut behind X2 and X3 has stayed home. What is open?",
      best("Hit 2 on the backcut", "Backcut to the rim", "X3 tells you what is open. He stayed with 3, so the lane is clear for the cutter.", { "2": [232, 402] }, "2"),
      miss("Hold the ball", "X2 recovers", "The lane was clear for a moment. Holding it lets X2 catch up.", { "2": [232, 402], x2: [214, 384] })),
    decide("x3", "Low helper", "2 backcuts behind X2 and you are the low help. What do you do?",
      {
        ...best("Step in to tag 2, then recover to 3", "Tag, then recover", "Hold the tag while X2 gets back to the cutter. Once X2 is there, recover to 3 in the corner.", { x3: [447, 402], "2": [232, 402], x2: [249, 408] }),
        beats: [
          { at: 0.39, move: { x3: [271, 380], "2": [208, 390], x2: [179, 357] } },
          { at: 0.64, move: { x3: [271, 380], "2": [232, 402], x2: [249, 408] } },
        ],
      },
      miss("Hug the corner", "Nobody is at the rim", "X2 is behind the play and you are the only help. Staying on 3 gives up the layup.", { x3: [464, 412], "2": [232, 402] }, "2")),
    decide("3", "Corner spacer", "2 backcuts and X3 is still with you. What do you do?",
      best("Hold the corner", "The lane stays clear", "X3 has to stay with you out there. That is what keeps the rim open for 2.", { "2": [232, 402] }, "2"),
      miss("Drift into the lane", "You brought the help", "You walked X3 to the rim. Now he is in the way of the backcut.", { "3": [372, 408], x3: [322, 398], "2": [232, 402] })),
  ],
};
const topLockTag: Possession = {
  ...base, ...TOP_LOCK, id: "iverson-curl:top-lock-x3-tags", coverage: "top-lock-x3-tags",
  cueActor: "x3", cue: "X3 has left 3 and stepped into the lane to tag the cutter. 3 is alone in the corner.",
  frames: { kind: "authored", start: START, freeze: at({ ...BACKCUT, x3: [298, 392] }), via: { "2": [[110, 310]] } },
  decisions: [
    decide("1", "Ball handler", "2 backcut behind X2 and X3 stepped in to tag him. What is open?",
      best("Pass to 3 lifting out of the corner", "3 is open on the lift", "X3 tells you what is open. He left 3 to tag the cutter, and 3 lifts to make the pass easy.", { "3": [446, 300], x3: [392, 372] }, "3"),
      best("Swing it away and keep the ball moving", "Ball keeps moving", "With the cutter tagged, moving the ball makes the defense recover again.", { "4": [150, 232], x4: [172, 262] }, "4"),
      miss("Force it to 2 at the rim", "X3 is there", "The help is already in the lane. That pass goes into two defenders.", { x3: [262, 398], "2": [232, 402] })),
    // Coach T, 2026-12-09: 3 lifts when X3 tags.
    decide("3", "Corner spacer", "X3 left you to tag the cutter. What do you do?",
      best("Lift up the sideline into the passer's window", "Open on the lift", "Lifting puts you where 1 can see you and gives X3 a longer run back.", { "3": [446, 300], x3: [392, 372] }, "3"),
      miss("Stay in the corner", "X3 gets back", "The corner is the longest pass on the floor and the shortest recovery for X3.", { x3: [440, 404] }),
      miss("Cut to the rim", "Two cutters, one lane", "2 is already cutting there. You bring a second defender to him.", { "3": [372, 408], "2": [232, 402] })),
    // Coach T, 2026-12-09: X3 holds the tag until X2 gets back, then recovers toward 3.
    decide("x3", "Low helper", "You stepped in to tag the cutter. X2 is still behind him and 3 is alone in the corner.",
      {
        ...best("Hold the tag until X2 is back, then sprint to 3", "Rim first, then the corner", "The layup is the shot you cannot give up. When X2 arrives, your job is the corner again.", { x3: [440, 398], "2": [232, 402], x2: [249, 408] }),
        beats: [{ at: 0.5, move: { x3: [272, 396], "2": [232, 402], x2: [249, 408] } }],
      },
      miss("Leave 2 now and run back to 3", "2 is open at the rim", "X2 has not caught up. You left the cutter before anyone else had him.", { x3: [430, 396], "2": [232, 402] }, "2")),
  ],
};

// Coach T, 2026-12-09: 4 and 5 can always step up and screen, or catch and run a dribble handoff.
// Against a trailing defender, use the handoff when 2 or 3 can come out of the corner and take it
// tight. One big initiates and the other gets a spacing assignment. Here 5 initiates and 4 spaces.
const outsideHandoff = (answer: Choice, clearance?: number): Choice => ({
  ...answer, handoff: { exchange: [410, 261], clearance },
});
const handoff: Possession = {
  ...base, id: "iverson-curl:handoff-trail", coverage: "handoff-trail", coverageName: "Trail", plain: "X3 trails 3 out of the corner",
  action: "dho", actionName: "Dribble handoff",
  cueActor: "x3", cue: "5 caught it and is dribbling at 3. 3 is coming out of the corner and X3 is behind him, trailing.",
  frames: {
    kind: "authored",
    start: at({ "5": [336, 206], x5: [330, 240] }, "5"),
    freeze: at({ "5": [396, 246], x5: [372, 268], "3": [452, 350], x3: [470, 380] }, "5"),
  },
  decisions: [
    decide("5", "Initiates the handoff", "You caught it above the wing. 3 is coming out of the corner with X3 trailing him.",
      outsideHandoff(best("Dribble at 3 and hand it off", "Handoff, 3 turns the corner", "3 takes the ball off 5’s outside shoulder. X3 has to chase around the exchange.", { "5": [407, 246], "3": [319, 350], x3: [436, 298] }, "3")),
      miss("Hold the ball above the wing", "The action stalls", "X3 catches up to 3 and the advantage is gone.", { x3: [444, 338] })),
    decide("3", "Corner spacer", "5 is dribbling at you and X3 is trailing you out of the corner.",
      outsideHandoff(best("Come out of the corner and take the handoff tight", "Handoff, turn the corner", "Take it on the perimeter side and turn downhill. Keeping the exchange tight forces X3 to trail.", { "5": [407, 246], "3": [319, 350], x3: [436, 298] }, "3")),
      outsideHandoff(miss("Go wide around 5", "X3 gets through", "The space you left between you and 5 is the space X3 runs through.", { "5": [407, 246], "3": [449, 299], x3: [414, 273] }, "3"), 56),
      miss("Stay in the corner", "No handoff", "5 dribbled at you to hand it off. Standing still ends the action.", { "5": [420, 292] })),
    decide("4", "Spaces for the handoff", "5 has the ball and is running the handoff with 3.",
      outsideHandoff(best("Space to the far slot", "Lane clear, outlet open", "You take X4 out of the lane so 3 can turn downhill. You are the outlet if help comes.", { "4": [166, 184], x4: [202, 228], "5": [407, 246], x5: [400, 232], "3": [316, 356], x3: [443, 293] }, "3")),
      miss("Cut to the ball", "X4 is in the handoff", "You brought a third defender to a two player action.", { "4": [304, 250], x4: [322, 270] })),
    decide("x1", "Guarding the passer", "1 has passed to 5, who is dribbling away from you toward 3.",
      best("Jump to the ball, between 1 and the pass back", "No pass back, a step closer to help", "When your player passes, move toward the ball. You take away the pass back and you are closer to help.", { x1: [288, 184] }),
      outsideHandoff(miss("Stay tight on 1", "No help from the top", "1 does not have the ball. Standing next to him, you cannot help when 3 turns the corner.", { "5": [407, 246], "3": [319, 350], x3: [436, 298] }, "3"))),
  ],
};

// Coach T, 2026-12-09: 5 holds the opposite elbow while X5 stays attached. If X5 leaves to tag 2,
// that is a separate read: 5 moves into the open passing window.
const flashX5Tags: Possession = {
  ...base, ...TOP_LOCK, id: "iverson-curl:top-lock-x5-tags", coverage: "top-lock-x5-tags",
  cueActor: "x5", cue: "4 has it at the top. 2 is behind X2 on the backcut, and X5 has left 5 to tag him at the rim.",
  frames: { kind: "authored", start: START, freeze: at({ "4": [212, 206], x4: [196, 236], "2": [190, 364], x2: [140, 300], x5: [246, 366] }, "4"), via: { "2": [[110, 310]] } },
  decisions: [
    decide("5", "Second screener", "4 flashed and has the ball. X5 left you to tag 2 on the backcut.",
      best("Move into the open window for 4's pass", "Open in the window", "X5 left you to tag the cutter. Step to where 4 can see you and the pass is there.", { "5": [300, 300] }, "5"),
      miss("Hold the elbow", "X5 guards two", "Standing still lets X5 tag the cutter and still get back to you.", { x5: [296, 318] }),
      miss("Cut to the rim", "Into the tag", "X5 is already at the rim with 2. You ran to the one spot that is covered.", { "5": [286, 384] })),
    decide("4", "First screener", "You flashed and caught it. X5 left 5 to tag the backcut.",
      best("Hit 5 in the open window", "5 is open", "X5 tells you what is open. He left 5 to tag the cutter.", { "5": [300, 300] }, "5"),
      miss("Force it to 2 at the rim", "X5 is there", "The tag is already at the rim. That pass goes into two defenders.", { "2": [232, 400], x5: [252, 388] })),
  ],
};
// Coach T, 2026-12-09: 5 steps up and screens too, in a freeze of its own where the screen angle
// helps 1 and 4 can space. One big initiates at a time. Here it is 5.
// Both perspectives show the same sequence: 1 waits for 5 to set, then uses the screen.
const stepUpFinish = { "5": [264, 171], x5: [314, 258], "1": [342, 214], x1: [244, 175], "4": [166, 184], x4: [192, 216] } satisfies Moves;
const stepUpBeats: Choice["beats"] = [
  { at: 0.44, move: { "5": [264, 171], "1": [250, 138] }, screen: "5" },
  { at: 0.72, move: { "5": [264, 171], "1": [300, 151], x1: [240, 170] } },
];
const stepUp: Possession = {
  ...base, ...TOP_LOCK, id: "iverson-curl:top-lock-step-up", coverage: "top-lock-step-up",
  action: "ball-screen", actionName: "Step-up screen",
  cueActor: "x1", cue: "2 is denied on the left. X1 is shading 1 toward that side, so a screen on X1 opens the right side, where 5 is.",
  frames: { kind: "authored", start: START, freeze: at({ "2": [84, 262], x2: [112, 240], x1: [234, 168] }) },
  decisions: [
    decide("5", "Second screener", "2 is denied on the left and X1 is shading 1 that way. You are on the open side.",
      { ...best("Step up and screen for 1", "1 comes off to the open side", "Plant on X1's right side. Once your screen is set, 1 can use it to attack away from the denial.", stepUpFinish), beats: stepUpBeats },
      miss("Hold the elbow", "Nothing to play off", "2 is denied and nobody has made a play for 1. The possession stalls.", {}),
      miss("Cut to the rim", "No screen for 1", "X5 goes with you and 1 is still stuck at the top against the denial.", { "5": [316, 380], x5: [300, 362] })),
    decide("4", "First screener", "2 is denied and 5 is stepping up to screen for 1.",
      { ...best("Space to the far slot", "Room for the screen", "5 is the one initiating. Your spacing keeps X4 away from the screen and gives 1 a pass back.", stepUpFinish), beats: stepUpBeats },
      miss("Step up and screen too", "Two bigs at the ball", "One big initiates at a time. Two screens bring two extra defenders to the ball.", { "5": [272, 180], x5: [314, 258], "4": [222, 176], x4: [214, 210] })),
    decide("x1", "Guarding the ball", "2 is denied and 5 is stepping up to screen you on the right.",
      best("Get over the screen and stay with 1", "Still on the ball", "Going over keeps you attached to 1. He cannot stop behind the screen for a free shot.", { "5": [264, 171], x5: [314, 258], "1": [342, 214], x1: [326, 200] }),
      { ...miss("Stop on the screen", "1 turns the corner", "You ran into 5 and stopped. 1 is past you with only X5 in front of him.", stepUpFinish), beats: stepUpBeats },
      miss("Go under the screen", "1 shoots behind the screen", "Under gives 1 room at the top. He stops behind 5 and shoots.", { "5": [264, 171], "1": [296, 150], x1: [288, 208] })),
  ],
};

export const iversonCurl: Drill = {
  id: "iverson-curl",
  name: "Iverson Curl",
  possessions: [trail, under, stepOut, switchSlip, switchMismatch, topLock, topLockHome, topLockTag, flashX5Tags, stepUp, handoff].map(neutral),
};
// What each player is called in this play.
export const IVERSON_ROLES: Record<string, string> = {
  "1": "Ball handler", "2": "Cutter", "3": "Corner spacer", "4": "First screener", "5": "Second screener",
  x1: "Guarding the ball", x2: "Guarding the cutter", x3: "Low helper", x4: "Guarding the first screener", x5: "Guarding the second screener",
};
