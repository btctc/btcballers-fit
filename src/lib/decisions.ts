// One decision model for 5 on 5 plays, coverage reads and 3 on 3 practice.
//
// A possession is one look at one coverage: the action runs, the court freezes on something the
// athlete can see, and each player who has a read at that moment gets a decision. A decision is
// named by four things that never change: the play, the action, the coverage and the player.
//
// A player keeps the same id from the first frame to the last. A switch changes who a defender
// is guarding, never which circle on the court he is. What he is called ("2's defender", "takes
// the cutter on the switch") comes from his assignment in that possession, not from his number.
//
// Nothing here draws, keeps time or saves. A possession is turned into the same court timeline
// (StagePlay) every screen already uses, and the score lives in the session that is playing.
import { filmPlayHref } from "@/lib/appRoutes";
import type { StagePlay } from "@/components/CourtStage";
import { at, handoffRoute, HANDOFF_FLIGHT, HANDOFF_RELEASE, type Point, type Stop } from "@/lib/courtMath";

export type ActorId = string; // "1".."5" on offense, "x1".."x5" on defense
export type Side = "offense" | "defense";
export const sideOf = (actor: ActorId): Side => (actor.startsWith("x") ? "defense" : "offense");

export type Frame = { spots: Record<ActorId, Point>; holder: ActorId };
export type Moves = Partial<Record<ActorId, Point>>;
// Ordered beats let one player hold or set a screen before another reacts.
export type MotionBeat = { at: number; move?: Moves; screen?: ActorId };
// The same three statuses the plays use. Nothing is ever marked as approved by Coach T here.
// Coach T, 2026-12-10: nothing is marked as waiting for coach review. A read he has looked at is
// "In play". He changes a read later if he does not like it after playing.
export type Review = "Draft" | "Source-supported" | "In play";

export type Choice = {
  id: string;
  label: string;
  result: string; // what happened, in a few words
  why: string; // the coaching reason, shown for a right and a wrong read alike
  best: boolean; // more than one choice may be best
  // What the court shows after the choice. Authored frames: where players go and who gets the
  // ball. A choice with neither has no authored consequence, and the screen says so by not
  // inventing one.
  move?: Moves;
  passTo?: ActorId;
  // This branch ends in a made basket, and this player shoots it. Left out when the branch ends
  // in a screen, a spacing move, or a pass that leaves the possession live. See src/lib/baskets.ts.
  shot?: ActorId;
  // The rest of a play's own timeline, when the choice is what the play really does next.
  rest?: Timeline;
  // A close exchange to the perimeter shoulder, before the receiver turns downhill.
  handoff?: { exchange: Point; clearance?: number };
  // More than one pass, in order: who catches it first, then next (1 to 4 to 2 is ["4", "2"]).
  passes?: readonly ActorId[];
  // Points a player runs through on the way, so a cut can clear a defender before the pass.
  via?: Partial<Record<ActorId, readonly Point[]>>;
  beats?: readonly MotionBeat[];
};
export type Decision = {
  actor: ActorId;
  role: string; // this player's assignment in this possession
  prompt: string; // neutral: it never names the coverage or says what the defender is doing
  situation?: string; // what the athlete is looking at, for the coach's review sheet
  choices: readonly Choice[];
};
// A stretch of a court timeline: paint `stage` from `from` to `to` (0 to 1).
export type Timeline = { stage: StagePlay; from: number; to: number };

export type Possession = {
  id: string;
  play: string; // play id, or the practice game's id
  playName: string;
  action: string; // concept id of the action being read
  actionName: string;
  coverage: string; // coverage id
  coverageName: string;
  plain?: string; // the same coverage in plain words, when the term needs it
  mode?: "guided"; // the written coverage is shown up front and the read stays out of the score
  cueActor?: ActorId; // the player whose position is the cue, when there is a visible cue
  cue: string; // what to look at, shown only when the athlete asks for the hint
  decisions: readonly Decision[];
  review: Review;
  // where the frames come from: authored here, or an existing play's own timeline
  frames:
    // `setup` plays a play's own timeline into the freeze, in place of straight lines. `inbounder`
    // keeps the space beyond the baseline on the court.
    | { kind: "authored"; start: Frame; freeze: Frame; screens?: readonly { actor: ActorId; t: number }[]; via?: Partial<Record<ActorId, readonly Point[]>>; setup?: Timeline; inbounder?: ActorId }
    | { kind: "timeline"; stage: StagePlay; freezeAt: number; consequence: (choice: Choice) => StagePlay | null };
};

