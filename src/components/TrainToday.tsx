"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { parseStore, progressFromStore } from "@/lib/mastery";
import { quoteFor } from "@/lib/dailyQuote";
import { dayKey } from "@/lib/shots";
import { courtRoundsFor, SESSION_SIZES } from "@/lib/todaysTraining";
import { loadMastery, masteryRaw, onReadsChange, rightNow } from "@/lib/training";
import { nearestVisible } from "@/lib/colors";
import { DEFAULT_LOOK, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";

// The first thing on the Playbook: start today's training. One tap and the athlete is working
// on what they need. The line under the heading is read from this device, and says nothing
// it does not know.
export default function TrainToday() {
  const mastery = useSyncExternalStore(onReadsChange, masteryRaw, () => "");
  const [now] = useState(rightNow);
  // the first visit builds the mastery record from what is already on the device
  useEffect(() => {
    loadMastery();
  }, []);
  const { due, seen } = useMemo(() => {
    const list = progressFromStore(parseStore(mastery), now);
    return { due: list.filter((p) => p.due).length, seen: list.length };
  }, [mastery, now]);
  // Coach T, 2026-12-01: once an athlete has a nickname, the heading is theirs.
  // "Player 1" is the name a player has before anyone names it, so that one is left off.
  const who = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const nickname = useMemo(() => {
    const reg = parseRegistry(who || null);
    const me = reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0];
    return me && !/^Player \d+$/.test(me.name) ? me.name : "";
  }, [who]);
  // the bar beside the line of the day is the main color of the athlete's player card
  const jersey = useMemo(() => {
    const reg = parseRegistry(who || null);
    const me = reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0];
    return nearestVisible((me?.look ?? DEFAULT_LOOK).c1, "#0A0A0A", 3);
  }, [who]);
  // Coach T, 2026-12-02: one line a day, picked from the date on this device.
  const [quote, setQuote] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setQuote(quoteFor(dayKey(new Date()))), 0);
    return () => window.clearTimeout(id);
  }, []);
  const status = !seen
    ? `New here? Start with Quick. ${SESSION_SIZES[0].about}.`
    : due
      ? `${due} ${due === 1 ? "thing is" : "things are"} due for review. They come first.`
      : "Nothing is due right now. Today is for something new.";

  return (
    <section aria-labelledby="train-today" className="border-2 border-btc-orange bg-btc-black p-5 md:p-8">
      <div className="label text-btc-orange">Start here</div>
      <h2 id="train-today" className="display mt-1 text-4xl md:text-6xl">
        Today&apos;s training{nickname ? <> for {nickname}</> : null}.
      </h2>
      {quote ? (
        <p className="mt-2 max-w-2xl border-l-4 pl-3 text-lg font-semibold italic leading-snug text-btc-white md:text-xl" style={{ borderColor: jersey }} data-testid="daily-quote">
          {/* quotation marks around the line. A line that already has marks inside gets single ones there. */}
          &ldquo;{quote.replace(/"([^"]*)"/g, "\u2018$1\u2019")}&rdquo;
        </p>
      ) : null}
      <p className="mt-2 hidden max-w-2xl text-base leading-relaxed text-btc-white/85 sm:block md:text-lg">Terms, Film Room reads and pick and roll decisions in one session, built from what you need.</p>
      <p className="mt-1 text-base font-semibold text-btc-white" aria-live="polite">
        {status}
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {SESSION_SIZES.map((s, i) => (
          <Link
            key={s.size}
            href={`/iq?train=${s.size}`}
            className={`flex items-center justify-between gap-3 px-4 py-3 transition sm:flex-col sm:items-start sm:py-4 ${
              i === 0 ? "bg-btc-orange text-btc-black hover:bg-btc-white" : "border border-white/30 hover:border-btc-orange hover:text-btc-orange"
            }`}
          >
            <span className="whitespace-nowrap text-lg font-semibold">
              {s.name} <span aria-hidden="true">→</span>
            </span>
            <span className={`mono text-xs ${i === 0 ? "text-btc-black/75" : "text-btc-white/60"}`}>
              {s.size} questions, {courtRoundsFor(s.size)} on the court<span className="hidden sm:inline">. {s.about}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
