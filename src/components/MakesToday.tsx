"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { dayKey, dayTotal, makesOn, onShotsChange, parseShots, shotsRaw, streak } from "@/lib/shots";

// On Today: how many makes are logged today, and the way into the shot tracker.
export default function MakesToday() {
  const raw = useSyncExternalStore(onShotsChange, shotsRaw, () => "");
  const store = useMemo(() => parseShots(raw || null), [raw]);
  const [today, setToday] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setToday(dayKey(new Date())), 0);
    return () => window.clearTimeout(id);
  }, []);
  const made = today ? dayTotal(makesOn(store, today)) : 0;
  const run = today ? streak(store, today) : 0;
  return (
    <Link href="/shots" className="group mt-4 flex items-center justify-between gap-4 border border-white/15 bg-btc-black p-4 transition-colors duration-150 hover:border-btc-orange md:p-5">
      <span>
        <span className="label block text-btc-orange">Shot tracker</span>
        <span className="mt-1 block text-lg font-semibold">
          <span className="mono text-2xl text-btc-orange">{made.toLocaleString("en-US")}</span> of {store.goal.toLocaleString("en-US")} makes today
          {run > 1 ? <span className="text-btc-white/70">. {run} days in a row.</span> : null}
        </span>
      </span>
      <span className="inline-flex min-h-[2.75rem] shrink-0 items-center border border-white/30 px-4 font-semibold transition-colors duration-150 group-hover:border-btc-orange group-hover:text-btc-orange">
        Track your makes <span aria-hidden="true" className="ml-1">→</span>
      </span>
    </Link>
  );
}
