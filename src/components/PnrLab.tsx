"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CameraMode, Tap } from "@/components/Court3D";
import CourtStage, { makeStageRefs, paintPlay, sampleRoutes } from "@/components/CourtStage";
import { at as spotAt } from "@/lib/courtMath";
import { bestChoices, choices, coverages, FREEZE_AFTER, labPossession, labStage, labSteps, type ChoiceId, type Grade } from "@/lib/pnrLab";
import { CLOCK_MODES, logRead, secondsFor, stamp, type ClockModeId } from "@/lib/training";
import { useClockMode } from "@/lib/useClockMode";

// The 3D court is the advanced view. Its code only downloads when an athlete turns it on.
const Court3D = dynamic(() => import("@/components/Court3D"), {
  ssr: false,
  loading: () => <div className="grid aspect-[532/384] w-full place-items-center text-sm text-btc-white/70">Loading the 3D court...</div>,
});
// The 3D court is switched off until it looks like real basketball. Coach T's rule: pristine or not at all.
const SHOW_3D = false;
const cameras: { id: CameraMode; label: string }[] = [
  { id: "broadcast", label: "Broadcast" },
  { id: "behind", label: "Behind you" },
  { id: "eyes", label: "Your eyes" },
];
const canDo3D = () => {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
};

// The Pick and Roll Lab. You are the ballhandler. The defense shows a coverage, the play
// freezes, you choose, and the play keeps going to show what happens.

const MOVE = 1900; // ms a step takes to play
const HOLD = 600; // ms it rests before the next step
const PERIOD = MOVE + HOLD;
const KEY = "btc-pnr-lab-v1";

const gradeStyle: Record<Grade, string> = {
  Optimal: "border-emerald-400 text-emerald-300",
  Strong: "border-emerald-400/60 text-emerald-200",
  Acceptable: "border-white/40 text-btc-white",
  Risky: "border-btc-orange text-btc-orange",
  Poor: "border-red-400 text-red-300",
};
const gradeNote: Record<Grade, string> = {
  Optimal: "The best play against this coverage.",
  Strong: "A good play. There was one better.",
  Acceptable: "Safe, but it gave the advantage back.",
  Risky: "It can work, but the odds are against you.",
  Poor: "This is what the defense wanted.",
};

function shuffled(n: number): number[] {
  const list = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Saved progress lives in the browser. Reading it this way keeps the first paint on the server
// and on the phone identical, then fills in what was saved.
const noChange = () => () => {};
const readSaved = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]"; // private browsing: progress just does not save
  }
};
const parseSaved = (raw: string): string[] => {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};

type Phase = "ready" | "lead" | "frozen" | "outcome" | "done" | "late"; // late: the clock ran out before a choice
// Tapping yourself or 5 leaves one more thing to decide: how.
type Pick = "self" | "roller";
const RIM: [number, number] = [250, 413];

// One place on the court the athlete can tap. It is a real button for keyboards and screen readers too.
function Target({ at, label, on, active, tag }: { at: [number, number]; label: string; on: () => void; active?: boolean; tag?: string }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={active}
      onClick={on}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          on();
        }
      }}
      className="lab-target"
      transform={`translate(${at[0]},${at[1]})`}
    >
      {/* the tap area is bigger than the ring, so a thumb does not have to be exact */}
      <circle r="42" fill="transparent" />
      <circle className={active ? "" : "read-you"} r="23" fill={active ? "rgba(255,255,255,0.18)" : "rgba(244,148,42,0.10)"} stroke={active ? "#FFFFFF" : "#F4942A"} strokeWidth="3.5" />
      {tag ? (
        <text y="-31" textAnchor="middle" fontSize="15" fontWeight="800" fill="#F4942A" stroke="#0D1016" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
          {tag}
        </text>
      ) : null}
    </g>
  );
}

