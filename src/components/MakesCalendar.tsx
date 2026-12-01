/* eslint-disable @next/next/no-img-element -- small faces that ship with the app */
"use client";

import { useEffect, useMemo, useState } from "react";
import { device } from "@/lib/device";
import { dayTotal, monthDays, monthOf, shiftMonth, totalsByDay, type ShotStore } from "@/lib/shots";

// Coach T, 2026-11-30: a calendar on the shot tracker with the makes for every day of the month,
// in the athlete's jersey color like the rest of the page. A day at or over the daily goal is
// the full color. A day with some makes is a lighter shade. Tapping a day opens that day.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const n = (v: number) => v.toLocaleString("en-US");
// Codex review, 2026-11-30: the faces are private, so the athlete can hide them. The choice is
// kept on the device. Faces are never on the player card or in anything shared.
const FACES_KEY = "btc-calendar-faces-v1";

export default function MakesCalendar({ store, today, day, onPick }: { store: ShotStore; today: string; day: string; onPick: (day: string) => void }) {
  const [month, setMonth] = useState(() => monthOf(day || today));
  const [faces, setFaces] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setFaces(device.get(FACES_KEY) !== "off"), 0);
    return () => window.clearTimeout(id);
  }, []);
  const anyFace = Object.keys(store.checkins).length > 0;
  const byDay = useMemo(() => totalsByDay(store), [store]);
  const { blanks, days } = useMemo(() => monthDays(month), [month]);
  const sum = days.reduce((s, d) => s + dayTotal(byDay[d]), 0);
  const [y, m] = month.split("-").map(Number);
  const title = `${MONTHS[m - 1]} ${y}`;
  const arrow = "min-h-[2.75rem] min-w-[2.75rem] border border-white/25 text-xl transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-30";
  return (
    <section className="mt-4 border border-white/15 bg-btc-black p-3 sm:p-4" aria-label="Makes by month" data-testid="makes-calendar">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="display text-2xl leading-none sm:text-3xl" aria-live="polite">{title}</h2>
          <p className="mt-1 text-sm text-btc-white/80">
            <span className="mono text-base font-bold text-[var(--accent)]" data-testid="month-total">{n(sum)}</span> {sum === 1 ? "make" : "makes"} this month
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} className={arrow} aria-label="The month before">
            ‹
          </button>
          <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= monthOf(today)} className={arrow} aria-label="The month after">
            ›
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEK.map((w) => (
          <div key={w} className="label pb-1 text-center text-btc-white/65" aria-hidden="true">
            {w[0]}
          </div>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <div key={`b${i}`} aria-hidden="true" />
        ))}
        {days.map((d) => {
          const made = dayTotal(byDay[d]);
          const hit = made >= store.goal;
          const later = d > today;
          const date = Number(d.slice(8));
          // Coach T, 2026-11-30: the face from that day's last check-in rides on the day. Device only.
          const felt = faces ? store.checkins[d]?.at(-1)?.f : undefined;
          const fill = hit ? "bg-[var(--accent)] text-[var(--accent-ink)]" : made > 0 ? "bg-[color-mix(in_srgb,var(--accent)_32%,#0A0A0A)] text-btc-white" : "bg-white/5 text-btc-white/65";
          return (
            <button
              key={d}
              type="button"
              disabled={later}
              onClick={() => onPick(d)}
              aria-label={`${WEEK[new Date(y, m - 1, date).getDay()]}, ${MONTHS[m - 1]} ${date}: ${n(made)} ${made === 1 ? "make" : "makes"}${hit ? ", goal met" : ""}${felt ? `, felt ${felt}` : ""}`}
              aria-current={d === today ? "date" : undefined}
              className={`relative flex aspect-square min-h-[2.75rem] min-w-0 flex-col items-center justify-center leading-none transition-opacity duration-150 hover:opacity-80 disabled:opacity-30 ${fill} ${d === day ? "outline outline-2 outline-offset-1 outline-btc-white" : d === today ? "outline outline-1 outline-white/60" : ""}`}
            >
              {felt ? <img src={`/faces/${felt}.png`} alt="" className="absolute right-0.5 top-0.5 h-4 w-4 rounded-full bg-white sm:h-6 sm:w-6" data-feel={felt} /> : null}
              <span className="mono text-[0.7rem] font-semibold sm:text-xs">{date}</span>
              {made > 0 ? <span className="display mt-0.5 text-sm sm:text-xl">{made >= 10000 ? `${Math.round(made / 1000)}K` : made}</span> : null}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-btc-white/65">Full color means you made your daily goal of {n(store.goal)}. Tap a day to see it or fix it.{anyFace && faces ? " A face is how you said you felt that day. It stays on this device." : ""}</p>
      {anyFace ? (
        <button
          type="button"
          aria-pressed={!faces}
          onClick={() => {
            device.set(FACES_KEY, faces ? "off" : "on");
            setFaces(!faces);
          }}
          className="mt-1 min-h-[2.75rem] text-sm font-semibold text-btc-white/80 underline underline-offset-4 hover:text-[var(--accent)]"
        >
          {faces ? "Hide the faces" : "Show the faces"}
        </button>
      ) : null}
    </section>
  );
}
