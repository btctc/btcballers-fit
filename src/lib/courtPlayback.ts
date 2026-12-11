import { at, type Stop } from "@/lib/courtMath";

const CUT_UNITS_PER_SECOND = 145; // court units are tenths of a foot

// Teaching speed, the pace the Chalkboard opens at (Coach T, 2026-12-10: the Film Room and the
// labs' decision drills run at the same pace, so a play moves the same way everywhere).
export const TEACH_MOVE_MS = 2300; // one step of a play
export const TEACH_HOLD_MS = 1500; // the Chalkboard's pause between steps, while the step is read
export const DRILL_HOLD_MS = 500; // a drill has no step text to read: a short beat between steps
const TEACH_SLOWDOWN = 2.1; // a clip with no steps of its own: game pace, slowed by the same ratio

export function movementMs(paths: readonly Stop[][], from: number, to: number): number {
  let longest = 0;
  for (const path of paths) {
    let distance = 0;
    let previous = at(path, from);
    for (let tick = 1; tick <= 12; tick++) {
      const next = at(path, from + (to - from) * tick / 12);
      distance += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
      previous = next;
    }
    longest = Math.max(longest, distance);
  }
  return Math.ceil(longest * 1000 / CUT_UNITS_PER_SECOND);
}

export function beatDurations(paths: readonly Stop[][], floors: readonly (number | undefined)[]): number[] {
  return floors.map((floor, i) => Math.max(floor ?? 450, movementMs(paths, i / floors.length, (i + 1) / floors.length)));
}

// Time within an illustrated play. A teaching hold belongs after the beat and
// never pushes the release, catch, or coverage cue to a different floor position.
export function courtClock(moves: readonly number[], hold = 0) {
  let time = 0;
  const starts = moves.map((move) => {
    const start = time;
    time += move + hold;
    return start;
  });
  const end = (step: number) => starts[step] + moves[step];
  return {
    starts,
    end,
    total: end(moves.length - 1),
    locate(ms: number) {
      const next = starts.findIndex((start) => start > ms);
      const step = next < 0 ? moves.length - 1 : Math.max(0, next - 1);
      return { step, progress: Math.max(0, Math.min(1, (ms - starts[step]) / moves[step])) };
    },
  };
}

// The drill may play only setup or consequence. Slice the clock at the exact
// freeze so the same full play has the same pace on either side of the question.
export function courtClip(paths: readonly Stop[][], beats: readonly number[] | undefined, from: number, to: number, pace: "game" | "teach" = "game") {
  const teach = pace === "teach";
  const moves = teach
    ? (beats ? beats.map(() => TEACH_MOVE_MS) : [Math.max(1800, Math.ceil(movementMs(paths, 0, 1) * TEACH_SLOWDOWN))])
    : (beats ?? [Math.max(850, movementMs(paths, 0, 1))]);
  const clock = courtClock(moves, teach ? DRILL_HOLD_MS : 0);
  const timeAt = (t: number) => {
    const beat = Math.min(moves.length - 1, Math.floor(t * moves.length));
    return clock.starts[beat] + (t * moves.length - beat) * moves[beat];
  };
  const start = timeAt(from);
  // A clip that ends on a step line stops when that step's movement does, not after the pause.
  const last = Math.max(0, Math.ceil(to * moves.length - 1e-9) - 1);
  const stop = to * moves.length - last >= 1 - 1e-9 ? clock.end(last) : timeAt(to);
  return {
    duration: Math.max(0, stop - start),
    position(elapsed: number): number {
      const { step, progress } = clock.locate(start + elapsed);
      return Math.min(to, (step + progress) / moves.length);
    },
  };
}
