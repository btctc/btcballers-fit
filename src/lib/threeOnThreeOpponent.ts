// A local, turn-based opponent. The authored read plays first, then the computer
// evaluates the court it actually produced and plays out the rest of the possession.
import { at, type Point } from "@/lib/courtMath";
import { holderAt, stageBetween, type Frame } from "@/lib/decisions";
import { actorFor, choiceStage, scenes, setupStage, type Role, type Side } from "@/lib/threeOnThree";

export const levels = ["Rookie", "Varsity", "Elite"] as const;
export type Level = (typeof levels)[number];
export type Seats = Record<Side, Role>;
type Scene = (typeof scenes)[number];
type Offense = "1" | "2" | "3";
type Defense = "x1" | "x2" | "x3";
const offense = ["1", "2", "3"] as const;
const defense = ["x1", "x2", "x3"] as const;
const rim: Point = [250, 413];
// Opponent ratings let steady good reads move a player through the current tier.
// Closeout range and how many outlets the computer checks control its play.
const settings = {
  Rookie: { rating: 975, closeout: 28, reads: 1 },
  Varsity: { rating: 1260, closeout: 49, reads: 2 },
  Elite: { rating: 1325, closeout: 68, reads: 3 },
} as const;

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function toward(from: Point, to: Point, limit: number): Point {
  const ratio = Math.min(1, limit / Math.max(1, distance(from, to)));
  return [from[0] + (to[0] - from[0]) * ratio, from[1] + (to[1] - from[1]) * ratio];
}

function laneWidth(from: Point, to: Point, blockers: Point[]) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = dx * dx + dy * dy;
  if (!length) return 0;
  return Math.min(...blockers.map((point) => {
    const progress = ((point[0] - from[0]) * dx + (point[1] - from[1]) * dy) / length;
    if (progress < .14 || progress > .9) return Infinity;
    return distance(point, [from[0] + dx * progress, from[1] + dy * progress]);
  }));
}

export function levelFor(rating: number): Level {
  if (rating < 1000) return "Rookie";
  if (rating < 1220) return "Varsity";
  return "Elite";
}

export const startingRating = 900;
export function nextRating(rating: number, level: Level, result: number) {
  const expected = 1 / (1 + 10 ** ((settings[level].rating - rating) / 400));
  return Math.max(100, rating + Math.round(40 * (result - expected)));
}

