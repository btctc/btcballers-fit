import type { Choice } from "@/lib/threeOnThree";

type DefenseRead = {
  prompt: string;
  labels?: readonly [string, string];
  extra: Choice;
};

const wrong = (label: string, result: string, why: string, move: Choice["move"], passTo?: Choice["passTo"]): Choice =>
  ({ label, result, why, move, passTo, won: false });

// The third option is a different defensive mistake with its own movement.
// The two original reads still supply the good option and the other mistake.
export const defenseReads: Record<string, readonly [DefenseRead, DefenseRead, DefenseRead]> = {
  "pnr-switch": [
    {
      prompt: "After the switch, who do you guard?",
      labels: ["Get between 2 and the rim", "Keep chasing the ball"],
      extra: wrong("Stay above the roller", "2 seals you", "X2 already took the ball. When you stay high, 2 can catch with you behind him.", { x1: [228, 248], "2": [224, 383] }, "2"),
    },
    {
      prompt: "You switched onto the ball. Now what?",
      labels: ["Drop back to the roller", "Stay square, keep 1 outside"],
      extra: wrong("Reach for the steal", "1 turns the corner", "You gave up the lane when you reached. Keep your chest between the ball and the basket.", { x2: [332, 256], "1": [300, 368], x1: [231, 299] }),
    },
    {
      prompt: "The switch is covered. What’s your job?",
      labels: ["See the ball and stay with 3", "Help in the paint early"],
      extra: wrong("Turn your back to the ball", "3 cuts behind you", "See both the ball and your player. Turning away makes it easy to miss the cut.", { x3: [415, 357], "3": [325, 413] }, "3"),
    },
  ],
  "dho-under": [
    {
      prompt: "You went under. How do you contest?",
      labels: ["Close to the catch, hands up", "Stay low in the paint"],
      extra: wrong("Fly past the shooter", "1 drives past you", "You had time to close under control. Jumping past 1 gives up the drive.", { x1: [384, 170], "1": [376, 301] }, "1"),
    },
    {
      prompt: "X1 went under. Who has the giver?",
      labels: ["Jump out at the receiver", "Show, then get back to 2"],
      extra: wrong("Drop to the rim early", "Open pull-up", "Help X1 at the exchange, then return to 2. Dropping early leaves 1 room to shoot off the catch.", { x2: [263, 341], x1: [356, 265], "1": [368, 182] }, "1"),
    },
    {
      prompt: "The handoff is covered. What’s your job?",
      labels: ["Chase the ball across court", "Stay between 3 and the rim"],
      extra: wrong("Face the ball and lose 3", "3 cuts behind you", "Keep the ball and 3 in sight. When you lock onto the handoff, 1 can take it and find 3 cutting behind you.", { x3: [141, 333], "3": [246, 389], "1": [381, 252], x1: [386, 239], "2": [286, 227], x2: [329, 239] }, "1"),
    },
  ],
  "wing-pindown": [
    {
      prompt: "You’re behind the cutter. What now?",
      extra: wrong("Fly past the cutter", "The curl opens", "Stay close without flying by. The cutter can turn into the lane when you run past him.", { x1: [98, 249], "1": [155, 343] }, "1"),
    },
    {
      prompt: "You guard the passer. What’s your job?",
      extra: wrong("Run across to the cutter", "The ball gets downhill", "X1 has the cutter. Leaving the ball gives 2 a straight line to the lane.", { x2: [260, 236], "2": [345, 356] }),
    },
    {
      prompt: "X1 is trailing. How do you help?",
      extra: wrong("Stay back under the rim", "1 curls into space", "A short step into the curl buys X1 time. Staying deep lets the cutter catch with room.", { x3: [224, 408], "1": [155, 332] }, "1"),
    },
  ],
  "give-go-help": [
    {
      prompt: "The cutter got ahead. Where do you go?",
      labels: ["Reach from behind", "Sprint to the inside shoulder"],
      extra: wrong("Stop and point at the cutter", "Nobody recovers", "Call for help and keep running. Stopping leaves the cutter free at the rim.", { x1: [285, 216], "1": [252, 391] }, "1"),
    },
    {
      prompt: "You guard the passer. What can you do?",
      labels: ["Pressure the pass, stay square", "Turn away to watch the cutter"],
      extra: wrong("Lunge for an interception", "2 gets downhill", "An active hand can close the pass. Lunging across the lane leaves the ball handler free to drive.", { x2: [309, 270], "2": [375, 363] }),
    },
    {
      prompt: "The cutter is open at the rim. What’s your job?",
      labels: ["Tag the cutter, then recover", "Stay glued to the corner"],
      extra: wrong("Run out to the ball", "The rim is open", "X2 already guards the ball. Give X1 time to recover by helping on the cutter at the rim.", { x3: [337, 281], "1": [250, 392] }, "1"),
    },
  ],
};