export const decisionKey = (p: Pick<Possession, "play" | "action" | "coverage">, actor: ActorId) => `${p.play}/${p.action}/${p.coverage}/${actor}`;
export const decisionFor = (p: Possession, actor: ActorId): Decision | undefined => p.decisions.find((d) => d.actor === actor);
export const bestOf = (d: Decision): Choice[] => d.choices.filter((c) => c.best);

export const frameAfter = (from: Frame, move: Moves = {}, passTo?: ActorId): Frame => ({ spots: { ...from.spots, ...(move as Record<ActorId, Point>) }, holder: passTo ?? from.holder });

const order = (a: ActorId, b: ActorId) => (sideOf(a) === sideOf(b) ? a.localeCompare(b) : sideOf(a) === "offense" ? -1 : 1);
// The court timeline from one frame to the next. Every player is in both frames, under the same id.
// Release time for each pass. The court renderer animates the ball flight after each release.
export const passTimes = (n: number): number[] => (n <= 1 ? [0.57] : Array.from({ length: n }, (_, k) => (k + 1) / (n + 1) + 0.04));
export function stageBetween(from: Frame, to: Frame, screens?: readonly { actor: ActorId; t: number }[], via: Partial<Record<ActorId, readonly Point[]>> = {}, passes?: readonly ActorId[]): StagePlay {
  const order2 = passes?.length ? passes : from.holder === to.holder ? [] : [to.holder];
  const times = passTimes(order2.length);
  const holders = [from.holder, ...order2];
  const ids = Object.keys(from.spots).sort(order);
  return {
    actors: ids.map((id) => {
      const mid = via[id] ?? [];
      return {
        id,
        team: sideOf(id),
        path: [[...from.spots[id], 0], ...mid.map((p, i) => [...p, (i + 1) / (mid.length + 1)] as [number, number, number]), [...to.spots[id], 1]],
      };
    }),
    ball: holders.map((actor, k) => ({ actor, until: k < order2.length ? times[k] : 1 })),
    ...(screens?.length ? { screens: screens.map((s) => ({ ...s })) } : {}),
  };
}

// The action up to the freeze.
export function setupTimeline(p: Possession): Timeline {
  if (p.frames.kind === "timeline") return { stage: p.frames.stage, from: 0, to: p.frames.freezeAt };
  if (p.frames.setup) return p.frames.setup;
  const stage = stageBetween(p.frames.start, p.frames.freeze, p.frames.screens, p.frames.via);
  if (p.frames.inbounder) stage.inbounder = p.frames.inbounder;
  return { stage, from: 0, to: 1 };
}
// What the choice leads to, starting from the exact frame the court froze on. null when no
// consequence has been authored for that choice.
export function consequenceTimeline(p: Pick<Possession, "frames">, choice: Choice): Timeline | null {
  if (p.frames.kind === "timeline") {
    const stage = p.frames.consequence(choice);
    return stage ? { stage, from: p.frames.freezeAt, to: 1 } : null;
  }
  if (choice.rest) return choice.rest;
  const last = choice.passes?.[choice.passes.length - 1] ?? choice.passTo;
  if (!choice.move && !last && !choice.beats?.length) return null;
  const stage = stageBetween(p.frames.freeze, frameAfter(p.frames.freeze, choice.move, last), undefined, choice.via, choice.passes);
  if (p.frames.inbounder) stage.inbounder = p.frames.inbounder;
  if (choice.beats?.length) {
    for (const actor of stage.actors) {
      const stops = choice.beats.flatMap(({ at: time, move }): Stop[] => {
        const spot = move?.[actor.id];
        return spot ? [[...spot, time]] : [];
      });
      if (stops.length) actor.path = [actor.path[0], ...stops, actor.path[actor.path.length - 1]];
    }
    const screens = choice.beats.flatMap(({ at: t, screen }) => screen ? [{ actor: screen, t }] : []);
    if (screens.length) stage.screens = screens;
  }
  const holder = p.frames.freeze.holder;
  if (choice.handoff && last && last !== holder) {
    const giver = stage.actors.find((actor) => actor.id === holder)!;
    const receiver = stage.actors.find((actor) => actor.id === last)!;
    const { exchange, clearance } = choice.handoff;
    const [startX, startY] = receiver.path[0];
    const [finishX, finishY] = receiver.path[receiver.path.length - 1];
    const route = handoffRoute(exchange, [startX, startY], [finishX, finishY], clearance);
    const landing = route[route.length - 1];
    giver.path = [giver.path[0], [...exchange, 0.48], [...exchange, 0.66], giver.path[giver.path.length - 1]];
    receiver.path = [receiver.path[0], ...route, [landing[0], landing[1], 1]];
    stage.ball[0].until = HANDOFF_RELEASE;
    stage.ball[1].flight = HANDOFF_FLIGHT;
  }
  return { stage, from: 0, to: 1 };
}
// The cue uses the same interpolation as the player marker on the court.
export function freezeSpot(p: Possession, actor: ActorId): Point | null {
  if (p.frames.kind === "authored") return p.frames.freeze.spots[actor] ?? null;
  return spotAt(p.frames.stage, actor, p.frames.freezeAt);
}

