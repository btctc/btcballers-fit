"use client";

import Link from "next/link";
import ProgressBackup from "@/components/ProgressBackup";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { conceptKey, parseStore, progressFromStore, toughest, trainToday, type ConceptProgress, type MasteryState } from "@/lib/mastery";
import { useNickname } from "@/lib/useNickname";
import { eraseReads, loadMastery, masteryRaw, onReadsChange, parseReads, readRaw, rightNow, summarize } from "@/lib/training";

// The athlete's own progress, read from this device. Every number here comes from reads the
// athlete actually made. When there is no data, it says so instead of showing a number.

export type Canon = Record<string, { name: string; href?: string }>;

const stateName: Record<MasteryState, string> = { mastered: "Mastered", developing: "Developing", learning: "Learning" };
const stateColor: Record<MasteryState, string> = { mastered: "bg-emerald-400", developing: "bg-btc-orange", learning: "bg-white/40" };

const ago = (at: number, now: number) => {
  const d = Math.floor((now - at) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="border border-white/10 bg-btc-black p-4">
      <div className="label text-btc-orange">{label}</div>
      <div className="display mt-2 text-4xl md:text-5xl">{value}</div>
      <div className="mt-1 text-sm text-btc-white/65">{note}</div>
    </div>
  );
}

function Row({ p, href, now }: { p: ConceptProgress; href?: string; now: number }) {
  return (
    <li className="flex items-center justify-between gap-3 border border-white/10 bg-btc-black px-4 py-3">
      <span className="min-w-0">
        <span className="block truncate text-base font-semibold">{p.concept}</span>
        <span className="block text-sm text-btc-white/65">
          {p.correct} of {p.total} right · {stateName[p.state]} · last seen {ago(p.lastAt, now)}
        </span>
      </span>
      {href ? (
        <Link href={href} className="shrink-0 border border-white/25 px-3 py-2 text-sm font-semibold transition hover:border-btc-orange hover:text-btc-orange">
          Study
        </Link>
      ) : null}
    </li>
  );
}

