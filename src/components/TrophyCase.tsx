"use client";

import { useJerseyMark, useNickname } from "@/lib/useNickname";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import BadgeIcon from "@/components/BadgeIcon";
import ShareButton from "@/components/ShareSheet";
import { FAMILY_OF, GROUPS, nextRung, nextUp, onALadder, sayDay, TIER_NAMES, type Achievement, type Group } from "@/lib/achievements";
import { device, onProfileChange } from "@/lib/device";
import { featuredRaw, MAX_FEATURED, parseFeatured, saveFeatured, toggleFeatured } from "@/lib/featured";

const n = (x: number) => x.toLocaleString("en-US");
// what goes on a number badge: 1K, 10K, 25K
const short = (a: Achievement) => (a.icon === "stack" ? `${a.target / 1000}K` : a.icon === "calendar" ? String(a.target) : "");
// The badges this athlete has already been shown as earned, kept on the device with the rest
// of their record. It is only there so a newly earned badge can say New once.
const SEEN_KEY = "btc-badges-seen-v1";
const readSeen = (): string[] => {
  try {
    const got: unknown = JSON.parse(device.get(SEEN_KEY) ?? "[]");
    return Array.isArray(got) ? got.filter((x): x is string => typeof x === "string").slice(0, 200) : [];
  } catch {
    return [];
  }
};

type Show = "all" | "earned" | "open";
const SHOWS: { id: Show; label: string }[] = [
  { id: "all", label: "All" },
  { id: "earned", label: "Earned" },
  { id: "open", label: "Not yet" },
];
const pill = (on: boolean) => `min-h-[2.75rem] border px-3 text-sm font-semibold transition-colors duration-150 ${on ? "border-btc-orange bg-btc-orange text-btc-black" : "border-white/30 hover:border-btc-orange hover:text-btc-orange"}`;

function NextRung({ up }: { up: Achievement | null }) {
  return (
    <p className="mt-1 text-sm leading-snug text-btc-white/85" data-testid="next-rung">
      {up ? (
        <>
          Next: <span className="font-semibold text-btc-white">{up.name}</span>. <span className="mono font-semibold text-btc-orange">{n(up.target - up.have)}</span> to go.
        </>
      ) : (
        "Top of this ladder."
      )}
    </p>
  );
}