// A set of possessions that are practised together: one play, or one practice game.
export type Drill = { id: string; name: string; possessions: readonly Possession[]; sides?: boolean };
export type Assignment = { actor: ActorId; side: Side; role: string; count: number };
// Every player with at least one authored decision, offense first. The role shown is the one
// from the first possession that player decides in.
export function assignmentsOf(drill: Drill): Assignment[] {
  const out = new Map<ActorId, Assignment>();
  for (const p of drill.possessions)
    for (const d of p.decisions) {
      const had = out.get(d.actor);
      if (had) had.count += 1;
      else out.set(d.actor, { actor: d.actor, side: sideOf(d.actor), role: d.role, count: 1 });
    }
  return [...out.values()].sort((a, b) => order(a.actor, b.actor));
}
export const possessionsFor = (drill: Drill, actor: ActorId): Possession[] => drill.possessions.filter((p) => decisionFor(p, actor));

// ---- a practice session: the score is here and nowhere else ----
//
// ready    pick an assignment
// setup    the action runs
// read     the court is frozen and a choice is offered
// outcome  the consequence runs
// review   the reason is on screen; replay or go on
// summary  the session's recap
// A pick is scored once. Replaying a consequence never adds a pick.
// A drill that switches sides (the 3v3 Lab) is played from two seats: one player on offense and
// one on defense. Every other drill is played as one player, `actor`.
export type Session = { phase: "ready" | "setup" | "read" | "outcome" | "review" | "summary"; actor: ActorId | null; seats?: Record<Side, ActorId>; turn: number; picks: number[]; replay: number; round?: number };
// Coach T, 2026-12-10: every player gets the same number of reads, offense and defense. A round is
// three. A player with more than three authored reads gets the next ones on "Play again".
export const READS_PER_ROUND = 3;
export function roundOf<T>(all: readonly T[], round = 0): T[] {
  if (all.length <= READS_PER_ROUND) return [...all];
  const start = (round * READS_PER_ROUND) % all.length;
  return Array.from({ length: READS_PER_ROUND }, (_, i) => all[(start + i) % all.length]);
}
export const firstSession: Session = { phase: "ready", actor: null, turn: 0, picks: [], replay: 0 };
export type SessionEvent =
  | { type: "assign"; actor: ActorId }
  | { type: "start" | "next" | "replay" | "restart" }
  | { type: "settle"; phase: "setup" | "outcome"; turn: number; replay: number }
  | { type: "pick"; choice: number; turn: number };

