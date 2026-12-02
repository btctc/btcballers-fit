"use client";

import Image from "next/image";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import BadgeIcon from "@/components/BadgeIcon";
import MakesCalendar from "@/components/MakesCalendar";
import Workouts from "@/components/Workouts";
import { achievements, FAMILY_OF, type Achievement } from "@/lib/achievements";
import { loadProgress } from "@/lib/backup";
import ShotMix from "@/components/ShotMix";
import { accentFor, nearestVisible } from "@/lib/colors";
import { DEFAULT_LOOK, onProfileChange, parseRegistry, profilesRaw } from "@/lib/device";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  addCheckIn,
  addMakes,
  bestDay,
  career,
  dayKey,
  dayTotal,
  FEELS,
  fromOldTracker,
  makesOn,
  MAX_CHECKINS_A_DAY,
  MAX_ENTRIES,
  MAX_WHY,
  mergeShots,
  nextMilestone,
  onShotsChange,
  parseShots,
  removeCheckIn,
  roadTo3,
  changeShots,
  setGoal,
  shiftDay,
  SHOT_CATS,
  shotsRaw,
  streak,
  threesUnlocked,
  UNLOCK_AT,
  type Feel,
  type ShotCat,
  type ShotStore,
} from "@/lib/shots";
import { beforeToday, focusLine, suggestFocus } from "@/lib/shotFocus";
import { onReadsChange, parseReads, readRaw } from "@/lib/training";

// The shot tracker. Makes only. Built to be used with one hand in the middle of a workout:
// five categories, big numbers, +5 / +10 / +25 / +50, a box to type any number, and Undo. Everything stays on this device.

const n = (x: number) => x.toLocaleString("en-US");
const QUICK = [5, 10, 25, 50];
const nice = (day: string, today: string) => {
  if (day === today) return "Today";
  if (day === shiftDay(today, -1)) return "Yesterday";
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};