// The badge collection. Coach T, 2026-11-30: real badges an athlete collects, each with a
// picture that matches what it is for, kept in My progress.
export default function TrophyCase({ list }: { list: Achievement[] }) {
  const have = list.filter((a) => a.earned);
  const next = nextUp(list);
  const [fresh, setFresh] = useState<string[]>([]);
  // the three badges picked for the player card. Only an earned badge can be picked.
  const pickedRaw = useSyncExternalStore(onProfileChange, featuredRaw, () => "");
  const picked = useMemo(() => parseFeatured(pickedRaw).filter((id) => list.some((a) => a.id === id && a.earned)), [pickedRaw, list]);
  const full = picked.length >= MAX_FEATURED;
  // Filters (Coach T, 2026-12-01): by family, and by earned or not. They only change what is
  // listed. They are not saved, so the collection opens whole every time.
  const [family, setFamily] = useState<Group | "All">("All");
  const [show, setShow] = useState<Show>("all");
  const wanted = (a: Achievement) => (family === "All" || a.group === family) && (show === "all" || (show === "earned") === a.earned);
  const showing = list.filter(wanted).length;
  const nickname = useNickname(); // Coach T, 2026-12-01
  const mark = useJerseyMark(); // an earned badge carries the athlete's number and jersey color
  const earnedIds = have.map((a) => a.id).join(",");
  useEffect(() => {
    const id = window.setTimeout(() => {
      const ids = earnedIds ? earnedIds.split(",") : [];
      const seen = readSeen();
      setFresh(ids.filter((x) => !seen.includes(x)));
      device.set(SEEN_KEY, JSON.stringify(ids)); // a badge that went back after a fixed number can be New again
    }, 0);
    return () => window.clearTimeout(id);
  }, [earnedIds]);
  return (
    <section className="mt-6" aria-labelledby="badges" data-testid="trophy-case">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 id="badges" className="display min-w-0 break-words text-3xl">
          {nickname ? <>{nickname}&apos;s badges</> : "Badges"}
        </h2>
        <p className="text-base text-btc-white/85">
          <span className="mono text-xl font-bold text-btc-orange" data-testid="badges-have">{have.length}</span> of {list.length} collected
        </p>
      </div>
      <p className="mt-1 text-base text-btc-white/85" data-testid="featured-note" aria-live="polite">
        Pick up to {MAX_FEATURED} earned badges to show on your player card. <span className="mono font-bold text-btc-orange">{picked.length}</span> of {MAX_FEATURED} picked.{full ? " Take one off to pick another." : ""}
      </p>
      <div className="mt-2 h-2 bg-white/10" aria-hidden="true">
        <div className="h-full bg-btc-orange" style={{ width: `${(have.length / Math.max(1, list.length)) * 100}%` }} />
      </div>

      {next ? (
        <div className="mt-3 flex items-center gap-3 border-2 border-btc-orange bg-btc-orange/10 p-3" data-testid="next-badge">
          <BadgeIcon family={FAMILY_OF[next.group]} icon={next.icon} rank={next.rank} ranks={next.ranks} bars={next.bars} level={next.level} levels={next.levels} tier={next.tier} state="progress" share={next.have / next.target} label={short(next)} className="h-16 w-16 shrink-0" />
          <div className="min-w-0">
            <div className="label text-btc-orange">Next badge</div>
            <div className="text-lg font-semibold leading-tight">{next.name}</div>
            <p className="text-sm text-btc-white/80">
              {next.how} <span className="mono font-semibold text-btc-white">{n(next.target - next.have)}</span> to go.
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-3 border-2 border-btc-orange bg-btc-orange/10 p-3 text-lg font-semibold">Every badge collected.</p>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-x-4" data-testid="badge-filters">
        <span className="label text-btc-orange" id="badge-family">
          Family
        </span>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="badge-family">
          {(["All", ...GROUPS] as const).map((g) => (
            <button key={g} type="button" aria-pressed={family === g} onClick={() => setFamily(g)} className={pill(family === g)}>
              {g}
            </button>
          ))}
        </div>
        <span className="label text-btc-orange" id="badge-show">
          Show
        </span>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="badge-show">
          {SHOWS.map((o) => (
            <button key={o.id} type="button" aria-pressed={show === o.id} onClick={() => setShow(o.id)} className={pill(show === o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-sm text-btc-white/70" aria-live="polite" data-testid="badges-showing">
        {showing === list.length ? `Showing all ${list.length} badges.` : showing === 0 ? (show === "earned" ? "Nothing earned here yet. Keep working." : "Every badge here is earned.") : `Showing ${showing} of ${list.length} badges.`}
      </p>

      {GROUPS.map((g) => {
        const all = list.filter((a) => a.group === g);
        const mine = all.filter(wanted);
        if (!mine.length) return null;
        return (
          <div key={g} className="mt-5">
            <h3 className="label text-btc-orange">
              {g} <span className="text-btc-white/65">{all.filter((a) => a.earned).length} of {all.length}</span>
            </h3>
            <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {mine.map((a) => (
                <li key={a.id} className={`relative flex flex-col items-center border p-3 text-center ${a.earned ? "border-btc-orange/70 bg-btc-orange/10" : "border-white/15 bg-btc-black"}`} data-earned={a.earned ? "yes" : "no"}>
                  {a.earned && fresh.includes(a.id) ? <span className="badge-new absolute right-1.5 top-1.5 bg-btc-orange px-1.5 text-xs font-bold text-btc-black">New</span> : null}
                  <BadgeIcon family={FAMILY_OF[a.group]} icon={a.icon} rank={a.rank} ranks={a.ranks} bars={a.bars} level={a.level} levels={a.levels} tier={a.tier} state={picked.includes(a.id) ? "featured" : a.earned ? "earned" : a.have > 0 ? "progress" : "locked"} share={a.have / a.target} label={short(a)} mark={mark} className={`h-24 w-24 sm:h-28 sm:w-28 ${a.earned && fresh.includes(a.id) ? "badge-pop" : ""}`} />
                  <span className={`mt-1 text-base font-semibold leading-tight ${a.earned ? "text-btc-white" : "text-btc-white/80"}`}>{a.name}</span>
                  <span className={`label mt-0.5 ${a.earned ? "text-btc-orange" : "text-btc-white/65"}`}>{a.earned ? <>{a.level ? `Level ${a.level} of ${a.levels}` : TIER_NAMES[a.tier]} · Earned{a.earnedOn ? <> <span className="block">{sayDay(a.earnedOn)}</span></> : null}</> : a.have > 0 ? `${n(a.have)} / ${n(a.target)}` : `Locked · 0 / ${n(a.target)}`}</span>
                  <p className="mt-1 text-sm leading-snug text-btc-white/70">{a.how}</p>
                  {/* a badge that levels up says how far the next level is */}
                  {a.level && a.level < (a.levels ?? 0) ? (
                    <p className="mt-1 text-sm leading-snug text-btc-white/85" data-testid="next-level">
                      <span className="mono font-semibold text-btc-orange">{n(a.have)}</span> of {n(a.target)} done.
                    </p>
                  ) : null}
                  {/* The highest badge earned on a ladder points at the next one up, with how far it is.
                      The ones below it have been passed, so they say nothing. */}
                  {a.earned && onALadder(list, a) && !nextRung(list, a)?.earned ? <NextRung up={nextRung(list, a)} /> : null}
                  {a.earned ? (
                    <button
                      type="button"
                      aria-pressed={picked.includes(a.id)}
                      disabled={full && !picked.includes(a.id)}
                      onClick={() => saveFeatured(toggleFeatured(picked, a.id))}
                      className={`mt-2 min-h-[2.75rem] w-full border px-2 text-sm font-semibold transition-colors duration-150 disabled:opacity-40 ${picked.includes(a.id) ? "border-btc-orange bg-btc-orange text-btc-black" : "border-white/30 hover:border-btc-orange hover:text-btc-orange"}`}
                      aria-label={picked.includes(a.id) ? `Take ${a.name} off my card` : `Put ${a.name} on my card`}
                    >
                      {picked.includes(a.id) ? "On my card ✓" : "Put on my card"}
                    </button>
                  ) : null}
                  {/* Coach T, 2026-12-02: an earned badge can be shared any time */}
                  {a.earned ? (
                    <ShareButton what={{ kind: "badge", id: a.id }} className="mt-1.5 min-h-[2.75rem] w-full border border-white/30 px-2 text-sm font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange">
                      Share<span className="sr-only"> {a.name}</span>
                    </ShareButton>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <details className="mt-5 border border-white/15 bg-btc-black p-4">
        <summary className="cursor-pointer py-2 text-lg font-semibold">What is a badge?</summary>
        <p className="mt-2 text-base leading-relaxed text-btc-white/85">A badge is an award for real work. You earn one when you reach a number, like 500 free throws made or 25 terms learned.</p>
        <ul className="mt-2 space-y-1.5 text-base leading-relaxed text-btc-white/85">
          <li>
            <span className="font-semibold text-btc-orange">Shooting</span> badges come from the makes you track in Shots.
          </li>
          <li>
            <span className="font-semibold text-btc-orange">Consistency</span> badges come from the days you track makes. Your longest run of days in a row counts, so a rest day never takes a badge away.
          </li>
          <li>
            <span className="font-semibold text-btc-orange">Knowledge</span> badges come from terms you get right in the IQ Game.
          </li>
          <li>
            <span className="font-semibold text-btc-orange">Reads</span> badges come from right decisions in the Film Room, the Lab and 5 on 5.
          </li>
          <li>Each family has its own shape: a medal for Shooting, a diamond for Consistency, a shield for Knowledge, a hexagon for Reads.</li>
          <li>The edge of a badge lights up as you get closer. It turns on by itself when you get there.</li>
          <li>The metal is how hard it was: Bronze, Silver, Gold, Platinum, then Diamond.</li>
          <li>Badges come from your real record. Fix a wrong number and the badge can go back.</li>
          <li>The date on a badge is the day you got there. It comes from your record too. A few badges have no date, because their record does not keep the day.</li>
          <li>Some badges are a ladder, like 1,000 Makes then 2,500 Makes. An earned badge shows the next one up and how far it is.</li>
          <li>Nothing is given for just opening the app. You earn every one.</li>
        </ul>
      </details>
    </section>
  );
}
