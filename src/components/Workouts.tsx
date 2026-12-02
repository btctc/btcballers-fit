"use client";

import Image from "next/image";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Avatar from "@/components/Avatar";
import ShareButton from "@/components/ShareSheet";
import CourtStage, { BALL_OFFSET, makeStageRefs, paintPlay, sampleRoutes } from "@/components/CourtStage";
import SessionDone, { DonePanel } from "@/components/SessionDone";
import { achievements } from "@/lib/achievements";
import { DEFAULT_LOOK, onProfileChange, parseRegistry, profilesRaw, type Look } from "@/lib/device";
import { at, lerp, type Point, type Stop } from "@/lib/courtMath";
import { loadProgress } from "@/lib/backup";
import { career, dayTotal, makesOn, roadTo3, SHOT_CATS, threesUnlocked, UNLOCK_AT, type ShotCat, type ShotStore } from "@/lib/shots";
import { completeWorkout, JUST_NOW_MS, lastDone, makesOf, markWorkout, hasThrees, newDoneId, partialWorkout, RIM, saveWorkout, sum, timesDone, totalOf, undoWorkout, WORKOUTS, type Clip, type Mode, type Volume, type Workout } from "@/lib/workouts";

// Suggested shooting workouts, inside Shots (Coach T, 2026-12-01).
//
// The athlete picks one, reads it, puts the phone down and shoots. When they come back there is
// one button. It adds the workout's makes to the same record Quick Track uses. Nothing here has
// to be started, stepped through or timed.

const n = (x: number) => x.toLocaleString("en-US");
const CLIP_MS = 2600; // one rep
const HOLD_MS = 500; // a beat on the made shot before the next rep
const FLIGHT = 0.22; // share of a rep the shot is in the air

// Where the ball is during one rep: with the shooter, out in front on a pass to yourself, or on
// its way to the rim.
function ballAt(c: Clip, t: number): Point {
  if (t >= c.shot) return lerp(at(c.path, c.shot), RIM, Math.min(1, (t - c.shot) / FLIGHT));
  const me = (): Point => {
    const p = at(c.path, t);
    return [p[0] + BALL_OFFSET[0], p[1] + BALL_OFFSET[1]];
  };
  const toss = c.toss;
  if (toss && t >= toss.at && t < toss.catch) return t >= toss.land ? toss.to : lerp(at(c.path, toss.at), toss.to, (t - toss.at) / (toss.land - toss.at));
  const them = c.passer;
  if (them) {
    const held: Point = [them[0] + BALL_OFFSET[0], them[1] + BALL_OFFSET[1]];
    if (c.pass && t >= c.pass.land) return me();
    if (c.pass && t >= c.pass.at) return lerp(held, me(), (t - c.pass.at) / (c.pass.land - c.pass.at)); // thrown to where the shooter is going
    if (c.give) return t < c.give.at ? me() : t < c.give.land ? lerp(me(), held, (t - c.give.at) / (c.give.land - c.give.at)) : held;
    if (c.pass) return held;
  }
  return me();
}

