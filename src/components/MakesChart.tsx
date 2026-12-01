"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { accentFor, brightOn } from "@/lib/colors";
import { DEFAULT_LOOK, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";
import { career, dayKey, dayTotal, onShotsChange, parseShots, shiftDay, shotsRaw, totalsByDay } from "@/lib/shots";

// Makes on My progress: the total as one big number, and the last 14 days as bars.
//
// One series, so there is no legend: the heading names it. Bars are thin with a gap, start at
// the baseline, and wear the athlete's jersey color (already checked to read on the dark page).
// Numbers and labels stay in the page's text color. Tap or hover a bar for that day's number,
// and the same numbers are in a table for screen readers.
const DAYS = 14;
const n = (x: number) => x.toLocaleString("en-US");
const nice = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

export default function MakesChart() {
  const raw = useSyncExternalStore(onShotsChange, shotsRaw, () => "");
  const profiles = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const store = useMemo(() => parseShots(raw || null), [raw]);
  const paint = useMemo(() => {
    const r = parseRegistry(profiles || null);
    return accentFor((r.profiles.find((p) => p.id === r.active) ?? r.profiles[0]).look ?? DEFAULT_LOOK);
  }, [profiles]);
  const goalColor = brightOn(paint.accent);
  const [today, setToday] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setToday(dayKey(new Date())), 0);
    return () => window.clearTimeout(id);
  }, []);

  const all = career(store);
  const byDay = useMemo(() => totalsByDay(store), [store]);
  const days = useMemo(() => (today ? Array.from({ length: DAYS }, (_, i) => shiftDay(today, i - (DAYS - 1))) : []), [today]);
  const rows = days.map((day) => ({ day, makes: Math.max(0, dayTotal(byDay[day])) }));
  const top = Math.max(store.goal, ...rows.map((r) => r.makes), 1);
  const span = rows.reduce((s, r) => s + r.makes, 0);
  const shown = rows.find((r) => r.day === picked) ?? null;

  return (
    <section className="border border-white/15 bg-btc-black p-4" aria-labelledby="makes-chart" data-testid="makes-chart">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="makes-chart" className="label text-btc-white/70">
            Total makes
          </h2>
          <div className="display text-5xl leading-none sm:text-6xl">{n(all.total)}</div>
        </div>
        <Link href="/shots" className="min-h-[2.75rem] content-center text-base font-semibold underline underline-offset-4 hover:text-btc-orange">
          Track your makes
        </Link>
      </div>

      {all.total === 0 ? (
        <p className="mt-3 text-base text-btc-white/75">No makes tracked yet. Track your makes in Shots and they show up here, day by day.</p>
      ) : (
        <>
          <p className="mt-3 min-h-[1.5rem] text-sm text-btc-white/80" aria-live="polite">
            {shown ? (
              <>
                <span className="font-semibold text-btc-white">{nice(shown.day)}:</span> {n(shown.makes)} {shown.makes === 1 ? "make" : "makes"}
              </>
            ) : (
              <>
                Last {DAYS} days: <span className="font-semibold text-btc-white">{n(span)}</span> makes. Tap a bar for that day.
              </>
            )}
          </p>
          <div className="relative mt-2 h-36" aria-hidden="true">
            <div className="absolute inset-0 flex items-end gap-[2px] border-b border-white/25">
              {rows.map((r) => (
                <button
                  key={r.day}
                  type="button"
                  tabIndex={-1}
                  onClick={() => setPicked(r.day)}
                  onMouseEnter={() => setPicked(r.day)}
                  onMouseLeave={() => setPicked(null)}
                  className="flex h-full flex-1 items-end"
                >
                  <span className="w-full rounded-t-[4px] transition-opacity duration-150" style={{ height: `${(r.makes / top) * 100}%`, minHeight: r.makes > 0 ? 3 : 0, background: paint.accent, opacity: picked && picked !== r.day ? 0.45 : 1 }} />
                </button>
              ))}
            </div>
            {/* Coach T, 2026-11-30: the daily goal is a bright dashed line on top of the bars, in a
                color picked to stand out from the jersey color, with a dark edge so it shows on anything */}
            <div className="pointer-events-none absolute inset-x-0 z-10" style={{ bottom: `${(store.goal / top) * 100}%` }} data-testid="goal-line">
              <div className="h-0 border-t-[3px] border-dashed" style={{ borderColor: goalColor, filter: "drop-shadow(0 0 1px #000) drop-shadow(0 1px 0 #000)" }} />
              <span className="absolute -top-5 right-0 bg-btc-black px-1 text-xs font-bold" style={{ color: goalColor }}>
                goal {n(store.goal)}
              </span>
            </div>
          </div>
          <div className="mt-1 flex justify-between text-[0.7rem] text-btc-white/60" aria-hidden="true">
            <span>{days[0] ? nice(days[0]) : ""}</span>
            <span>Today</span>
          </div>
          <table className="sr-only">
            <caption>Makes for each of the last {DAYS} days</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Makes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day}>
                  <th scope="row">{nice(r.day)}</th>
                  <td>{r.makes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
