"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import CourtStage, { BALL_OFFSET, makeStageRefs, paintPlay, sampleRoutes, type LabelSide } from "@/components/CourtStage";
import { at, easeInOut, lerp, type Point } from "@/lib/courtMath";
import type { Read } from "@/lib/reads";

const DEVELOP_MS = 2800;
const OUTCOME_MS = 1150;

// Pick the side of a player where a name of the given width has the most open space.
function bestSide(p: Point, width: number, order: LabelSide[], obstacles: Point[]): { side: LabelSide; samples: Point[] } {
  const spots: Record<LabelSide, { ok: boolean; samples: Point[] }> = {
    right: {
      ok: p[0] + 26 + width < 508,
      samples: [0.1, 0.5, 0.9].map((f) => [p[0] + 26 + width * f, p[1]] as Point),
    },
    left: {
      ok: p[0] - 26 - width > -8,
      samples: [0.1, 0.5, 0.9].map((f) => [p[0] - 26 - width * f, p[1]] as Point),
    },
    top: {
      ok: p[1] - 34 > 112 && p[0] - width / 2 > -8 && p[0] + width / 2 < 508,
      samples: [-0.4, 0, 0.4].map((f) => [p[0] + width * f, p[1] - 30] as Point),
    },
    bottom: {
      ok: p[1] + 44 < 474 && p[0] - width / 2 > -8 && p[0] + width / 2 < 508,
      samples: [-0.4, 0, 0.4].map((f) => [p[0] + width * f, p[1] + 34] as Point),
    },
  };
  let best = order[0];
  let bestGap = -1;
  for (const side of order) {
    if (!spots[side].ok) continue;
    const gap = Math.min(
      ...spots[side].samples.flatMap((s) => obstacles.map((q) => Math.hypot(s[0] - q[0], s[1] - q[1]))),
      999
    );
    if (gap > bestGap + 4) {
      best = side;
      bestGap = gap;
    }
  }
  return { side: best, samples: spots[best].samples };
}

type Phase = "develop" | "freeze" | "outcome" | "done";