export default function PnrLab() {
  const [order, setOrder] = useState<number[]>(() => coverages.map((_, i) => i)); // shuffled when the lab starts
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [choice, setChoice] = useState<ChoiceId | null>(null);
  const saved = useSyncExternalStore(noChange, readSaved, () => "[]");
  const [earned, setEarned] = useState<string[]>([]); // solved in this visit
  const solved = useMemo(() => [...new Set([...parseSaved(saved), ...earned])], [saved, earned]);
  const [moving, setMoving] = useState(0); // the step on screen while the play is running
  const [pick, setPick] = useState<Pick | null>(null); // tapped yourself or 5, and now choosing how
  const [buttons, setButtons] = useState(false); // show every choice as a button, for anyone who would rather not tap the court
  const [view, setView] = useState<"2d" | "3d">("2d"); // 3D is for athletes who already know the reads
  const [camera, setCamera] = useState<CameraMode>("broadcast");
  const [no3D, setNo3D] = useState(false); // this device could not draw 3D

  const coverage = coverages[order[at]];
  const steps = useMemo(() => labSteps(coverage, choice ?? undefined), [coverage, choice]);
  const stage = useMemo(() => labStage(coverage, choice ?? undefined), [coverage, choice]);
  const routes = useMemo(() => sampleRoutes(stage.actors), [stage]);
  const possession = useMemo(() => labPossession(coverage, choice ?? undefined), [coverage, choice]);
  const n = steps.length;

  const [refs] = useState(makeStageRefs);
  const [mode, setMode] = useClockMode();
  const seconds = secondsFor(mode, "tap"); // null in Study mode: no clock
  const frozeAt = useRef(0); // when the play froze, to time the decision
  useEffect(() => {
    if (phase !== "frozen") return;
    frozeAt.current = stamp();
    if (seconds === null) return;
    const id = window.setTimeout(() => {
      logRead({ game: "lab", play: "pnr", read: coverage.id, concepts: ["Ball screen", coverage.concept], correct: false, timedOut: true, mode }, null);
      setPick(null);
      setPhase("late");
    }, seconds * 1000);
    return () => window.clearTimeout(id);
  }, [phase, seconds, mode, coverage]);
  const clock = useRef(0);
  const beat = useRef(0); // the same moment, in beats, for the 3D court
  const top = useRef<HTMLDivElement>(null);

  const paint = useCallback(() => {
    const k = Math.min(n - 1, Math.floor(clock.current / PERIOD));
    const u = Math.min(1, (clock.current - k * PERIOD) / MOVE);
    paintPlay(stage, refs, routes, (k + u) / n);
    beat.current = k + u;
    return k;
  }, [n, refs, routes, stage]);

  // redraw whenever the play changes (a new coverage, or a choice was made)
  useEffect(() => {
    paint();
  }, [paint, view]);

  const show3D = () => {
    if (canDo3D()) setView("3d");
    else setNo3D(true);
  };
  const failed3D = useCallback(() => {
    setView("2d");
    setNo3D(true);
  }, []);

  const playing = phase === "lead" || phase === "outcome";
  useEffect(() => {
    if (!playing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // lead: stop when the coverage has been shown. outcome: stop at the end.
    const end = (phase === "lead" ? FREEZE_AFTER - 1 : n - 1) * PERIOD + MOVE;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (last) clock.current += Math.min(now - last, 50);
      last = now;
      if (still) clock.current = end;
      if (clock.current >= end) {
        clock.current = end;
        paint();
        setPhase(phase === "lead" ? "frozen" : "done");
        return;
      }
      setMoving(paint());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, phase, n, paint]);

  const toTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const start = () => {
    setOrder(shuffled(coverages.length));
    setAt(0);
    clock.current = 0;
    setChoice(null);
    setPhase("lead");
    toTop();
  };

  const choose = (id: ChoiceId) => {
    clock.current = FREEZE_AFTER * PERIOD; // pick up right where the play froze
    setPick(null);
    setChoice(id);
    setPhase("outcome");
    logRead({ game: "lab", play: "pnr", read: coverage.id, concepts: ["Ball screen", coverage.concept], correct: coverage.outcomes[id].grade === "Optimal", timedOut: false, mode }, frozeAt.current);
    if (coverage.outcomes[id].grade === "Optimal" && !solved.includes(coverage.id)) {
      setEarned((list) => [...list, coverage.id]);
      try {
        window.localStorage.setItem(KEY, JSON.stringify([...solved, coverage.id]));
      } catch {
        // private browsing: progress just does not save
      }
    }
  };

  // back to the freeze, same coverage, to try something else
  const again = () => {
    clock.current = (FREEZE_AFTER - 1) * PERIOD + MOVE;
    setPick(null);
    setChoice(null);
    setPhase("frozen");
  };

  const next = () => {
    if (at + 1 < order.length) setAt(at + 1);
    else {
      // every coverage has been seen: reshuffle, and do not open with the one just played
      let fresh = shuffled(coverages.length);
      if (fresh[0] === order[at]) fresh = [...fresh.slice(1), fresh[0]];
      setOrder(fresh);
      setAt(0);
    }
    clock.current = 0;
    setChoice(null);
    setPhase("lead");
  };

  // which step's words to show under the court
  const step = phase === "lead" || phase === "outcome" ? Math.min(moving, n - 1) : phase === "done" ? n - 1 : FREEZE_AFTER - 1;
  const outcome = choice ? coverage.outcomes[choice] : null;
  const best = bestChoices(coverage).map((id) => choices.find((x) => x.id === id)!.label).join(", or ");
  const asking = phase === "frozen";
  // where the tap targets sit: on the players as they stand at the freeze, and on the rim
  const here = (id: string): [number, number] => spotAt(stage.actors.find((a) => a.id === id)!.path, 1);
  const targets = asking ? (
    <g>
      <Target at={RIM} label="Drive to the rim" tag="Drive" on={() => choose("drive")} />
      <Target at={here("2")} label="Pass to 2 in the corner" on={() => choose("corner")} />
      <Target at={here("4")} label="Pass to 4" on={() => choose("flash")} />
      <Target at={here("5")} label="Pass to 5" active={pick === "roller"} on={() => setPick("roller")} />
      <Target at={here("1")} label="Keep it and shoot" active={pick === "self"} on={() => setPick("self")} />
    </g>
  ) : null;
  // the same four places, for the 3D court
  const taps: Tap[] | null = asking
    ? [
        { id: "rim", label: "Drive to the rim", on: () => choose("drive") },
        { id: "2", label: "Pass to 2 in the corner", on: () => choose("corner") },
        { id: "4", label: "Pass to 4", on: () => choose("flash") },
        { id: "5", label: "Pass to 5", on: () => setPick("roller"), active: pick === "roller" },
        // through your own eyes you cannot tap yourself, so the buttons cover shooting
        ...(camera === "eyes" ? [] : [{ id: "1", label: "Keep it and shoot", on: () => setPick("self"), active: pick === "self" }]),
      ]
    : null;
  const in3D = view === "3d";
  const showButtons = buttons || (in3D && camera === "eyes");
  const pill = (on: boolean) =>
    `min-h-[2.25rem] border px-3 text-sm font-semibold transition ${on ? "border-btc-orange bg-btc-orange text-btc-black" : "border-white/25 bg-btc-black/80 text-btc-white hover:border-btc-orange hover:text-btc-orange"}`;
  const option = "border border-white/25 bg-btc-dim px-3 py-3 text-left text-[0.95rem] font-semibold leading-tight transition hover:border-btc-orange hover:text-btc-orange sm:px-4 sm:text-base";
  const main = "bg-btc-orange px-5 py-3 text-base font-semibold text-btc-black transition hover:bg-btc-white";
  const plain = "border border-white/25 px-5 py-3 text-base font-semibold transition hover:border-btc-orange hover:text-btc-orange";

  return (
    <div className="scanline border border-white/10 bg-btc-dim px-5 py-8 md:px-10 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label text-btc-orange">You have the ball</div>
          <h2 className="display mt-2 text-4xl md:text-6xl">Pick and Roll Lab.</h2>
        </div>
        <div className="mono text-sm text-btc-white/70">
          <span className="text-btc-orange">{solved.filter((id) => coverages.some((c) => c.id === id)).length}</span> of {coverages.length} coverages solved
        </div>
      </div>

      <div ref={top} className="mt-6 grid min-w-0 scroll-mt-16 gap-x-6 gap-y-3 md:scroll-mt-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-y-4">
        <div className={`board-col min-w-0 ${phase === "ready" ? "" : "is-lab"}`}>
          <figure className={`overflow-hidden border bg-[#0D1016] transition-colors ${asking ? "border-btc-orange" : "border-white/10"}`}>
            <div className="relative">
              {in3D ? (
                <Court3D possession={possession} beat={beat} mode={camera} taps={taps} onFail={failed3D} label={`3D view. Pick and roll against ${coverage.name}. ${steps.map((s) => s.say).join(" ")}`} />
              ) : (
                <CourtStage play={stage} refs={refs} you="1" over={targets} label={`Pick and roll against ${coverage.name}. ${steps.map((s) => s.say).join(" ")}`} />
              )}
              {/* the view switch sits on the court, so it never pushes the question down the page */}
              <div className={`absolute right-2 top-2 ${SHOW_3D ? "flex" : "hidden"}`} role="group" aria-label="Court view">
                <button type="button" onClick={() => setView("2d")} aria-pressed={!in3D} className={pill(!in3D)}>
                  2D
                </button>
                <button type="button" onClick={show3D} aria-pressed={in3D} className={`-ml-px ${pill(in3D)}`}>
                  3D
                </button>
              </div>
              {in3D ? (
                <div className="absolute bottom-2 left-2 flex" role="group" aria-label="Camera">
                  {cameras.map((c, i) => (
                    <button key={c.id} type="button" onClick={() => setCamera(c.id)} aria-pressed={camera === c.id} className={`${i ? "-ml-px" : ""} ${pill(camera === c.id)}`}>
                      {c.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <figcaption className="min-h-[3.5rem] border-t border-white/10 px-4 py-3 text-[0.95rem] leading-snug text-btc-white">
              {no3D && !in3D ? <span className="text-btc-orange">This device cannot show 3D, so the court stays flat. </span> : null}
              {phase === "ready" ? "You are 1. 5 is coming to set a screen for you." : asking ? "The play is frozen. Read the defense, then tap the court." : steps[step].say}
            </figcaption>
          </figure>
        </div>

        <div className={`min-w-0 ${phase === "ready" ? "order-first lg:order-none" : ""}`}>
          {phase === "ready" ? (
            <div className="border border-btc-orange/50 bg-btc-black p-5">
              <div className="label text-btc-orange">How it works</div>
              <p className="mt-2 text-base leading-relaxed text-btc-white/85">
                <span className="mono font-semibold text-btc-orange">1</span> Come off the screen and watch the defense.{" "}
                <span className="mono font-semibold text-btc-orange">2</span> The play freezes. Tap the court: yourself, the rim or a teammate.{" "}
                <span className="mono font-semibold text-btc-orange">3</span> The play keeps going and shows you what happens.
              </p>
              {SHOW_3D ? <p className="mt-3 text-sm leading-relaxed text-btc-white/70">Already know the reads? Switch the court to 3D and see it the way you see it in a game.</p> : null}
              <button type="button" onClick={start} className={`answer-pulse mt-5 w-full sm:w-auto ${main}`}>
                Start the lab <span aria-hidden="true">→</span>
              </button>
            </div>
          ) : phase === "lead" ? (
            <div className="border border-white/15 bg-btc-black p-5">
              <div className="label text-btc-orange">Watch the defense</div>
              <p className="display mt-2 text-3xl md:text-4xl">What is the big doing?</p>
              <p className="mt-2 text-btc-white/70">{seconds === null ? "The play will freeze. Then it is your decision. Take your time." : `The play will freeze. Then you have ${seconds} seconds to decide.`}</p>
              <label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-btc-white/70">
                <span className="label text-btc-orange">Clock</span>
                <select value={mode} onChange={(e) => setMode(e.target.value as ClockModeId)} className="min-h-[2.25rem] border border-white/25 bg-btc-black px-2 text-sm font-semibold text-btc-white">
                  {CLOCK_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {m.seconds === null ? " (no clock)" : ` (${m.seconds}s)`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : asking ? (
            <div className="answer-pulse border-2 border-btc-orange bg-btc-black p-4 sm:p-5">
              <div className="label text-btc-orange">Your decision</div>
              {seconds !== null ? (
                <div className="mt-2 flex items-center gap-3" role="timer" aria-label={`${seconds} seconds to decide`}>
                  <div className="h-1.5 flex-1 overflow-hidden bg-white/15">
                    <div className="read-clock h-full bg-btc-orange" style={{ animationDuration: `${seconds}s` }} />
                  </div>
                  <span className="mono text-xs text-btc-white/70">{seconds}s</span>
                </div>
              ) : null}
              {pick ? (
                <>
                  <p className="display mt-1 text-3xl md:text-4xl">{pick === "self" ? "You keep it. How?" : "Pass to 5. How?"}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(pick === "self" ? (["shoot", "floater"] as const) : (["pocket", "lob"] as const)).map((id) => (
                      <button key={id} type="button" onClick={() => choose(id)} className={option}>
                        {pick === "self" ? (id === "shoot" ? "Shoot" : "Floater") : id === "pocket" ? "Pocket pass" : "Lob"}
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => setPick(null)} className="mt-3 text-sm text-btc-white/70 underline underline-offset-4 hover:text-btc-orange">
                    Pick someone else
                  </button>
                </>
              ) : (
                <>
                  <p className="display mt-1 text-3xl md:text-4xl">Tap the court.</p>
                  <ul className="mt-3 grid gap-1.5 text-[0.95rem] leading-snug text-btc-white/85">
                    <li>
                      <span className="font-semibold text-btc-white">Yourself</span> to shoot it.
                    </li>
                    <li>
                      <span className="font-semibold text-btc-white">The rim</span> to drive.
                    </li>
                    <li>
                      <span className="font-semibold text-btc-white">5, 2 or 4</span> to pass.
                    </li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => setButtons((v) => !v)}
                    aria-expanded={buttons}
                    className="mt-3 text-sm text-btc-white/70 underline underline-offset-4 hover:text-btc-orange"
                  >
                    {buttons ? "Hide the buttons" : "Use buttons instead"}
                  </button>
                  {showButtons ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {choices.map((x) => (
                        <button key={x.id} type="button" onClick={() => choose(x.id)} className={option}>
                          {x.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          ) : phase === "late" ? (
            <div className="quiz-in border border-white/15 bg-btc-black p-4 sm:p-5">
              <span className="mono border-2 border-btc-orange px-3 py-1 text-sm font-semibold uppercase tracking-wider text-btc-orange">Out of time</span>
              <p className="mt-3 text-lg font-semibold leading-snug">The window closed. In a game the defense has recovered by now.</p>
              <p className="mt-2 text-[0.95rem] text-btc-white/75">Run it again and trust what you see. If you need longer to learn the read, set the clock to Study.</p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={again} className={`answer-pulse ${main}`}>
                  Run it again
                </button>
                <button type="button" onClick={next} className={plain}>
                  Next coverage <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          ) : phase === "outcome" ? (
            <div className="border border-white/15 bg-btc-black p-5">
              <div className="label text-btc-orange">You chose: {choices.find((x) => x.id === choice)!.label}</div>
              <p className="display mt-2 text-3xl md:text-4xl">Watch what happens.</p>
            </div>
          ) : outcome ? (
            <div className="quiz-in border border-white/15 bg-btc-black p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`mono border-2 px-3 py-1 text-sm font-semibold uppercase tracking-wider ${gradeStyle[outcome.grade]}`}>{outcome.grade}</span>
                <span className="text-sm text-btc-white/70">{gradeNote[outcome.grade]}</span>
              </div>
              <p className="mt-3 text-lg font-semibold leading-snug">{outcome.result}</p>
              {/* the way forward sits above the explanation so it is never below the fold */}
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={next} className={`${outcome.grade === "Optimal" ? "answer-pulse" : ""} ${main}`}>
                  Next coverage <span aria-hidden="true">→</span>
                </button>
                <button type="button" onClick={again} className={plain}>
                  Try a different choice
                </button>
              </div>
              <dl className="mt-4 grid gap-2 border-t border-white/10 pt-4 text-[0.95rem] leading-snug">
                <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <dt className="label pt-0.5 text-btc-orange">Coverage</dt>
                  <dd className="font-semibold">{coverage.name}</dd>
                </div>
                <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <dt className="label pt-0.5 text-btc-orange">When</dt>
                  <dd className="text-btc-white/85">{coverage.when}</dd>
                </div>
                <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <dt className="label pt-0.5 text-btc-orange">Where</dt>
                  <dd className="text-btc-white/85">{coverage.where}</dd>
                </div>
                <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <dt className="label pt-0.5 text-btc-orange">Why</dt>
                  <dd className="text-btc-white/85">{coverage.why}</dd>
                </div>
                {outcome.grade === "Optimal" ? null : (
                  <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                    <dt className="label pt-0.5 text-btc-orange">Best</dt>
                    <dd className="font-semibold">{best}</dd>
                  </div>
                )}
              </dl>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
