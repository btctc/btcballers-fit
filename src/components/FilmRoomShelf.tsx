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
    <section className="mt-8" aria-labelledby="play-library">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="play-library" className="display text-3xl sm:text-4xl">Play library</h2>
        <label className="text-sm font-semibold text-btc-white/80">
          Find a play or action
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search plays" className="mt-1 block min-h-11 w-full rounded-md border border-white/25 bg-[#161b24] px-3 text-base text-white sm:w-64" />
        </label>
      </div>
      <div role="group" aria-label="Play categories" className="mt-4 flex flex-wrap gap-2">
        {groups.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={group === value} onClick={() => setGroup(value)} className={`min-h-11 rounded-full border px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-btc-orange ${group === value ? "border-btc-orange bg-btc-orange/15 text-[#ffbf79]" : "border-white/20 text-btc-white/80 hover:border-white/60"}`}>{label}</button>
        ))}
      </div>
      <p className="mt-3 text-sm text-btc-white/65" aria-live="polite">{visible.length} {visible.length === 1 ? "play" : "plays"}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="film-plays">
        {visible.map((play) => (
          <li key={play.id}>
            <Link href={filmPlayHref(play.id)} className="group flex h-full min-h-28 flex-col rounded-xl border border-white/15 bg-[#151922] px-4 py-3 transition hover:border-btc-orange focus-visible:outline focus-visible:outline-btc-orange">
              <span className="flex flex-wrap items-center justify-between gap-x-2 text-xs text-btc-white/70">
                <span>{play.group}</span>
                <span>{play.reads} {play.reads === 1 ? "read" : "reads"} · {play.roles} {play.roles === 1 ? "role" : "roles"} · {play.mode}</span>
              </span>
              <span className="mt-2 flex items-baseline justify-between gap-2 text-lg font-bold group-hover:text-[#ffbf79]">{play.name}<span aria-hidden="true">→</span></span>
              <span className="mt-1 text-sm leading-snug text-btc-white/70">{play.actions.join(" · ")}</span>
            </Link>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="py-8 text-btc-white/80">No plays match this search.</p>}
    </section>
  );
}