// One Film Room possession: the play runs, freezes, three arrows appear,
// the player taps one, and the court shows what happens.
// intro: the scouting note. It sits above the court on a phone and beside it on a wide screen.
export default function ReadCourt({ read, onResult, intro }: { read: Read; onResult: (right: boolean) => void; intro?: ReactNode }) {
  const [phase, setPhase] = useState<Phase>("develop");
  const [pick, setPick] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  // Looking back after the answer (Coach T, 2026-12-01): put the court back at the freeze, replay
  // the choice, or watch the best play. Every outcome is already written in the read. None of this
  // is reported or saved, so it can never change a score.
  const [back, setBack] = useState<{ mode: "freeze" } | { mode: "run"; i: number; n: number } | null>(null);
  const [busy, setBusy] = useState(false); // a look-back replay is still moving
  const refs = useRef(makeStageRefs()).current;
  const routes = useMemo(() => sampleRoutes(read.actors), [read]);
  const report = useRef(onResult);
  report.current = onResult;

  // where everyone stands at the freeze
  const ends = useMemo(
    () => Object.fromEntries(read.actors.map((a) => [a.id, at(a.path, 1)])) as Record<string, Point>,
    [read]
  );
  const holder = read.ball[read.ball.length - 1].actor;
  // the play develops, then freezes
  useEffect(() => {
    if (phase !== "develop") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paintPlay(read, refs, routes, 1);
      setPhase("freeze");
      return;
    }
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / DEVELOP_MS);
      paintPlay(read, refs, routes, t);
      if (t < 1) frame = requestAnimationFrame(tick);
      else setPhase("freeze");
    };
    paintPlay(read, refs, routes, 0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, run, read, refs, routes]);

  // Draw one choice playing out, from the freeze (u = 0) to its end (u = 1).
  const painter = useCallback(
    (i: number) => {
    const out = read.options[i].outcome;
    const moves = out.moves ?? [];
    const holderMove = moves.find((m) => m.actor === holder);
    const ballStart: Point = [ends[holder][0] + BALL_OFFSET[0], ends[holder][1] + BALL_OFFSET[1]];
    const ballPath: Point[] = [ballStart, ...(out.ballTo ?? [])];

    return (u: number) => {
      const m = easeInOut(Math.min(1, u / 0.7));
      for (const mv of moves) {
        const p = lerp(ends[mv.actor], mv.to, m);
        refs.nodes[mv.actor]?.setAttribute("transform", `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})`);
      }
      let b: Point;
      if (ballPath.length === 1) {
        // the ball stays with whoever has it
        const h = holderMove ? lerp(ends[holder], holderMove.to, m) : ends[holder];
        b = [h[0] + BALL_OFFSET[0], h[1] + BALL_OFFSET[1]];
      } else {
        const legs = ballPath.length - 1;
        const v = easeInOut(u) * legs;
        const k = Math.min(legs - 1, Math.floor(v));
        b = lerp(ballPath[k], ballPath[k + 1], v - k);
      }
      refs.ball?.setAttribute("transform", `translate(${b[0].toFixed(1)},${b[1].toFixed(1)})`);
    };
    },
    [read, ends, holder, refs]
  );

  // the choice plays out
  useEffect(() => {
    if (phase !== "outcome" || pick === null) return;
    const paint = painter(pick);

    const finish = () => {
      setPhase("done");
      report.current(pick === read.best);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(1);
      finish();
      return;
    }
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const u = Math.min(1, (now - start) / OUTCOME_MS);
      paint(u);
      if (u < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, pick, read, painter]);

  // looking back: the freeze again, or a choice played out again. Nothing is reported.
  useEffect(() => {
    if (!back) return;
    paintPlay(read, refs, routes, 1); // everyone back where they stood at the freeze
    if (back.mode === "freeze") return;
    const paint = painter(back.i);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(1);
      return;
    }
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const u = Math.min(1, (now - start) / OUTCOME_MS);
      paint(u);
      if (u < 1) frame = requestAnimationFrame(tick);
      else setBusy(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [back, read, refs, routes, painter]);
  const lookAt = (i: number) => {
    setBusy(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setBack((b) => ({ mode: "run", i, n: (b && b.mode === "run" ? b.n : 0) + 1 }));
  };
  const lookFreeze = () => {
    setBusy(false);
    setBack({ mode: "freeze" });
  };

  const choose = (i: number) => {
    if (phase !== "freeze") return;
    setPick(i);
    setPhase("outcome");
  };

  // arrows from the deciding player to each choice
  const from = ends[read.you];
  const arrows = read.options.map((opt) => {
    const target = typeof opt.to === "string" ? ends[opt.to] : opt.to;
    const dx = target[0] - from[0];
    const dy = target[1] - from[1];
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const bend = opt.bend ?? 0;
    // start at the edge of the player, stop short of the target
    const p0: Point = [from[0] + ux * 20, from[1] + uy * 20];
    const p2: Point = [target[0] - ux * (typeof opt.to === "string" ? 22 : 6), target[1] - uy * (typeof opt.to === "string" ? 22 : 6)];
    const c: Point = [(p0[0] + p2[0]) / 2 - uy * bend, (p0[1] + p2[1]) / 2 + ux * bend];
    // Coach T, 2026-11-30: a letter sits where its choice happens, so nobody has to guess which
    // arrow it belongs to. A pass or a move wears its letter at the far end, next to the player
    // or spot it goes to. A shot wears its letter on the shooter (placed below, once the other
    // letters are known), because that is where the shot is taken.
    const t = 0.92;
    const badge: Point = [(1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * c[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * c[1] + t * t * p2[1]];
    return { d: `M${p0[0].toFixed(1)},${p0[1].toFixed(1)} Q${c[0].toFixed(1)},${c[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`, badge };
  });

  // A shot's letter goes right beside the shooter, on whichever side has the most room.
  read.options.forEach((opt, i) => {
    if (!opt.shot) return;
    const taken = [...read.actors.filter((a) => a.id !== read.you).map((a) => ends[a.id]), ...arrows.filter((_, j) => j !== i).map((a) => a.badge)];
    let best: Point = [from[0] + 34, from[1]];
    let room = -1;
    for (let deg = 0; deg < 360; deg += 30) {
      const spot: Point = [from[0] + Math.cos((deg * Math.PI) / 180) * 34, from[1] + Math.sin((deg * Math.PI) / 180) * 34];
      const near = Math.min(...taken.map((q) => Math.hypot(q[0] - spot[0], q[1] - spot[1])));
      if (near > room) {
        room = near;
        best = spot;
      }
    }
    arrows[i].badge = best;
  });

  // Name labels go wherever there is the most room: clear of players, and of the arrows while they show.
  const lookingBack = back?.mode === "freeze";
  const onCourt = back?.mode === "run" ? back.i : pick; // the choice the court is showing
  const moved = (phase === "outcome" || phase === "done") && !lookingBack ? read.options[onCourt ?? 0].outcome.moves ?? [] : [];
  const spots: Record<string, Point> = { ...ends };
  for (const m of moved) spots[m.actor] = m.to;
  const others = (id: string) => read.actors.filter((a) => a.id !== id).map((a) => spots[a.id]);
  const badges = !lookingBack && (moved.length || phase === "done" || phase === "outcome") ? [] : arrows.map((a) => a.badge);
  const starLabel = bestSide(spots[read.star.actor], read.star.name.length * 9.4, ["right", "left", "top", "bottom"], [
    ...others(read.star.actor),
    ...badges,
  ]);
  const labelSide: Record<string, LabelSide> = { [read.star.actor]: starLabel.side };
  if (read.you !== read.star.actor) {
    labelSide[read.you] = bestSide(spots[read.you], 34, ["top", "bottom", "left", "right"], [
      ...others(read.you),
      ...badges,
      ...starLabel.samples,
    ]).side;
  }

  const showArrows = phase !== "develop";
  const settled = phase === "done";
  const colorOf = (i: number) => {
    if (settled && i === read.best) return "#34D399";
    if (settled && i === pick) return "#F87171";
    // Choices are sky blue: not orange like the offense, not white like the defense.
    return "#38BDF8";
  };
  const opacityOf = (i: number) => {
    if (pick === null) return 1;
    if (i === pick) return 1;
    if (settled && i === read.best) return 1;
    return 0.14;
  };
  // the result word on the court belongs to whichever choice is being shown, and waits for a replay to finish
  const out = onCourt !== null && !lookingBack && !busy ? read.options[onCourt].outcome : null;
  const outRight = onCourt === read.best;
  const showingBest = back?.mode === "run" && back.i === read.best && pick !== read.best;
  // the row above the court is short, so each button's tap area reaches a little past its edges
  const lookBtn = (on: boolean) =>
    `relative border px-2.5 py-1 text-xs font-semibold transition before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] ${on ? "border-emerald-400 text-emerald-300" : "border-white/25 text-btc-white/80 hover:border-btc-orange hover:text-btc-orange"}`;

  return (
    // on a wide screen the choices sit beside the court, so nobody scrolls to answer
    <div className="lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-6 lg:gap-y-3">
      {intro ? <div className="lg:col-start-2 lg:row-start-1">{intro}</div> : null}
      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
      <div className="mb-1.5 flex h-7 items-center justify-between sm:mb-2 sm:h-8">
        {phase === "develop" ? (
          <span className="label">Watch the play</span>
        ) : (
          <span
            className={`${settled ? "max-sm:hidden " : ""}px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] ${
              phase === "freeze" ? "quiz-pop bg-btc-orange text-btc-black" : "bg-white/10 text-btc-white/60"
            }`}
          >
            Freeze
          </span>
        )}
        {phase === "freeze" ? (
          <button
            type="button"
            onClick={() => {
              setRun((n) => n + 1);
              setPhase("develop");
            }}
            className="border border-white/25 px-3 py-1 text-xs font-semibold text-btc-white/80 transition hover:border-btc-orange hover:text-btc-orange"
          >
            Replay
          </button>
        ) : null}
        {/* Look back at it on the court. Watching never changes a score and is never saved.
            The words are short on a phone so all three fit above the court. */}
        {settled && pick !== null ? (
          <div className="flex items-center gap-1.5 max-sm:w-full max-sm:justify-between" role="group" aria-label="See it on the court">
            <button type="button" onClick={lookFreeze} aria-pressed={lookingBack} aria-label="What the defense showed" className={lookBtn(lookingBack)}>
              <span className="sm:hidden">The defense</span>
              <span className="max-sm:hidden">What the defense showed</span>
            </button>
            <button type="button" onClick={() => lookAt(pick)} aria-label="Replay my choice" className={lookBtn(false)}>
              <span className="sm:hidden">My choice</span>
              <span className="max-sm:hidden">Replay my choice</span>
            </button>
            {pick !== read.best ? (
              <button type="button" onClick={() => lookAt(read.best)} aria-pressed={showingBest} aria-label="Show the best play" className={lookBtn(showingBest)}>
                <span className="sm:hidden">Best play</span>
                <span className="max-sm:hidden">Show the best play</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="read-fit relative overflow-hidden border border-white/10 bg-[#0D1016]">
        <CourtStage
          play={read}
          refs={refs}
          label={`${read.action}. ${read.star.role}: ${read.star.name}. ${read.ask}`}
          names={{ [read.star.actor]: read.star.name }}
          you={read.you}
          labelSide={labelSide}
          under={
            showArrows ? (
              <g aria-hidden="true">
                {arrows.map((a, i) => (
                  <path
                    key={`${run}-${i}`}
                    d={a.d}
                    pathLength={1}
                    className="read-draw"
                    fill="none"
                    stroke={colorOf(i)}
                    strokeWidth={pick === i || (settled && i === read.best) ? 5 : 3.5}
                    strokeLinecap="round"
                    strokeDasharray="1"
                    style={{ animationDelay: `${0.12 + i * 0.14}s`, opacity: opacityOf(i), transition: "opacity 0.3s, stroke 0.3s" }}
                  />
                ))}
              </g>
            ) : null
          }
          over={
            <>
              {showArrows ? (
                <g>
                  {arrows.map((a, i) => (
                    <g
                      key={`${run}-${i}`}
                      className="read-badge"
                      onClick={() => choose(i)}
                      style={{
                        animationDelay: `${0.3 + i * 0.14}s`,
                        cursor: phase === "freeze" ? "pointer" : "default",
                        opacity: opacityOf(i),
                        transition: "opacity 0.3s",
                      }}
                    >
                      {/* generous tap target along the whole arrow */}
                      <path d={a.d} fill="none" stroke="transparent" strokeWidth="34" strokeLinecap="round" />
                      <circle cx={a.badge[0]} cy={a.badge[1]} r="26" fill="transparent" />
                      <circle cx={a.badge[0]} cy={a.badge[1]} r="16" fill={colorOf(i)} stroke="#0D1016" strokeWidth="3" />
                      <text x={a.badge[0]} y={a.badge[1] + 6} textAnchor="middle" fontSize="17" fontWeight="800" fill="#0D1016">
                        {"ABC"[i]}
                      </text>
                    </g>
                  ))}
                </g>
              ) : null}
              {settled && out ? (
                <g key={back?.mode === "run" ? `${back.i}-${back.n}` : "first"} className="read-result" aria-hidden="true">
                  <circle cx={out.at[0]} cy={out.at[1]} r="30" fill="none" stroke={outRight ? "#34D399" : "#F87171"} strokeWidth="3" className="read-ring" />
                  <text
                    x={Math.min(Math.max(out.at[0], out.text.length * 6.3 - 8), 508 - out.text.length * 6.3)}
                    y={out.at[1] - 40}
                    textAnchor="middle"
                    fontSize="22"
                    fontWeight="800"
                    fill={outRight ? "#34D399" : "#F87171"}
                    stroke="#0D1016"
                    strokeWidth="6"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    {out.text}
                  </text>
                </g>
              ) : null}
            </>
          }
        />
      </div>
      </div>

      {/* on a phone the three choices sit side by side, so the court keeps its height */}
      <div className="mt-2 sm:mt-3 lg:col-start-2 lg:row-start-2 lg:mt-0">
      <div className="grid grid-cols-3 content-start gap-2 sm:grid-cols-1">
        {read.options.map((opt, i) => {
          const state = settled
            ? i === read.best
              ? "border-emerald-400 bg-emerald-400/10 text-btc-white"
              : i === pick
                ? "border-red-400/80 bg-red-400/10 text-btc-white/80"
                : "border-white/10 text-btc-white/35"
            : pick === i
              ? "border-btc-orange bg-btc-orange/15"
              : phase === "freeze"
                ? "border-white/20 bg-btc-black hover:border-btc-orange"
                : "border-white/10 bg-btc-black text-btc-white/40";
          return (
            <button
              key={opt.label}
              type="button"
              disabled={phase !== "freeze"}
              onClick={() => choose(i)}
              className={`flex min-h-[3.25rem] flex-col items-center gap-1.5 border px-1.5 py-2 text-center text-[0.82rem] font-semibold leading-tight transition-colors sm:flex-row sm:gap-3 sm:px-4 sm:text-left sm:text-base sm:leading-snug ${state}`}
            >
              {/* letters, never numbers: a number on the court means a player */}
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-btc-black" style={{ background: "#38BDF8" }}>
                {"ABC"[i]}
              </span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>
      {/* what the court is showing now. Read out on every screen, written out where there is room beside the court */}
      {settled && pick !== null ? (
        <p className="sr-only lg:not-sr-only lg:mt-3 lg:text-sm lg:text-btc-white/70" aria-live="polite">
          {lookingBack
            ? "On the court: the freeze."
            : back?.mode === "run" && back.i !== pick
              ? `On the court: the best play, ${read.options[back.i].label}. Watching it does not change your score.`
              : "On the court: your choice."}
        </p>
      ) : null}
      </div>
    </div>
  );
}