export default function ShotTracker() {
  const raw = useSyncExternalStore(onShotsChange, shotsRaw, () => "");
  const store = useMemo(() => parseShots(raw || null), [raw]);
  const readsText = useSyncExternalStore(onReadsChange, readRaw, () => "[]");
  const reads = useMemo(() => parseReads(readsText), [readsText]);
  const [nowMs, setNowMs] = useState(0);
  const [today, setToday] = useState("");
  const [day, setDay] = useState("");
  const [last, setLast] = useState<{ day: string; cat: ShotCat; n: number } | null>(null);
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [feel, setFeel] = useState<Feel | null>(null);
  const [why, setWhy] = useState("");
  const [typed, setTyped] = useState<Partial<Record<ShotCat, string>>>({});
  // The daily goal is typed freely and saved when the athlete leaves the box. Saving on every
  // key press put the old number back the moment the box was emptied.
  const [goalText, setGoalText] = useState<string | null>(null);
  const saveGoal = () => {
    const typed = Number(goalText);
    if (goalText !== null && goalText !== "" && typed >= 1) change((now) => setGoal(now, typed));
    setGoalText(null);
  };
  // who is training, and their colors
  const profiles = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const me = useMemo(() => {
    const r = parseRegistry(profiles || null);
    return r.profiles.find((p) => p.id === r.active) ?? r.profiles[0];
  }, [profiles]);
  const look = me.look ?? DEFAULT_LOOK;
  const paint = useMemo(() => accentFor(look), [look]);
  const feelBox = useRef<HTMLElement>(null);
  // Coach T, 2026-12-01: every recorded workout is followed by the check-in. The makes are
  // saved first, so closing the check-in or the app loses nothing. When the check-in closes,
  // the page goes back to what the workout added.
  const workoutBox = useRef<HTMLDivElement>(null);
  const [afterWorkout, setAfterWorkout] = useState(false);
  const [feelNote, setFeelNote] = useState("");
  const closeFeel = () => {
    setAsking(false);
    setFeelNote("");
    setFeel(null);
    setWhy("");
    if (afterWorkout) {
      setAfterWorkout(false);
      window.setTimeout(() => workoutBox.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  };
  // Coach T, 2026-11-30: tapping Check in brings the faces to the top, so all 30 are on screen.
  const openFeel = () => {
    setAsking(true);
    window.setTimeout(() => feelBox.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  // a day tapped on the calendar opens at the top of the page, where the makes are
  const pickDay = (d: string) => {
    setDay(d);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Coach T, 2026-11-30: the card on this page shows the shooting badges the athlete has earned.
  // The four hardest ones show, and the count links to the rest.
  const [shotBadges, setShotBadges] = useState<Achievement[]>([]);
  useEffect(() => {
    const id = window.setTimeout(() => setShotBadges(achievements(loadProgress()).filter((a) => a.earned && (a.group === "Shooting" || a.group === "Consistency"))), 0);
    return () => window.clearTimeout(id);
  }, [raw, profiles]);
  const [fixing, setFixing] = useState<ShotCat | null>(null); // the shot whose total is being corrected
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const t = dayKey(new Date());
      setToday(t);
      setDay(t);
      setNowMs(Date.now());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // Every change is made to the record as it is saved right now, so two fast taps both count.
  const change = (fn: (now: ShotStore) => ShotStore) => {
    const done = changeShots(fn);
    if (!done.saved) setNote("This device would not save. Private browsing turns saving off, or storage is full.");
    return done;
  };

  const bump = (cat: ShotCat, by: number) => {
    const wasLocked = !threesUnlocked(store);
    let added = 0;
    const done = change((now) => {
      const next = addMakes(now, day, cat, by, Date.now());
      added = makesOn(next, day)[cat] - makesOn(now, day)[cat];
      return next;
    });
    // it used to do nothing and say nothing when the record could take no more
    if (!done.changed && done.store.entries.length >= MAX_ENTRIES) return setNote("Your record is full, so this was not added. Save a backup on My progress and tell Coach T.");
    if (!done.changed || !done.saved) return;
    setLast({ day, cat, n: added });
    setNote(wasLocked && threesUnlocked(done.store) ? "Threes unlocked. 5,000 mid-range and free throw makes. You earned the line." : "");
  };
  // Undo is a correction entry, so it travels with a backup like any other entry.
  const undo = () => {
    if (!last) return;
    change((now) => addMakes(now, last.day, last.cat, -last.n, Date.now()));
    setLast(null);
    setNote("Undone.");
  };

  if (!day) return <div className="min-h-[60vh]" aria-busy="true" />;

  const made = makesOn(store, day);
  const total = dayTotal(made);
  const all = career(store);
  const road = roadTo3(store);
  const unlocked = threesUnlocked(store);
  const run = streak(store, today);
  const best = bestDay(store);
  const goal = store.goal;
  const next = nextMilestone(all.total);
  const checkins = store.checkins[day] ?? [];
  // picked from how things stood this morning, so it holds still while makes are logged
  const focus = day === today ? suggestFocus(beforeToday(store, today), reads, today, nowMs) : null;
  const pep =
    day !== today
      ? total
        ? "Tracked. Every make counts."
        : "Fill in this day so nothing gets lost."
      : !total
        ? "Get your first make on the board today."
        : total >= goal
          ? "Goal done. Everything from here is extra work."
          : `${n(goal - total)} more to hit today's goal.`;

  const small = "min-h-[2.75rem] border border-white/25 px-3 text-base font-semibold transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-40";

  const saveCheckIn = () => {
    if (!feel) return;
    const done = change((now) => addCheckIn(now, day, feel, why, Date.now()));
    if (done.changed && done.saved) {
      setFeelNote("");
      closeFeel();
      setNote(`Checked in: ${feel}. Thanks for being real about it.`);
    } else if (!done.changed) setFeelNote(`This day already has ${MAX_CHECKINS_A_DAY} check-ins, which is the most a day holds. Remove one below to add another.`); // it used to do nothing and say nothing
  };

  const loadOld = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2_000_000) return setNote("That file is too big to be a shot tracker backup.");
    const old = fromOldTracker(await file.text().catch(() => ""));
    if (!old) return setNote("That file is not a shot tracker backup.");
    // the same file a second time changes nothing, and says so
    const done = change((now) => {
      const merged = mergeShots(now, old);
      return merged.entries.length === now.entries.length && JSON.stringify(merged.checkins) === JSON.stringify(now.checkins) ? now : merged;
    });
    if (!done.changed) return setNote("Those makes are already here.");
    if (done.saved) setNote(`Brought in ${n(career(old).total)} makes from ${new Set(old.entries.map((e) => e.day)).size} days. Nothing was counted twice.`);
  };

  return (
    // Coach T, 2026-11-30: this page wears the athlete's jersey colors and opens with their card.
    <div style={{ "--accent": paint.accent, "--accent-ink": paint.ink, "--accent-soft": `color-mix(in srgb, ${paint.accent} 14%, transparent)` } as React.CSSProperties}>
      <div className="flex items-end gap-3 border-2 bg-white px-2 pt-1 text-btc-black sm:px-4" style={{ borderColor: look.c1 }} data-testid="shots-card">
        <Link href="/player" aria-label={`My Player: ${me.name}`} className="shrink-0">
          {/* the same player as on the card: jersey, number and all */}
          <Avatar look={look} number={me.number} className="h-16 w-14 sm:h-24 sm:w-[5.5rem]" />
        </Link>
        <div className="min-w-0 flex-1 self-center">
          <div className="truncate text-sm font-semibold leading-tight">
            {me.name}
            {me.number ? <span className="mono ml-1.5 px-1 text-xs font-bold" style={{ background: look.c1, color: nearestVisible(look.c2, look.c1), outline: "1px solid rgb(0 0 0 / 0.25)" }}>#{me.number}</span> : null}
          </div>
          <h1 className="display text-2xl leading-none sm:text-4xl md:text-5xl">Makes.</h1>
        </div>
        {shotBadges.length ? (
          <Link href="/progress#badges" className="flex shrink-0 items-center gap-1 self-center" aria-label={`${shotBadges.length} shooting badges earned. See them all.`} data-testid="shots-badges">
            {[...shotBadges]
              .sort((a, b) => b.tier - a.tier)
              .slice(0, 4)
              .map((a, i) => (
                <span key={a.id} title={a.name} className={i > 1 ? "max-sm:hidden" : ""}>
                  <BadgeIcon family={FAMILY_OF[a.group]} icon={a.icon} rank={a.rank} ranks={a.ranks} bars={a.bars} level={a.level} levels={a.levels} tier={a.tier} state="earned" label={a.icon === "stack" ? `${a.target / 1000}K` : a.icon === "calendar" ? String(a.target) : ""} simple className="h-9 w-9 sm:h-12 sm:w-12" />
                </span>
              ))}
            {shotBadges.length > 4 ? <span className="mono text-xs font-bold text-btc-black/75 max-sm:hidden">+{shotBadges.length - 4}</span> : null}
          </Link>
        ) : null}
        <div className="shrink-0 self-center text-right leading-tight">
          <div className="mono text-2xl font-bold">{run}</div>
          <div className="text-xs text-btc-black/70">{run === 1 ? "day in a row" : "days in a row"}</div>
        </div>
      </div>

      {/* which day */}
      <div className="mt-2 flex items-center justify-between gap-2 border border-white/15 bg-btc-black px-2 py-0.5 sm:mt-4 sm:py-1.5">
        <button type="button" onClick={() => setDay(shiftDay(day, -1))} className="min-h-[2.75rem] min-w-[2.75rem] text-xl hover:text-[var(--accent)]" aria-label="The day before">
          ‹
        </button>
        <div className="text-center">
          <div className="text-lg font-semibold">{nice(day, today)}</div>
          {day !== today ? (
            <button type="button" onClick={() => setDay(today)} className="text-sm text-[var(--accent)] underline underline-offset-4">
              Back to today
            </button>
          ) : null}
        </div>
        <button type="button" onClick={() => setDay(shiftDay(day, 1))} disabled={day >= today} className="min-h-[2.75rem] min-w-[2.75rem] text-xl hover:text-[var(--accent)] disabled:opacity-30" aria-label="The day after">
          ›
        </button>
      </div>

      {/* the day's total and goal */}
      <div className="mt-2 border border-white/15 bg-btc-black p-3 sm:mt-3 sm:p-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <span className="display text-5xl text-[var(--accent)] sm:text-6xl" aria-live="polite">
              {n(total)}
            </span>
            <span className="label ml-2">makes</span>
          </div>
          <button type="button" onClick={undo} disabled={!last} className={small}>
            Undo{last ? ` ${last.n > 0 ? "+" : ""}${last.n}` : ""}
          </button>
        </div>
        {/* Today: where to start and why. It is part of the goal, never the whole workout. */}
        {focus ? (
          <>
            <p className="mt-1 text-base font-semibold">
              <span className="label mr-2 text-[var(--accent)]">Focus</span>
              {focusLine(focus, made[focus.cat], total, goal)}
            </p>
            <p className="mt-0.5 text-sm text-btc-white/70">Why: {focus.why}</p>
          </>
        ) : (
          <p className="mt-1 text-base font-semibold">{pep}</p>
        )}
        <div className="mt-2 h-2 bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(total, goal)} aria-label="Daily goal">
          <div className={`h-full ${total >= goal ? "bg-emerald-400" : "bg-[var(--accent)]"}`} style={{ width: `${Math.min(100, (total / goal) * 100)}%` }} />
        </div>
        <label className="mt-2 flex items-center gap-2 text-sm text-btc-white/75">
          {n(Math.min(total, goal))} of
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            value={goalText ?? String(goal)}
            onFocus={(e) => {
              setGoalText(String(goal));
              e.target.select(); // typing replaces the old number, so a goal can start with any digit
            }}
            onChange={(e) => setGoalText(e.target.value.replace(/\D/g, "").slice(0, 4))}
            onBlur={saveGoal}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            className="mono h-9 w-20 border border-white/25 bg-btc-black px-2 text-center text-base text-btc-white"
            aria-label="Daily goal"
          />
          daily goal
          <span className="ml-auto font-semibold text-btc-white">{total >= goal ? "Goal done" : `${n(goal - total)} to go`}</span>
        </label>
      </div>

      {/* the five categories */}
      <ul className="mt-2 grid gap-2 sm:mt-3 sm:grid-cols-2 lg:grid-cols-3">
        {SHOT_CATS.map((c) => {
          const locked = c.id === "three" && !unlocked;
          return (
            <li key={c.id} className={`border bg-btc-black p-3 ${locked ? "border-white/10" : "border-white/15"}`}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-base font-semibold">{c.label}</h2>
                <span className="mono text-3xl text-btc-white">{n(made[c.id])}</span>
              </div>
              {locked ? (
                <p className="mt-2 text-sm leading-snug text-btc-white/70">
                  <span className="label mr-2 text-[var(--accent)]">Locked</span>
                  {n(UNLOCK_AT - road)} more mid-range and free throw makes to unlock threes.
                </p>
              ) : (
                <>
                  {/* Coach T, 2026-11-30: makes come in bunches. Start at 5, and let me type a number. */}
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {QUICK.map((q) => (
                      <button key={q} type="button" onClick={() => bump(c.id, q)} className="min-h-[3.25rem] bg-[var(--accent)] text-lg font-semibold text-[var(--accent-ink)] transition-colors duration-150 hover:opacity-85" aria-label={`Add ${q} ${c.label}`}>
                        +{q}
                      </button>
                    ))}
                  </div>
                  {fixing === c.id ? (
                    // Typed 500 and meant 50: set the day's total for this shot to the right number.
                    <form
                      className="mt-1.5 grid grid-cols-[1fr_auto_auto] gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const want = Math.floor(Number(typed[c.id]));
                        if (typed[c.id] === "" || typed[c.id] === undefined || !Number.isFinite(want) || want < 0) return;
                        const by = Math.min(want, 5000) - made[c.id];
                        if (by !== 0) bump(c.id, by);
                        setTyped((t) => ({ ...t, [c.id]: "" }));
                        setFixing(null);
                      }}
                    >
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={5000}
                        autoFocus
                        value={typed[c.id] ?? ""}
                        onChange={(e) => setTyped((t) => ({ ...t, [c.id]: e.target.value }))}
                        aria-label={`The right total for ${c.label} on this day`}
                        className="mono min-h-[2.75rem] w-full min-w-0 border-2 border-[var(--accent)] bg-btc-black px-3 text-base text-btc-white"
                      />
                      <button type="submit" className="min-h-[2.75rem] bg-[var(--accent)] px-3 text-base font-semibold text-[var(--accent-ink)]" aria-label={`Set the ${c.label} total`}>
                        Set total
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTyped((t) => ({ ...t, [c.id]: "" }));
                          setFixing(null);
                        }}
                        className={small}
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <form
                      className="mt-1.5 grid grid-cols-[1fr_auto_auto] gap-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const amount = Math.floor(Number(typed[c.id]));
                        if (!Number.isFinite(amount) || amount < 1) return;
                        bump(c.id, Math.min(amount, 2000));
                        setTyped((t) => ({ ...t, [c.id]: "" }));
                      }}
                    >
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={2000}
                        value={typed[c.id] ?? ""}
                        onChange={(e) => setTyped((t) => ({ ...t, [c.id]: e.target.value }))}
                        placeholder="Type a number"
                        aria-label={`Type how many ${c.label} you made`}
                        className="mono min-h-[2.75rem] w-full min-w-0 border border-white/25 bg-btc-black px-3 text-base text-btc-white placeholder:text-btc-white/45"
                      />
                      <button type="submit" disabled={!(Number(typed[c.id]) >= 1)} className={small} aria-label={`Add the typed number to ${c.label}`}>
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTyped((t) => ({ ...t, [c.id]: String(made[c.id]) }));
                          setFixing(c.id);
                        }}
                        disabled={!made[c.id]}
                        className={small}
                        aria-label={`Fix the ${c.label} total`}
                      >
                        Fix
                      </button>
                    </form>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-2 min-h-[1.5rem] text-base font-semibold text-emerald-300" role="status">
        {note}
      </p>

      <Workouts
        store={store}
        day={day}
        otherDay={day === today ? "" : nice(day, today)}
        summaryRef={workoutBox}
        onRecorded={() => {
          setAfterWorkout(true);
          openFeel();
        }}
      />

      {/* how the session felt. Kept on this device. */}
      <section ref={feelBox} className={`mt-3 scroll-mt-12 border-2 border-[var(--accent)] bg-[var(--accent-soft)] ${asking ? "p-3" : "p-4"}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="display text-2xl sm:text-3xl">How do I feel?</h2>
            {/* once the faces are open, every face has to fit on one screen, so this line steps aside */}
            {asking ? null : <p className="mt-1 text-sm text-btc-white/80">Check in after your session. It stays on this device. Nobody is sent it.</p>}
          </div>
          {asking ? null : (
            <button type="button" onClick={openFeel} className="min-h-[3rem] bg-[var(--accent)] px-6 text-lg font-semibold text-[var(--accent-ink)] transition-colors duration-150 hover:opacity-85">
              Check in
            </button>
          )}
        </div>
        {asking ? (
          <div className="mt-1">
            <p className="text-base font-semibold">Pick the face that fits best. No wrong answers.</p>
            <div className="feel-grid mt-1 grid grid-cols-5 gap-x-1 gap-y-0.5 sm:grid-cols-6 md:grid-cols-10" role="radiogroup" aria-label="How I feel">
              {FEELS.map((f, i) => (
                <button key={f} type="button" role="radio" aria-checked={feel === f} onClick={() => setFeel(f)} className={`feel-face flex min-w-0 flex-col [container-type:inline-size] items-center gap-0.5 border px-0.5 py-1 ${feel === f ? "is-picked border-[var(--accent)] bg-[var(--accent-soft)]" : "border-transparent hover:border-white/30"}`} style={{ animationDelay: `${i * 18}ms` }}>
                  <Image src={`/faces/${f}.png`} alt="" width={160} height={160} sizes="64px" quality={75} className="h-12 w-12" style={{ animationDelay: `${(i % 7) * -0.45}s` }} />
                  {/* The whole word always shows. Each word is as large as its box allows, up to 12px: the
                      box is measured (cqi), so a short word is full size and only the longest ones step
                      down, and never below the size it was before. The class is what an older browser falls back to. */}
                  <span className={`whitespace-nowrap text-center leading-tight tracking-tight ${f.length > 9 ? "text-[0.58rem]" : "text-[0.68rem]"}`} style={{ fontSize: `clamp(${f.length > 9 ? "0.58rem" : "0.68rem"}, calc((100cqi + 4px) / ${(f.length * 0.585).toFixed(2)}), 0.75rem)` }}>
                    {f}
                  </span>
                </button>
              ))}
            </div>
            <label className="mt-3 block text-base font-semibold" htmlFor="why">
              {feel ? `Why ${feel}?` : "Why?"}
            </label>
            <textarea id="why" rows={2} maxLength={MAX_WHY} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="One sentence is enough." className="mt-1 w-full border border-white/25 bg-btc-black p-3 text-base text-btc-white" />
            {feelNote ? (
              <p className="mt-2 text-base font-semibold text-amber-300" role="alert" data-testid="checkin-full">
                {feelNote}
              </p>
            ) : null}
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={saveCheckIn} disabled={!feel || why.trim().length < 2} className="min-h-[2.75rem] bg-[var(--accent)] px-5 text-base font-semibold text-[var(--accent-ink)] disabled:opacity-40">
                Save check-in
              </button>
              <button
                type="button"
                onClick={closeFeel}
                className={small}
              >
                {afterWorkout ? "Not now" : "Cancel"}
              </button>
            </div>
          </div>
        ) : null}
        {checkins.length ? (
          <ul className="mt-3 space-y-2">
            {checkins.map((c) => (
              <li key={c.at} className="flex items-center gap-3 border border-white/10 p-2">
                <Image src={`/faces/${c.f}.png`} alt="" width={40} height={40} className="h-10 w-10 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-semibold capitalize">{c.f}</div>
                  <div className="break-words text-sm text-btc-white/75">{c.why}</div>
                </div>
                <button type="button" onClick={() => change((now) => removeCheckIn(now, day, c.at))} className="min-h-[2.75rem] shrink-0 px-2 text-sm text-btc-white/65 underline underline-offset-4 hover:text-[var(--accent)]" aria-label={`Remove the ${c.f} check-in`}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* the road to the three-point line, and the career numbers */}
      <section className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="border border-white/15 bg-btc-black p-4">
          <h2 className="label text-[var(--accent)]">{unlocked ? "Threes unlocked" : "Road to the three-point line"}</h2>
          <p className="mt-1 text-lg font-semibold">
            <span className="mono text-[var(--accent)]">{n(Math.min(road, UNLOCK_AT))}</span> of {n(UNLOCK_AT)} mid-range and free throw makes
          </p>
          <div className="mt-2 h-2 bg-white/10" aria-hidden="true">
            <div className="h-full bg-[var(--accent)]" style={{ width: `${Math.min(100, (road / UNLOCK_AT) * 100)}%` }} />
          </div>
          <p className="mt-2 text-sm text-btc-white/65">Layups and floaters count toward your total, not toward this.</p>
        </div>
        <div className="border border-white/15 bg-btc-black p-4">
          <h2 className="label text-[var(--accent)]">Career</h2>
          <p className="mt-1 text-lg font-semibold">
            <span className="mono text-[var(--accent)]" data-testid="career-total">{n(all.total)}</span> makes
            {next ? <span className="text-btc-white/70">. Next milestone: {n(next)}.</span> : null}
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-btc-white/80">
            {SHOT_CATS.map((c) => (
              <li key={c.id} className="flex justify-between gap-2">
                <span>{c.short}</span>
                <span className="mono">{n(all[c.id])}</span>
              </li>
            ))}
          </ul>
          {best ? (
            <p className="mt-2 text-sm text-btc-white/65">
              Best day: {n(best.makes)}, {best.day === today ? "today" : best.day === shiftDay(today, -1) ? "yesterday" : `on ${nice(best.day, today)}`}.
            </p>
          ) : null}
        </div>
      </section>

      {day ? <MakesCalendar store={store} today={today} day={day} onPick={pickDay} /> : null}
      {day ? <ShotMix store={store} today={today} /> : null}

      <section className="mt-4 text-sm text-btc-white/65">
        <p>Makes are saved on this device and are part of your backup file on My progress.</p>
        <button type="button" onClick={() => picker.current?.click()} className="relative mt-1 underline underline-offset-4 before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] hover:text-[var(--accent)]">
          Bring in makes from the old shot tracker
        </button>
        <input
          ref={picker}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Choose an old shot tracker backup file"
          onChange={(e) => {
            void loadOld(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </section>
    </div>
  );
}