export function sessionFor(drill: Drill): Session {
  const all = assignmentsOf(drill);
  if (!drill.sides) return all.length === 1 ? { ...firstSession, actor: all[0].actor } : firstSession;
  return { ...firstSession, seats: { offense: all.find((a) => a.side === "offense")!.actor, defense: all.find((a) => a.side === "defense")!.actor } };
}
// The reads this session runs through, in order, and who the athlete is in each one.
export type Turn = { possession: Possession; actor: ActorId };
export function turnsOf(drill: Drill, s: Session): Turn[] {
  if (drill.sides) {
    const seats = s.seats;
    if (!seats) return [];
    return drill.possessions.flatMap((p) => {
      const actor = seats[sideOf(p.decisions[0].actor)];
      return decisionFor(p, actor) ? [{ possession: p, actor }] : [];
    });
  }
  return s.actor ? roundOf(possessionsFor(drill, s.actor), s.round).map((possession) => ({ possession, actor: s.actor! })) : [];
}

export function playSession(drill: Drill, s: Session, e: SessionEvent): Session {
  const queue = turnsOf(drill, s);
  switch (e.type) {
    case "assign":
      if (s.phase !== "ready" || !possessionsFor(drill, e.actor).length) return s;
      return drill.sides ? { ...s, seats: { ...sessionFor(drill).seats!, ...s.seats, [sideOf(e.actor)]: e.actor } } : { ...s, actor: e.actor };
    case "start":
      return s.phase === "ready" && queue.length ? { ...s, phase: "setup" } : s;
    case "settle":
      if (s.phase !== e.phase || s.turn !== e.turn || s.replay !== e.replay) return s;
      return { ...s, phase: e.phase === "setup" ? "read" : "review" };
    case "pick": {
      if (s.phase !== "read" || s.turn !== e.turn || s.picks.length !== s.turn) return s;
      const d = decisionFor(queue[s.turn].possession, queue[s.turn].actor);
      return d && d.choices[e.choice] ? { ...s, phase: "outcome", picks: [...s.picks, e.choice] } : s;
    }
    case "replay":
      return s.phase === "review" ? { ...s, phase: "outcome", replay: s.replay + 1 } : s;
    case "next":
      if (s.phase !== "review") return s;
      return s.turn + 1 >= queue.length ? { ...s, phase: "summary" } : { ...s, phase: "setup", turn: s.turn + 1, replay: 0 };
    case "restart":
      // the next round: the same three again, or the next three when this player has more
      return s.phase === "summary" ? { ...firstSession, actor: s.actor, ...(s.seats ? { seats: s.seats } : { round: (s.round ?? 0) + 1 }) } : s;
  }
}
export function pickedChoice(drill: Drill, s: Session, turn: number): Choice | undefined {
  const at = turnsOf(drill, s)[turn];
  if (!at || s.picks[turn] === undefined) return undefined;
  return decisionFor(at.possession, at.actor)?.choices[s.picks[turn]];
}
export function sessionScore(drill: Drill, s: Session): { wins: number; attempts: number } {
  const queue = turnsOf(drill, s);
  let wins = 0;
  let attempts = 0;
  for (const [turn, pick] of s.picks.entries()) {
    const item = queue[turn];
    if (!item || item.possession.mode === "guided") continue;
    const choice = decisionFor(item.possession, item.actor)?.choices[pick];
    if (!choice) continue;
    attempts += 1;
    if (choice.best) wins += 1;
  }
  return { wins, attempts };
}
export const readsWon = (drill: Drill, s: Session): number => sessionScore(drill, s).wins;

// Who has the ball at a moment of a timeline.
export const holderAt = (stage: StagePlay, t: number): ActorId => (stage.ball.find((b) => b.until > t + 1e-6) ?? stage.ball[stage.ball.length - 1]).actor;
// Where a player is at a moment of a timeline.
export function spotAt(stage: StagePlay, actor: ActorId, t: number): [number, number] | null {
  const path = stage.actors.find((a) => a.id === actor)?.path;
  return path?.length ? at(path, t) : null;
}

// Where a play's drill lives. The Lab, the Chalkboard and Study hall all link here.
export const drillHref = (playId: string) => playId === "iverson-curl" ? filmPlayHref(playId) : `/lab/drill/${playId}`;
