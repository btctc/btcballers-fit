"use client";

import { useEffect, useState } from "react";
import { stamp } from "@/lib/training";

// A shot clock that counts down the whole seconds left. The game itself decides when time is up.
// Every game shows it in the same place: the right side of the game bar.
export default function ShotClock({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const started = stamp();
    const id = window.setInterval(() => setLeft(Math.max(0, seconds - Math.floor((stamp() - started) / 1000))), 200);
    return () => window.clearInterval(id);
  }, [seconds]);
  return (
    <span role="timer" aria-label={`${left} seconds on the shot clock`} className={`mono border px-2 py-0.5 text-lg font-semibold tabular-nums ${left <= 5 ? "border-red-400 text-red-300" : "border-btc-orange text-btc-orange"}`} data-testid="shot-clock">
      {left}
    </span>
  );
}
