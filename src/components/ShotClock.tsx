"use client";

import { useEffect, useState, type RefObject } from "react";
import { stamp } from "@/lib/training";

// The shot clock every game shows, in the same place: the right side of the game bar.
//
// One source of time (Codex review, 2026-11-30): `from` is the very moment the game started its
// own deadline, so the number on screen and the moment time runs out are worked out from the
// same start. The clock only shows the time. The game decides when time is up.
export const secondsLeft = (seconds: number, startedAt: number, now: number): number => Math.max(0, Math.min(seconds, seconds - Math.floor((now - startedAt) / 1000)));

// The clock is taller than the words beside it. The negative margin lets it reach into the bar's
// own padding, so the bar is the same height with the clock and without it and nothing under the
// bar moves when the clock comes on.
export default function ShotClock({ seconds, from }: { seconds: number; from: RefObject<number> }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const mounted = stamp();
    const tick = () => setLeft(secondsLeft(seconds, from.current || mounted, stamp()));
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [seconds, from]);
  return (
    <span role="timer" aria-label={`${left} seconds on the shot clock`} className={`mono -my-2 border px-2 py-0.5 text-lg font-semibold tabular-nums ${left <= 5 ? "border-red-400 text-red-300" : "border-btc-orange text-btc-orange"}`} data-testid="shot-clock">
      {left}
    </span>
  );
}