// Independent random values for the draw, court side and each shot keep a replay identical.
function roll(seed: number, index: number) {
  let value = (seed + Math.imul(index + 1, 0x9e3779b1)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 0x100000000;
}

// Coaching draft: the computer can trade the matchups on the same ball screen.
// The short roll is available until X1 gets goal-side. The corner pins X3.
const switchDefense = scenes.find(({ id }) => id === "pnr-switch")!;
const switchRead: Scene = {
  ...switchDefense,
  id: "pnr-cpu-switch",
  side: "offense",
  roles: ["Ball handler", "Screener", "Corner spacer"],
  reads: [
    { prompt: "X2 takes the ball and X1 is high on 2.", choices: [
      { label: "Feed 2 on the roll", result: "Roll window", why: "X2 is with you and X1 is still above the roller. Deliver it before X1 gets below 2.", won: true, move: { "2": [221, 347], x1: [226, 284] }, passTo: "2" },
      { label: "Drive straight at X2", result: "Drive cut off", why: "X2 is already square to the ball. Going through his chest spends the open passing window.", won: false, move: { "1": [318, 290], x2: [309, 325], x1: [229, 281] } },
    ] },
    { prompt: "X2 took the ball and X1 is on your high side.", choices: [
      { label: "Roll behind X1", result: "Inside leverage", why: "The guard is above you. Get down the lane and show a target before he can get inside.", won: true, move: { "2": [224, 353], x1: [231, 281] }, passTo: "2" },
      { label: "Follow the ball to the wing", result: "Spacing closes", why: "You take X1 toward the ball and let both defenders contain the same space.", won: false, move: { "2": [358, 230], x1: [337, 210], "1": [323, 257] } },
    ] },
    { prompt: "Both defenders have switched. X3 can reach the lane if you leave the corner.", choices: [
      { label: "Hold the corner for a kickout", result: "The roll stays open", why: "Your width makes X3 choose between the roll and the corner. You preserve the passing lane behind him.", won: true, move: { "3": [448, 404], "2": [217, 345], x1: [224, 275], x3: [411, 377] }, passTo: "2" },
      { label: "Cut into the roll lane", result: "One defender guards two", why: "X3 can follow you toward the roll and close the window to both players.", won: false, move: { "3": [254, 369], "2": [220, 323], x3: [263, 345], x1: [235, 293] } },
    ] },
  ],
};

export type Match = { seed: number; level: Level; seats: Seats };
export const possessionsPerMatch = 6;

export function drawScene(match: Match, turn: number, results: readonly PossessionResult[]) {
  const side = turn % 2 ? "defense" : "offense";
  const order = scenes.filter((scene) => scene.side === side)
    .sort((a, b) => roll(match.seed, scenes.indexOf(a)) - roll(match.seed, scenes.indexOf(b)));
  // Better opponents remember how you guarded earlier possessions. They may call the
  // same action again after a score. The new possession can start on the opposite side.
  const scored = results.filter((result) => result.side === "defense" && result.points > 0).at(-1);
  const repeat = side === "defense" && scored && match.level !== "Rookie"
    && results.filter((result) => result.side === "defense" && result.scene === scored.scene).length === 1
    && (match.level === "Elite" || roll(match.seed, turn + 30) < .45);
  const call = (repeat ? order.find((candidate) => candidate.id === scored.scene) : undefined) ?? order[Math.floor(turn / 2)];
  const beatCoverage = match.level === "Elite" && results.some((result) => result.side === "offense" && result.points > 0);
  const switchChance = match.level === "Elite" ? .55 : match.level === "Varsity" ? .25 : 0;
  const scene = call.id === "pnr-drop" && (beatCoverage || roll(match.seed, turn + 50) < switchChance) ? switchRead : call;
  const flipped = roll(match.seed, turn + 12) < .5;
  const ready = setupStage(scene);
  return { scene, flipped, setup: flipped ? mirror(ready) : ready, actor: actorFor(side, match.seats[side]) };
}

function mirror(stage: ReturnType<typeof stageBetween>): ReturnType<typeof stageBetween> {
  return { ...stage, actors: stage.actors.map((actor) => ({ ...actor, path: actor.path.map(([x, y, t]) => [500 - x, y, t]) })) };
}

function nearest(point: Point, frame: Frame): Defense {
  return defense.reduce((best, next) => distance(point, frame.spots[next]) < distance(point, frame.spots[best]) ? next : best);
}

function look(frame: Frame, shooter: Offense) {
  const point = frame.spots[shooter];
  const gap = distance(point, frame.spots[nearest(point, frame)]);
  const depth = distance(point, rim);
  const points = (point[1] >= 322 ? Math.abs(point[0] - rim[0]) >= 220 : depth >= 237.5) ? 2 : 1;
  const base = depth <= 70 ? .63 : depth <= 160 ? .5 : points === 2 ? .32 : .38;
  return { points, chance: Math.min(.96, Math.max(.08, base + Math.min(95, gap) / 265 - (gap < 34 ? .27 : 0))) };
}

type Opportunity = { frame: Frame; shooter: Offense; action: string; drive?: boolean };

function attack(frame: Frame, level: Level): Opportunity {
  const handler = frame.holder as Offense;
  const start = frame.spots[handler];
  const options: Opportunity[] = [{ frame, shooter: handler, action: "The ball handler takes the shot." }];
  const edge: Point = [start[0] < rim[0] ? 225 : 275, 391];
  const blockers = defense.map((actor) => frame.spots[actor]);
  if (distance(start, rim) > 64 && distance(start, rim) < 191 && laneWidth(start, edge, blockers) > 36) {
    const spot = toward(start, edge, 85);
    options.push({ frame: { ...frame, spots: { ...frame.spots, [handler]: spot } }, shooter: handler, action: "The ball handler attacks an open lane.", drive: true });
  }

  const outlets = offense.filter((actor) => actor !== handler)
    .filter((actor) => laneWidth(start, frame.spots[actor], blockers) > 23)
    .sort((a, b) => distance(start, frame.spots[a]) - distance(start, frame.spots[b]));
  for (const shooter of outlets) {
    options.push({ frame: { ...frame, holder: shooter }, shooter, action: `The ball goes to ${shooter} in the open window.` });
  }

  // Rookie sees the ball and the nearest outlet. Better opponents scan across the floor and
  // compare the available shot values before committing to a pass, drive or jumper.
  const considered = options.filter((option, i) => i === 0 || option.drive || outlets.slice(0, settings[level].reads - 1).includes(option.shooter));
  return considered.reduce((best, candidate) => {
    const a = look(candidate.frame, candidate.shooter);
    const b = look(best.frame, best.shooter);
    return a.points * a.chance > b.points * b.chance + .06 ? candidate : best;
  });
}

function contest(from: Frame, opportunity: Opportunity, level: Level): Frame {
  const { frame, shooter } = opportunity;
  const target = frame.spots[shooter];
  const defender = nearest(target, from);
  const onBall = nearest(from.spots[from.holder], from);
  const isPass = shooter !== from.holder;
  if (isPass && defender === onBall && level === "Rookie") return frame;
  const spot = from.spots[defender];
  const gap = distance(spot, target);
  // Leave room to stop the drive or contest vertically. The closer player reacts;
  // an elite helper can close farther but cannot teleport across the court.
  const recovery = Math.min(settings[level].closeout, Math.max(0, gap - 31));
  return { ...frame, spots: { ...frame.spots, [defender]: toward(spot, target, recovery) } };
}

export type PossessionResult = {
  scene: string;
  side: Side;
  choice: number;
  points: number;
  shooter: Offense;
  made: boolean;
  shotValue: number;
  chance: number;
  play: ReturnType<typeof stageBetween>;
  finish: ReturnType<typeof stageBetween>;
  action: string;
  read: Scene["reads"][number]["choices"][number];
  coverage: string;
};

export function playPossession(match: Match, turn: number, results: readonly PossessionResult[], choice: 0 | 1): PossessionResult {
  const { scene, flipped } = drawScene(match, turn, results);
  const read = scene.reads[match.seats[scene.side]].choices[choice];
  const play = choiceStage(scene, read);
  const from: Frame = {
    spots: Object.fromEntries(play.actors.map((actor) => [actor.id, at(actor.path, 1)])),
    holder: holderAt(play, 1),
  };
  // The authored pull-up is already the athlete's shot choice. It needs no second
  // play call. Other reads leave the ball live and the offense reacts to the new floor.
  const pullUp = scene.id === "pnr-drop" && match.seats.offense === 0 && read.won;
  const offenseLevel = scene.side === "defense" ? match.level : "Elite";
  const opportunity = pullUp
    ? { frame: from, shooter: from.holder as Offense, action: "You rise into the pull-up." }
    : attack(from, offenseLevel);
  const frame = scene.side === "offense" && !pullUp ? contest(from, opportunity, match.level) : opportunity.frame;
  const { chance, points } = look(frame, opportunity.shooter);
  const made = roll(match.seed, turn + 80) < chance;
  const finish = stageBetween(from, frame);
  return {
    scene: scene.id, side: scene.side, choice, points: made ? points : 0, shooter: opportunity.shooter,
    made, shotValue: points, chance, play: flipped ? mirror(play) : play, finish: flipped ? mirror(finish) : finish,
    action: opportunity.action, read, coverage: scene.coverage,
  };
}

export function scoreOf(results: readonly PossessionResult[]) {
  return results.reduce((score, result) => {
    score[result.side === "offense" ? "you" : "cpu"] += result.points;
    return score;
  }, { you: 0, cpu: 0 });
}

export function assignedActor(side: Side, role: Role) {
  return actorFor(side, role).toUpperCase();
}
