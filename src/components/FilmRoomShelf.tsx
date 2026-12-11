"use client";

import Link from "next/link";
import { useState } from "react";
import { filmPlayHref } from "@/lib/appRoutes";
import type { filmShelf } from "@/lib/filmRoom";

const groups = [
  ["all", "All plays"], ["half", "Half court"], ["early", "Early offense"],
  ["blob", "Inbounds"], ["coverages", "Coverages"],
] as const;

export default function FilmRoomShelf({ plays }: { plays: typeof filmShelf }) {
  const [group, setGroup] = useState("all");
  const [query, setQuery] = useState("");
  const visible = plays.filter((play) => {
    const search = `${play.name} ${play.actions.join(" ")} ${play.group}`.toLowerCase();
    return (group === "all" || play.category === group) && search.includes(query.trim().toLowerCase());
  });
  return (
    <section className="mt-6" aria-labelledby="play-library">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="play-library" className="display text-3xl md:text-4xl">Play library.</h2>
        <label className="label">
          Find a play or action
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search plays" className="mt-1 block min-h-11 w-full border border-white/30 bg-btc-dim px-3 font-body text-base normal-case tracking-normal text-white placeholder:text-btc-white/50 focus:border-btc-orange focus:outline-none sm:w-64" />
        </label>
      </div>
      <div role="group" aria-label="Play categories" className="mt-4 flex flex-wrap gap-2">
        {groups.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)} className={`min-h-11 border px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${group === value ? "border-btc-orange bg-btc-orange/15 text-btc-orange" : "border-white/30 hover:border-btc-orange hover:text-btc-orange"}`}>{label}</button>
        ))}
      </div>
      <p className="mono mt-3 text-xs text-btc-white/60" aria-live="polite">{visible.length} {visible.length === 1 ? "play" : "plays"}</p>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="film-plays">
        {visible.map((play) => (
          <li key={play.id}>
            <Link href={filmPlayHref(play.id)} className="group flex h-full min-h-28 flex-col border border-white/10 bg-btc-dim p-4 transition-colors duration-150 hover:border-btc-orange focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="label text-btc-orange">{play.group}</span>
                <span className="mono text-xs text-btc-white/60">{play.reads} {play.reads === 1 ? "read" : "reads"} · {play.roles} {play.roles === 1 ? "player" : "players"} · {play.mode}</span>
              </span>
              <span className="display mt-3 flex items-baseline justify-between gap-2 text-2xl group-hover:text-btc-orange">{play.name}<span aria-hidden="true" className="text-base">→</span></span>
              <span className="mt-2 text-sm leading-snug text-btc-white/70">{play.actions.join(" · ")}</span>
            </Link>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="py-8 text-btc-white/80">No plays match this search.</p>}
    </section>
  );
}
