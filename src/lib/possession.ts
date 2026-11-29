// Builds possessions from the 5 on 5 plays and answers "where is everyone at this moment?".
// See possessionSchema.ts for what a possession is and the units it uses.
//
// Today a possession is worked out from the same play data the 2D court uses, so the two can
// never disagree. Later, plays can be written as possessions directly.

import { at, type Stop } from "@/lib/courtMath";
import { plays, shotFor, stepsFor, toStage, type Play } from "@/lib/plays";
import type { Possession } from "@/lib/possessionSchema";

export type { Possession };

// The 2D court is drawn at 10 units per foot with the baseline at y = 462.
const UNITS_PER_FOOT = 10;
const BASELINE_Y = 462;
export const COURT = { width: 50, halfCourt: 47, rim: { x: 25, y: 4.9 } } as const;

const round = (n: number) => Math.round(n * 1000) / 1000;
export const toFeet = (x: number, y: number) => ({ x: round(x / UNITS_PER_FOOT), y: round((BASELINE_Y - y) / UNITS_PER_FOOT) });

export function toPossession(play: Play, read = 0): Possession {
  if (!play.reads) throw new Error(`${play.id} has no defense yet, so it cannot be a possession`);
  const steps = stepsFor(play, read);
  const stage = toStage(play, read);
  const beats = steps.length;
  const option = play.reads.options[read];

  const tracks: Possession["tracks"] = {};
  for (const a of stage.actors) tracks[a.id] = a.path.map(([x, y, t]) => ({ t: round(t * beats), ...toFeet(x, y) }));

  const passTime = (stage.pass ?? 0) * beats;
  const passes = stage.ball.slice(0, -1).map((b, i) => ({
    from: b.actor,
    to: stage.ball[i + 1].actor,
    leave: round(b.until * beats),
    arrive: round(b.until * beats + passTime),
  }));
  const shooter = shotFor(play, read);

  return {
    id: `${play.id}:${read}`,
    playId: play.id,
    read,
    name: play.name,
    entry: play.entry,
    beats,
    players: stage.actors.map((a) => (a.team === "defense" ? { id: a.id, team: a.team, guards: a.id.slice(1) } : { id: a.id, team: a.team })),
    tracks,
    ball: { start: play.ball, passes },
    screens: (stage.screens ?? []).map((s) => ({ by: s.actor, t: round(s.t * beats) })),
    steps: steps.map((s, k) => ({ say: s.say, t0: k, t1: k + 1 })),
    decision: { freezeAt: Math.min(beats, play.reads.from + 1), see: option.see, open: option.open, answer: shooter },
    shot: { by: shooter, t: beats },
  };
}

// Every play against every coverage it has.
export const allPossessions = (): Possession[] =>
  plays.flatMap((p) => (p.reads ? p.reads.options.map((_, read) => toPossession(p, read)) : []));

// Where a player is at a beat, in feet. Uses the same smooth motion as the 2D court.
export function positionAt(p: Possession, id: string, beat: number): { x: number; y: number } {
  const [x, y] = at(p.tracks[id].map((w): Stop => [w.x, w.y, w.t]), beat);
  return { x, y };
}

// Who has the ball at a beat, or the pass in flight.
export function ballAt(p: Possession, beat: number): { holder: string | null; x: number; y: number } {
  let holder = p.ball.start;
  for (const pass of p.ball.passes) {
    if (beat < pass.leave) break;
    if (beat < pass.arrive) {
      const u = (beat - pass.leave) / (pass.arrive - pass.leave || 1);
      const a = positionAt(p, pass.from, beat);
      const b = positionAt(p, pass.to, beat);
      return { holder: null, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
    }
    holder = pass.to;
  }
  return { holder, ...positionAt(p, holder, beat) };
}