// `children` sits just above the backup box: the badge collection goes there.
export default function ProgressBoard({ canon, children }: { canon: Canon; children?: React.ReactNode }) {
  const raw = useSyncExternalStore(onReadsChange, readRaw, () => "[]");
  const [now] = useState(rightNow);
  const [confirming, setConfirming] = useState(false);
  const nickname = useNickname(); // Coach T, 2026-12-01: the page talks to the athlete by nickname

  const mastery = useSyncExternalStore(onReadsChange, masteryRaw, () => "");
  // the first visit builds the mastery record from what is already on the device
  useEffect(() => {
    loadMastery(); // it announces itself when it has built the record, and the page draws again
  }, []);

  const reads = useMemo(() => parseReads(raw), [raw]);
  // every spelling a game might have saved, pointed at the one concept it means
  const names = useMemo(() => Object.fromEntries(Object.entries(canon).map(([k, c]) => [conceptKey(k), c])), [canon]);
  const hrefs = useMemo(() => Object.fromEntries(Object.values(canon).map((c) => [c.name, c.href])), [canon]);
  const all = useMemo(() => summarize(reads), [reads]);
  const timed = useMemo(() => summarize(reads.filter((r) => r.game !== "iq")), [reads]); // only the games that freeze and time a read
  const concepts = useMemo(() => {
    // two spellings of one concept become one line, keeping the stronger record
    const merged = new Map<string, ConceptProgress>();
    for (const p of progressFromStore(parseStore(mastery), now)) {
      const name = names[p.concept]?.name ?? p.concept;
      const had = merged.get(name);
      if (!had || p.total > had.total) merged.set(name, { ...p, concept: name });
    }
    return [...merged.values()];
  }, [mastery, names, now]);
  const today = useMemo(() => trainToday(concepts), [concepts]);
  const tough = useMemo(() => toughest(concepts), [concepts]);
  const count = (s: MasteryState) => concepts.filter((p) => p.state === s).length;
  const empty = all.total === 0 && concepts.length === 0;
  const main = "bg-btc-orange px-5 py-3 text-base font-semibold text-btc-black transition hover:bg-btc-white";
  const plain = "border border-white/25 px-5 py-3 text-base font-semibold transition hover:border-btc-orange hover:text-btc-orange";

  return (
    <div className="scanline border border-white/10 bg-btc-dim px-5 py-8 md:px-10 md:py-10">
      <div className="label text-btc-orange">Saved on this device only</div>
      <h1 className="display mt-2 break-words text-4xl md:text-6xl">{nickname ? <>{nickname}&apos;s</> : "My"} <span className="text-btc-orange">IQ</span> progress.</h1>

      {empty ? (
        <>
        <div className="mt-6 border border-btc-orange/50 bg-btc-black p-5">
          <p className="text-lg font-semibold">Nothing to show yet.</p>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-btc-white/80">Play a game and your reads show up here: what you know, what you are forgetting and what to work on next. No account. Nothing leaves this device.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Link href="/iq" className={main}>
              Play the IQ Game <span aria-hidden="true">→</span>
            </Link>
            <Link href="/chalkboard" className={plain}>
              Play 5 on 5
            </Link>
            <Link href="/lab" className={plain}>
              Open the Lab
            </Link>
          </div>
        </div>
        </>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="Answers" value={String(all.total)} note="Across every game" />
            <Tile label="Accuracy" value={all.accuracy === null ? "None yet" : `${Math.round(all.accuracy * 100)}%`} note={`${all.correct} right out of ${all.total}`} />
            <Tile
              label="Read time"
              value={timed.avgCorrectMs === null ? "None yet" : `${(timed.avgCorrectMs / 1000).toFixed(1)}s`}
              note={timed.avgCorrectMs === null ? "Shows after a right read in 5 on 5 or the Lab" : "Average on right reads only"}
            />
            <Tile label="Out of time" value={String(all.timedOut)} note="Reads the clock beat you on" />
          </div>

          <section className="mt-8">
            <h2 className="display break-words text-3xl md:text-4xl">{nickname ? `Hey ${nickname}, here is what to train today.` : "What to train today"}</h2>
            {today.length ? (
              <>
                <p className="mt-2 max-w-2xl text-base text-btc-white/75">These are due. Weakest first. Get one right and it comes back later, a little further out each time.</p>
                <ul className="mt-4 grid gap-2 md:grid-cols-2">
                  {today.map((p) => (
                    <Row key={p.concept} p={p} href={hrefs[p.concept]} now={now} />
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-base text-btc-white/75">Nothing is due right now. Want to learn something new today?</p>
            )}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Link href="/iq?train=10" className={main}>
                Start today&apos;s training <span aria-hidden="true">→</span>
              </Link>
              <Link href="/chalkboard" className={plain}>
                5 on 5
              </Link>
              <Link href="/lab" className={plain}>
                Lab
              </Link>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="display text-3xl md:text-4xl">What you know</h2>
            <p className="mt-2 max-w-2xl text-base text-btc-white/75">
              {concepts.length} concepts seen. Mastered means you got it right four separate times, spread over more than a week. One good day does not count.
            </p>
            <div className="mt-4 flex h-3 overflow-hidden bg-white/10" role="img" aria-label={`${count("mastered")} mastered, ${count("developing")} developing, ${count("learning")} learning`}>
              {(["mastered", "developing", "learning"] as const).map((s) => (count(s) ? <div key={s} className={stateColor[s]} style={{ width: `${(count(s) / concepts.length) * 100}%` }} /> : null))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {(["mastered", "developing", "learning"] as const).map((s) => (
                <li key={s} className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 ${stateColor[s]}`} aria-hidden="true" />
                  <span className="font-semibold">{count(s)}</span> {stateName[s]}
                </li>
              ))}
            </ul>
          </section>

          {tough.length ? (
            <section className="mt-8">
              <h2 className="display text-3xl md:text-4xl">What keeps beating you</h2>
              <p className="mt-2 max-w-2xl text-base text-btc-white/75">Missed more than it was made, over at least three tries. Tell your coach about these.</p>
              <ul className="mt-4 grid gap-2 md:grid-cols-2">
                {tough.map((p) => (
                  <Row key={p.concept} p={p} href={hrefs[p.concept]} now={now} />
                ))}
              </ul>
            </section>
          ) : null}

        </>
      )}

      {/* outside the two views above, so its message stays put when a loaded backup fills the page */}
      {/* Coach T, 2026-11-30: badges come before Changing devices */}
      {children}
      <ProgressBackup hasProgress={!empty} />
      {empty ? null : (
        <>
          <div className="mt-6 border-t border-white/10 pt-5 text-sm text-btc-white/65">
            {confirming ? (
              <span className="flex flex-wrap items-center gap-3">
                Erase every saved read on this device? This cannot be undone.
                <button
                  type="button"
                  onClick={() => {
                    eraseReads();
                    setConfirming(false);
                  }}
                  className="border border-red-400 px-3 py-2 font-semibold text-red-300"
                >
                  Yes, erase
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="border border-white/25 px-3 py-2 font-semibold">
                  Keep it
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirming(true)} className="underline underline-offset-4 hover:text-btc-orange">
                Start over on this device
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
