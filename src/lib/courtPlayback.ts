import { at, type Stop } from "@/lib/courtMath";

const CUT_UNITS_PER_SECOND = 145; // court units are tenths of a foot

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
export function courtClip(paths: readonly Stop[][], beats: readonly number[] | undefined, from: number, to: number) {
  const moves = beats ?? [Math.max(850, movementMs(paths, 0, 1))];
  const clock = courtClock(moves);
  const timeAt = (t: number) => {
    const beat = Math.min(moves.length - 1, Math.floor(t * moves.length));
    return clock.starts[beat] + (t * moves.length - beat) * moves[beat];
  };
  const start = timeAt(from);
  return {
    duration: Math.max(0, timeAt(to) - start),
    position(elapsed: number): number {
      const { step, progress } = clock.locate(start + elapsed);
      return Math.min(to, (step + progress) / moves.length);
    },
  };
}