// The workout on the court, moving. Coach T, 2026-12-02: the court stays clear. It shows one
// action at a time and nothing else, so there is never a crowd of numbers to sort out.
//   only   the one part to show, over and over (both sides of the floor when it has two).
//          Without it, every part plays in order: that is the small picture on a card.
//   deep   the three-point version of a workout that has one.
// Drawn on the same court and with the same player, ball and path the plays use. With motion
// turned off it holds still on the first rep.
//   look   the athlete's own player. The shooter is drawn as their face, not as a numbered circle,
//          so nobody reads the number as a position (Coach T, 2026-12-02).
function WorkoutCourt({ w, deep = false, only, look }: { w: Workout; deep?: boolean; only?: number; look?: Look }) {
  const clip = useId();
  const [refs] = useState(makeStageRefs);
  const reps = useMemo(() => w.stages.flatMap((s, part) => (only === undefined || only === part ? (deep && s.three ? s.three.clips : s.clips).map((clip) => ({ part, clip })) : [])), [w, deep, only]);
  const [k, setK] = useState(0); // counts up for ever, so a part with a single rep still plays again
  const rep = reps[k % reps.length];
  const play = useMemo(() => {
    const me = "me";
    const them = rep.clip.passer;
    return {
      // the rebounder is drawn like a teammate, with a P
      actors: [{ id: me, team: "offense" as const, path: rep.clip.path }, ...(them ? [{ id: "P", team: "offense" as const, path: [[them[0], them[1], 0], [them[0], them[1], 1]] as Stop[] }] : [])],
      ball: [{ until: 1, actor: me }],
      ...(rep.clip.sets !== undefined ? { screens: [{ t: rep.clip.sets, actor: me }] } : {}),
    };
  }, [rep]);
  const clipMs = rep.clip.ms ?? CLIP_MS;
  const routes = useMemo(() => sampleRoutes(play.actors), [play]);

  useEffect(() => {
    const svg = refs.svg;
    if (!svg) return;
    const paint = (t: number) => {
      paintPlay(play, refs, routes, t);
      const b = ballAt(rep.clip, t);
      refs.ball?.setAttribute("transform", `translate(${b[0].toFixed(1)},${b[1].toFixed(1)})`);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return paint(0);
    let frame = 0;
    let last = 0;
    let clock = 0;
    let visible = false;
    const tick = (now: number) => {
      if (last) clock += Math.min(now - last, 50);
      last = now;
      paint(Math.min(1, clock / clipMs));
      if (clock >= clipMs + HOLD_MS) return setK((n) => n + 1);
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame || !visible || document.hidden) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const inView = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    inView.observe(svg);
    document.addEventListener("visibilitychange", onVisibility);
    paint(0);
    return () => {
      stop();
      inView.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [play, routes, refs, rep, k, clipMs]);

  return (
    <div data-testid="workout-court" data-part={rep.part + 1} data-rep={k}>
      <CourtStage
        play={play}
        refs={refs}
        faces={{
          me: (
            <g data-testid="workout-shooter">
              <clipPath id={clip}>
                <circle r="19" />
              </clipPath>
              <circle r="21" fill="#FFFFFF" stroke="#0A0A0A" strokeWidth="2" />
              <g clipPath={`url(#${clip})`}>
                <Avatar look={look} number="" face box={{ x: -20, y: -19, size: 40 }} />
              </g>
              <circle r="20" fill="none" stroke={(look ?? DEFAULT_LOOK).c1} strokeWidth="3" />
            </g>
          ),
        }}
        label={`${w.name}: ${w.stages[rep.part].name}. ${w.stages[rep.part].say}`}
        under={
          <g>
            {/* a screen the shooter comes off: a short bar, the way a coach draws it */}
            {rep.clip.screen ? (
              <g transform={`translate(${rep.clip.screen.at[0]} ${rep.clip.screen.at[1]}) rotate(${rep.clip.screen.turn})`} data-testid="workout-screen">
                <path d="M-17 0H17" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" />
              </g>
            ) : null}
          </g>
        }
      />
    </div>
  );
}

// A workout's name. BTC Ballers 150 is drawn as the logo and an orange 150 (Coach T, 2026-12-01).
function WorkoutName({ w, big = false }: { w: Workout; big?: boolean }) {
  if (!w.logo) return <>{w.name}</>;
  return (
    <span className="inline-flex items-center gap-2 align-middle">
      <Image src="/logo.png" alt="BTC Ballers" width={140} height={56} className={`h-auto ${big ? "w-28 sm:w-36" : "w-24"}`} />
      <span className="text-btc-orange">{w.logo}</span>
    </span>
  );
}

type Result = { id: string; w: Workout; vol: Volume; kind: "full" | "partial" | "marked"; makes: number; day: string; fresh: string[]; undone?: boolean };

// `otherDay` is how to say the day being written to when it is not today ("Yesterday", "Mon, Nov 30").
export default function Workouts({ store, day, otherDay = "", onRecorded, summaryRef }: { store: ShotStore; day: string; otherDay?: string; onRecorded: () => void; summaryRef: React.RefObject<HTMLDivElement | null> }) {
  const who = useSyncExternalStore(onProfileChange, profilesRaw, () => "");
  const look = useMemo(() => {
    const reg = parseRegistry(who || null);
    return (reg.profiles.find((p) => p.id === reg.active) ?? reg.profiles[0])?.look ?? DEFAULT_LOOK;
  }, [who]);
  const [mode, setMode] = useState<Mode>("solo");
  const [vol, setVol] = useState<Volume>("full");
  const [wantDeep, setWantDeep] = useState(false); // the three-point version, once the line is earned
  const [openId, setOpenId] = useState<string | null>(null);
  // One id per time the workout screen is opened. Every tap on that screen saves under the same
  // id, so a double tap can only ever save one workout.
  const [doneId, setDoneId] = useState("");
  const [armed, setArmed] = useState(false);
  const [armedMark, setArmedMark] = useState(false); // the same question, for "already tracked"
  const [undoNote, setUndoNote] = useState("");
  const [part, setPart] = useState<Partial<Record<ShotCat, string>> | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [note, setNote] = useState("");
  // The one action the court is showing. Tap an action to pick it. On a phone the court stays
  // at the top while the list scrolls under it, and the action in the middle of the screen plays.
  const [showing, setShowing] = useState(0);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const tapped = useRef(0);
  const pick = (part: number) => {
    tapped.current = Date.now(); // the page may still be settling from the scroll that brought the row into reach
    setShowing(part);
  };
  const list = useMemo(() => WORKOUTS.filter((w) => w.mode === mode), [mode]);
  const w = WORKOUTS.find((x) => x.id === openId) ?? null;

  const open = (id: string) => {
    setOpenId(id);
    setArmedMark(false);
    setUndoNote("");
    pick(0);
    setDoneId(newDoneId(Date.now()));
    setArmed(false);
    setPart(null);
    setNote("");
    setResult(null);
  };
  const close = () => {
    setOpenId(null);
    setPart(null);
    setNote("");
  };

  const record = (kind: Result["kind"], change: (now: ShotStore) => ShotStore) => {
    if (!w || !doneId) return;
    const before = new Set(achievements(loadProgress()).filter((a) => a.earned).map((a) => `${a.id}:${a.level ?? 0}`));
    const saved = saveWorkout(change, doneId);
    if (!saved.ok) {
      setNote(kind === "partial" ? "Nothing was added. Type the makes you finished. If you did, that day may be at its limit." : "This workout could not be added in full, so nothing was added. That day may be at its limit, or this device is not saving.");
      return;
    }
    const mine = (saved.store.workouts ?? []).find((x) => x.id === doneId);
    const fresh = achievements(loadProgress()).filter((a) => a.earned && !before.has(`${a.id}:${a.level ?? 0}`)).map((a) => (a.level ? `${a.name}, Level ${a.level}` : a.name));
    setResult({ id: doneId, w, vol, kind, makes: mine?.makes ?? 0, day, fresh });
    setOpenId(null);
    setPart(null);
    setNote("");
    onRecorded();
  };
  const complete = () => {
    if (!w) return;
    const now = Date.now();
    const last = lastDone(store, w.id, vol);
    // the same workout finished a few minutes ago is asked about once, so a stray tap after a
    // refresh is not a second workout, and a real second workout is one more tap
    if (last && now - last.at < JUST_NOW_MS && !armed) return setArmed(true);
    record("full", (s) => completeWorkout(s, w, vol, doneId, day, now, wantDeep && hasThrees(w) && threesUnlocked(s)));
  };
  // "Already tracked" counts as a completed workout too, so it gets the same question
  const mark = () => {
    if (!w) return;
    const now = Date.now();
    const last = lastDone(store, w.id, vol);
    if (last && now - last.at < JUST_NOW_MS && !armedMark) return setArmedMark(true);
    record("marked", (s) => markWorkout(s, w, vol, doneId, day, now, wantDeep && hasThrees(w) && threesUnlocked(s)));
  };
  const undo = () => {
    if (!result || result.undone) return;
    const done = saveWorkout((s) => undoWorkout(s, result.id, Date.now()), result.id);
    // taken back only when every one of its makes really came off
    if (done.ok && done.store.workouts?.find((x) => x.id === result.id)?.undone) {
      setUndoNote("");
      setResult({ ...result, undone: true });
    } else setUndoNote("This could not be taken back, so nothing changed. That day's makes were changed after the workout, or this device is not saving. Use Fix on the shot totals to correct them.");
  };

  // Coach T, 2026-12-02: scrolling has to be smooth. Nothing on the page changes size when the
  // action changes, and the action only changes once the next one is well inside the reading
  // line, so it cannot flip back and forth between two actions.
  const courtBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!openId) return;
    let frame = 0;
    const choose = () => {
      frame = 0;
      if (Date.now() - tapped.current < 700) return; // a tap wins while the page settles
      const court = courtBox.current?.getBoundingClientRect();
      const list = rows.current.filter((r): r is HTMLLIElement => !!r).map((r) => r.getBoundingClientRect());
      if (!court || !list.length) return;
      // the reading line: just under the court on a phone, a little down the screen when the list sits beside it
      const beside = list[0].left >= court.right - 4;
      const line = beside ? Math.max(court.top + 40, window.innerHeight * 0.3) : court.bottom + 56;
      const EDGE = 14;
      let at = list.findIndex((r) => line >= r.top + EDGE && line <= r.bottom - EDGE);
      if (at < 0 && line < list[0].top + EDGE) at = 0;
      if (at < 0 && line > list[list.length - 1].bottom - EDGE) at = list.length - 1;
      if (at >= 0) setShowing(at);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(choose);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [openId]);

  const pill = (on: boolean) => `min-h-[2.75rem] border px-4 text-base font-semibold transition-colors duration-150 ${on ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]" : "border-white/25 hover:border-[var(--accent)] hover:text-[var(--accent)]"}`;
  const plain = "min-h-[2.75rem] border border-white/25 px-4 text-base font-semibold transition-colors duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)]";

  // ---- after a workout is saved: what it added, from the saved record ----
  if (result) {
    const made = makesOn(store, result.day);
    const road = roadTo3(store);
    return (
      <section ref={summaryRef} className="mt-4 scroll-mt-14 border-2 border-[var(--accent)] bg-btc-black p-4 text-center" data-testid="workout-done" aria-live="polite">
        <SessionDone
          label="Shooting workout"
          title={result.undone ? `${result.w.name} taken back.` : result.kind === "partial" ? `Part of ${result.w.name}.` : `${result.w.name} completed.`}
          note={
            result.undone
              ? "The makes it added are off your record."
              : result.kind === "marked"
                ? "Counted as completed. No makes were added, because you had already tracked them."
                : `${n(result.makes)} makes added to your record.${result.kind === "partial" ? " A part of a workout does not count as a completed workout." : result.vol === "half" ? " Half volume adds the makes. Only full volume counts toward the workout's badge." : ""}`
          }
          tiles={[
            { k: "This day", v: n(dayTotal(made)) },
            { k: "To goal", v: n(Math.max(0, store.goal - dayTotal(made))) },
            { k: "Career", v: n(career(store).total) },
          ]}
          actions={
            <>
              {result.undone ? null : (
                <button type="button" onClick={undo} className={plain} data-testid="workout-undo">
                  Undo
                </button>
              )}
              <button type="button" onClick={() => setResult(null)} className={pill(true)}>
                Done
              </button>
            </>
          }
        >
          {!result.undone && result.fresh.length ? (
            <DonePanel title="New badges">
              <ul className="mt-2 text-base font-semibold">
                {result.fresh.map((b) => (
                  <li key={b} className="mt-1 flex items-center justify-between gap-3">
                    <span>{b}</span>
                    {/* Coach T, 2026-12-02: share it in the moment. A quiet button, never a pop-up. */}
                    <ShareButton what={{ kind: "badge", name: b }} className="min-h-[2.75rem] shrink-0 border border-white/30 px-4 text-sm font-semibold transition-colors duration-150 hover:border-btc-orange hover:text-btc-orange">
                      Share<span className="sr-only"> {b}</span>
                    </ShareButton>
                  </li>
                ))}
              </ul>
            </DonePanel>
          ) : null}
          {!result.undone && result.vol === "full" && result.kind !== "partial" ? (
            <DonePanel title={result.w.name} right={`${n(timesDone(store, result.w.id))} completed`} />
          ) : null}
          {undoNote ? (
            <p className="mx-auto mt-4 max-w-md text-base font-semibold text-amber-300" role="alert" data-testid="workout-undo-failed">
              {undoNote}
            </p>
          ) : null}
          <DonePanel title="Road to threes" right={threesUnlocked(store) ? "Unlocked" : `${n(Math.min(road, UNLOCK_AT))} / ${n(UNLOCK_AT)}`} />
        </SessionDone>
      </section>
    );
  }

  // ---- one workout, open: read it, put the phone down, come back and tap once ----
  if (w) {
    const deep = wantDeep && hasThrees(w) && threesUnlocked(store);
    const by = makesOf(w, vol, deep);
    const total = totalOf(w, vol);
    return (
      <section className="mt-4 scroll-mt-14 border-2 border-[var(--accent)] bg-btc-black p-4" data-testid="workout-open" aria-labelledby="workout-name">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="label text-[var(--accent)]">{w.mode === "solo" ? "Solo workout" : "With a rebounder"}</div>
            <h2 id="workout-name" className="display text-3xl sm:text-4xl">
              <WorkoutName w={w} big />
            </h2>
          </div>
          <button type="button" onClick={close} className={plain}>
            Back
          </button>
        </div>
        <p className="mt-2 text-base text-btc-white/85">{w.intro}</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="How much">
          {(["full", "half"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={vol === v} onClick={() => { setVol(v); setArmed(false); setPart(null); }} className={pill(vol === v)}>
              {v === "full" ? "Full" : "Half"} · {n(totalOf(w, v))} makes
            </button>
          ))}
        </div>
        {hasThrees(w) ? (
          <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Which shot">
            <button type="button" aria-pressed={!deep} onClick={() => { setWantDeep(false); setPart(null); }} className={pill(!deep)}>
              Mid-range
            </button>
            <button type="button" aria-pressed={deep} disabled={!threesUnlocked(store)} onClick={() => { setWantDeep(true); setPart(null); }} className={`${pill(deep)} disabled:opacity-40`}>
              Threes
            </button>
            {threesUnlocked(store) ? null : <span className="text-sm text-btc-white/75">Threes open when you have Earned the Line.</span>}
          </div>
        ) : null}
        <p className="mt-3 text-sm text-btc-white/70">Scroll the list or tap an action to watch it.</p>
        <div className="mt-1 grid gap-4 md:grid-cols-2">
          {/* on a phone the court stays put under the app bar while the actions scroll past */}
          <div ref={courtBox} className="sticky top-[calc(3.0625rem+env(safe-area-inset-top,0px))] z-10 mx-auto w-full max-w-md self-start bg-btc-black pb-1 md:top-16">
            {/* one line, always the same height, so the page never jumps when the action changes */}
            <div className="h-7 truncate text-base font-semibold leading-7" data-testid="workout-showing">
              {showing + 1}. {w.stages[showing].name}
            </div>
            <WorkoutCourt key={`${w.id}-${deep}-${showing}`} w={w} deep={deep} only={showing} look={look} />
          </div>
          <ol className="grid content-start gap-2">
            {w.stages.map((s, i) => (
              <li
                key={s.id}
                ref={(el) => {
                  rows.current[i] = el;
                }}
                aria-current={i === showing ? "step" : undefined}
              >
                <button type="button" onClick={() => pick(i)} className={`flex w-full items-start gap-3 border p-3 text-left transition-colors duration-200 ${i === showing ? "border-[var(--accent)]" : "border-white/15"}`} aria-label={`Show part ${i + 1}: ${s.name}, ${s[vol]} makes`} data-testid={`workout-part-${i + 1}`}>
                  <span className="mono flex h-8 w-8 shrink-0 items-center justify-center bg-[var(--accent)] text-base font-bold text-[var(--accent-ink)]">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-base font-semibold">{s.name}</span>
                      <span className="mono shrink-0 text-lg">{n(s[vol])} makes</span>
                    </span>
                    <span className="block text-sm text-btc-white/80">{vol === "half" && s.sayHalf ? s.sayHalf : s.say}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <p className="mt-3 text-sm text-btc-white/75">
          This adds to your record: {SHOT_CATS.filter((c) => by[c.id]).map((c) => `${n(by[c.id])} ${c.short.toLowerCase()}`).join(", ")}.
        </p>

        <button type="button" onClick={complete} className="mt-3 min-h-[4rem] w-full bg-[var(--accent)] px-4 text-xl font-bold text-[var(--accent-ink)] transition-opacity duration-150 hover:opacity-85" data-testid="workout-complete">
          {armed ? `Yes, I did it again · +${n(total)} Makes` : `Complete Workout · +${n(total)} Makes`}
        </button>
        {armed ? <p className="mt-1 text-sm text-btc-white/85">You finished this one a few minutes ago. Tap again only if you did the whole workout a second time.</p> : null}
        {/* writing to a day that is not today is said out loud, right at the button */}
        {otherDay ? (
          <p className="mt-2 border border-amber-300/60 p-2 text-base font-semibold text-amber-300" data-testid="workout-day">
            This goes on {otherDay}, not today.
          </p>
        ) : null}
        <p className="mt-2 min-h-[1.25rem] text-base font-semibold text-amber-300" role="status">
          {note}
        </p>

        {part ? (
          <form
            className="mt-1 border border-white/15 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              const made = Object.fromEntries(SHOT_CATS.map((c) => [c.id, Number(part[c.id] ?? 0)])) as Record<ShotCat, number>;
              record("partial", (s) => partialWorkout(s, w, vol, made, doneId, day, Date.now(), deep));
            }}
            data-testid="workout-part"
          >
            <h3 className="text-base font-semibold">How many did you make?</h3>
            <p className="text-sm text-btc-white/75">Only the makes you finished. They go on your record. A part of a workout is not counted as a completed workout.</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {SHOT_CATS.filter((c) => by[c.id]).map((c) => (
                <label key={c.id} className="flex items-center justify-between gap-3 text-base">
                  <span>
                    {c.short} <span className="text-btc-white/65">of {n(by[c.id])}</span>
                  </span>
                  <input type="number" inputMode="numeric" min={0} max={by[c.id]} value={part[c.id] ?? ""} onChange={(e) => setPart({ ...part, [c.id]: e.target.value })} className="mono h-11 w-24 border border-white/25 bg-btc-black px-2 text-right text-lg text-btc-white" aria-label={`${c.label} made, of ${by[c.id]}`} />
                </label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="submit" className={pill(true)} disabled={!sum(Object.fromEntries(SHOT_CATS.map((c) => [c.id, Math.max(0, Math.floor(Number(part[c.id] ?? 0)))])))}>
                Add these makes
              </button>
              <button type="button" onClick={() => setPart(null)} className={plain}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-1 flex flex-col items-start gap-1">
            <button type="button" onClick={() => setPart({})} className="min-h-[2.75rem] text-left text-base text-btc-white/85 underline underline-offset-4 hover:text-[var(--accent)]">
              Completed part of the workout?
            </button>
            <button type="button" onClick={mark} className="min-h-[2.75rem] text-left text-base text-btc-white/85 underline underline-offset-4 hover:text-[var(--accent)]" data-testid="workout-mark">
              {armedMark ? "You finished this one a few minutes ago. Tap again only if you did the whole workout a second time." : "Already tracked these makes? Mark it complete without adding them."}
            </button>
          </div>
        )}
      </section>
    );
  }

  // ---- the cards ----
  return (
    <section className="mt-4 border border-white/15 bg-btc-black p-4" data-testid="workouts" aria-labelledby="workouts-title">
      <h2 id="workouts-title" className="display text-2xl sm:text-3xl">
        Suggested shooting workouts
      </h2>
      <p className="mt-1 text-sm text-btc-white/80">Pick one, read it, then put the phone down and shoot. One tap when you are done adds the makes.</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Who is shooting">
        <button type="button" aria-pressed={mode === "solo"} onClick={() => setMode("solo")} className={pill(mode === "solo")}>
          Solo
        </button>
        <button type="button" aria-pressed={mode === "rebounder"} onClick={() => setMode("rebounder")} className={pill(mode === "rebounder")}>
          With rebounder
        </button>
      </div>
      {list.length ? (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {list.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => open(x.id)} className="flex h-full w-full items-center gap-3 border border-white/20 p-3 text-left transition-colors duration-150 hover:border-[var(--accent)]" data-testid={`workout-card-${x.id}`}>
                <span className="block w-24 shrink-0 sm:w-28" aria-hidden="true">
                  <WorkoutCourt w={x} look={look} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="display block text-2xl leading-tight"><WorkoutName w={x} /></span>
                  <span className="mono block text-lg text-[var(--accent)]">{n(totalOf(x, "full"))} makes</span>
                  <span className="block text-sm text-btc-white/85">{x.focus}</span>
                  <span className="block text-sm text-btc-white/65">You need: {x.gear.toLowerCase()}</span>
                  {timesDone(store, x.id) ? <span className="mt-1 block text-sm text-btc-white/85">Completed {n(timesDone(store, x.id))} {timesDone(store, x.id) === 1 ? "time" : "times"}</span> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 border border-white/15 p-3 text-base text-btc-white/80">Nothing here yet.</p>
      )}
    </section>
  );
}
