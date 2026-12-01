"use client";

import { useState } from "react";
import { monthOf, shiftMonth, SHOT_CATS, type ShotStore } from "@/lib/shots";

// Coach T, 2026-11-30: a web graph on the shot tracker, one point for each kind of shot the
// athlete logs. The farther a point is from the middle, the more of that shot they have made.
// It draws whatever is in SHOT_CATS, so a new kind of shot gets its own point by itself.
const NAMES: Record<string, string> = { rim: "Layups", floater: "Floaters", mid: "Mid-range", ft: "Free throws", three: "Threes" };
const n = (v: number) => v.toLocaleString("en-US");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// "2026-12" as "December 2026"
const sayMonth = (m: string) => `${MONTHS[Number(m.slice(5, 7)) - 1] ?? ""} ${m.slice(0, 4)}`;
const CX = 160;
const CY = 132;
const R = 84;

// Coach T, 2026-12-01:
//   On Shots the athlete can look at any month: All time, or step month by month with the arrows.
//   It goes back as far as their first makes and never past this month.
//   On My progress it is the big picture, so it is all time only (allTimeOnly) with no buttons.
export default function ShotMix({ store, today, allTimeOnly = false, className = "mt-4" }: { store: ShotStore; today: string; allTimeOnly?: boolean; className?: string }) {
  const [span, setSpan] = useState<"all" | "month">("all");
  const thisMonth = monthOf(today);
  const first = store.entries.reduce((m, e) => (monthOf(e.day) < m ? monthOf(e.day) : m), thisMonth); // the month of the first makes
  const [picked, setPicked] = useState(""); // the month being looked at. Empty: this month.
  const month = picked && picked >= first && picked <= thisMonth ? picked : thisMonth;
  const step = (by: number) => {
    const to = shiftMonth(month, by);
    if (to >= first && to <= thisMonth) setPicked(to);
    setSpan("month");
  };
  const made = SHOT_CATS.map((c) => ({
    id: c.id,
    name: NAMES[c.id] ?? c.short,
    makes: Math.max(0, store.entries.reduce((s, e) => (e.cat === c.id && (span === "all" || monthOf(e.day) === month) ? s + e.n : s), 0)),
  }));
  const top = Math.max(...made.map((m) => m.makes));
  const total = made.reduce((s, m) => s + m.makes, 0);
  const most = made.filter((m) => m.makes === top && top > 0);
  const at = (i: number, share: number): [number, number] => {
    const a = (-90 + (360 / made.length) * i) * (Math.PI / 180);
    return [CX + Math.cos(a) * R * share, CY + Math.sin(a) * R * share];
  };
  const ring = (share: number) => made.map((_, i) => at(i, share).map((v) => v.toFixed(1)).join(",")).join(" ");
  const shape = made.map((m, i) => at(i, top ? Math.max(0.04, m.makes / top) : 0).map((v) => v.toFixed(1)).join(",")).join(" ");
  const tab = (on: boolean) => `min-h-[2.75rem] border px-3 text-base font-semibold transition-colors duration-150 ${on ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]" : "border-white/25 hover:border-[var(--accent)]"}`;
  return (
    <section className={`${className} border border-white/15 bg-btc-black p-3 sm:p-4`} aria-labelledby="shot-mix" data-testid="shot-mix">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="shot-mix" className="display text-2xl leading-none sm:text-3xl">
            My shot mix
          </h2>
          <p className="mt-1 text-sm text-btc-white/80">Makes by kind of shot. The farther a point is from the middle, the more of that shot you have made.</p>
        </div>
        {allTimeOnly ? (
          <span className="label shrink-0 pt-1">All time</span>
        ) : (
          <div className="flex shrink-0 flex-wrap gap-2" role="group" aria-label="Which makes to show">
            <button type="button" aria-pressed={span === "all"} onClick={() => setSpan("all")} className={tab(span === "all")}>
              All time
            </button>
            <div className="flex">
              <button type="button" aria-label="The month before" disabled={month <= first} onClick={() => step(-1)} className={`${tab(false)} min-w-[2.75rem] disabled:opacity-35`}>
                <span aria-hidden="true">‹</span>
              </button>
              <button type="button" aria-pressed={span === "month"} onClick={() => setSpan("month")} className={`${tab(span === "month")} -ml-px min-w-[9.5rem]`} data-testid="mix-month">
                {sayMonth(month)}
              </button>
              <button type="button" aria-label="The month after" disabled={month >= thisMonth} onClick={() => step(1)} className={`${tab(false)} -ml-px min-w-[2.75rem] disabled:opacity-35`}>
                <span aria-hidden="true">›</span>
              </button>
            </div>
          </div>
        )}
      </div>
      <svg viewBox="0 0 320 262" className="mx-auto mt-2 block w-full max-w-md" role="img" aria-label={total ? `Makes by kind of shot: ${made.map((m) => `${m.name} ${n(m.makes)}`).join(", ")}` : "No makes to show yet"}>
        {[0.25, 0.5, 0.75, 1].map((s) => (
          <polygon key={s} points={ring(s)} fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="1" />
        ))}
        {made.map((m, i) => {
          const [x, y] = at(i, 1);
          return <line key={m.id} x1={CX} y1={CY} x2={x} y2={y} stroke="rgb(255 255 255 / 0.18)" strokeWidth="1" />;
        })}
        {top ? <polygon points={shape} fill="var(--accent)" fillOpacity="0.28" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" /> : null}
        {made.map((m, i) => {
          const [px, py] = at(i, top ? Math.max(0.04, m.makes / top) : 0);
          const [lx, ly] = at(i, 1.2);
          const side = Math.abs(lx - CX) < 12 ? "middle" : lx > CX ? "start" : "end";
          return (
            <g key={m.id}>
              {top ? <circle cx={px} cy={py} r="4" fill="var(--accent)" stroke="#0A0A0A" strokeWidth="2" /> : null}
              <text x={lx} y={ly - 2} textAnchor={side} fontSize="12" fontWeight="600" fill="rgb(255 255 255 / 0.8)" style={{ textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {m.name}
              </text>
              <text x={lx} y={ly + 13} textAnchor={side} fontSize="14" fontWeight="700" fill="#fff" className="mono" data-shot={m.id}>
                {n(m.makes)}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-center text-base text-btc-white/85" aria-live="polite">
        {total === 0 ? (
          span === "all" ? "Track some makes and your shape shows up here." : `No makes tracked in ${sayMonth(month)}.`
        ) : most.length === 1 ? (
          <>
            Most made: <span className="font-semibold text-[var(--accent)]">{most[0].name}</span>, {n(top)} of {n(total)}. The outside line is {n(top)} makes.
          </>
        ) : (
          <>The outside line is {n(top)} makes.</>
        )}
      </p>
    </section>
  );
}
