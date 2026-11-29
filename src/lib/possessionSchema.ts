// The shape of one possession, checked with Zod.
//
// A possession is one play run against one coverage, written in real court units and in beats,
// with nothing in it about how it is drawn. The 2D court, a future 3D view and an interactive
// drill can all read the same record.
//
// Units:
// - Distance is in feet. x runs across the floor from the left sideline (0) to the right (50),
//   seen from half court looking at the basket. y is the distance out from the baseline, so the
//   rim is near y = 5 and half court is y = 47. A baseline inbounder has a small negative y.
// - Time is in beats. One step of the play is one beat. A renderer decides how long a beat lasts.
//
// Keep this file free of drawing code. Screens import the types only, so Zod is never sent to
// a phone unless a feature really needs to check a file.

import { z } from "zod";

const playerId = z.string().regex(/^x?[1-5]$/, "offense is 1 to 5, defense is x1 to x5");
const waypoint = z.object({ t: z.number().min(0), x: z.number().min(-2).max(52), y: z.number().min(-4).max(48) });

export const possessionSchema = z
  .object({
    id: z.string().min(3), // "<play id>:<read number>"
    playId: z.string().min(2),
    read: z.number().int().min(0),
    name: z.string().min(2),
    entry: z.enum(["Live ball", "BLOB", "SLOB"]),
    beats: z.number().int().min(2).max(8),
    players: z
      .array(z.object({ id: playerId, team: z.enum(["offense", "defense"]), guards: playerId.optional() }))
      .length(10),
    // where each player is at each moment they change speed or direction
    tracks: z.record(playerId, z.array(waypoint).min(2)),
    ball: z.object({
      start: playerId,
      passes: z.array(z.object({ from: playerId, to: playerId, leave: z.number().min(0), arrive: z.number().min(0) })),
    }),
    screens: z.array(z.object({ by: playerId, t: z.number().min(0) })),
    steps: z.array(z.object({ say: z.string().min(5), t0: z.number().min(0), t1: z.number().min(0) })).min(2),
    // the moment the athlete is asked "what is open?"
    decision: z.object({ freezeAt: z.number().min(0), see: z.string().min(5), open: z.string().min(5), answer: playerId }),
    shot: z.object({ by: playerId, t: z.number().min(0) }),
  })
  .strict();

export type Possession = z.infer<typeof possessionSchema>;
