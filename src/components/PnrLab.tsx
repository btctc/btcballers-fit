"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import CourtStage, { makeStageRefs, paintPlay, sampleRoutes } from "@/components/CourtStage";
import { at as spotAt } from "@/lib/courtMath";
import { bestChoices, choices, coverages, FREEZE_AFTER, labStage, labSteps, type ChoiceId, type Grade } from "@/lib/pnrLab";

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

type Phase = "ready" | "lead" | "frozen" | "outcome" | "done";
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

  const coverage = coverages[order[at]];
  const steps = useMemo(() => labSteps(coverage, choice ?? undefined), [coverage, choice]);
  const stage = useMemo(() => labStage(coverage, choice ?? undefined), [coverage, choice]);
  const routes = useMemo(() => sampleRoutes(stage.actors), [stage]);
  const n = steps.length;

  const [refs] = useState(makeStageRefs);
  const clock = useRef(0);
  const top = useRef<HTMLDivElement>(null);

  const paint = useCallback(() => {
    const k = Math.min(n - 1, Math.floor(clock.current / PERIOD));
    const u = Math.min(1, (clock.current - k * PERIOD) / MOVE);
    paintPlay(stage, refs, routes, (k + u) / n);
    return k;
  }, [n, refs, routes, stage]);

  // redraw whenever the play changes (a new coverage, or a choice was made)
  useEffect(() => {
    paint();
  }, [paint]);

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
      <Target at={here("5")} label="Pass to 5" active={pick === "roller"} on={() => setPick("roller")} />
      <Target at={here("1")} label="Keep it and shoot" active={pick === "self"} on={() => setPick("self")} />
    </g>
  ) : null;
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

      <div ref={top} className="mt-6 grid min-w-0 scroll-mt-16 gap-x-6 gap-y-3 lg:scroll-mt-[5.5rem] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-y-4">
        <div className={`board-col min-w-0 ${phase === "ready" ? "" : "is-test"}`}>
          <figure className={`overflow-hidden border bg-[#0D1016] transition-colors ${asking ? "border-btc-orange" : "border-white/10"}`}>
            <CourtStage play={stage} refs={refs} you="1" over={targets} label={`Pick and roll against ${coverage.name}. ${steps.map((s) => s.say).join(" ")}`} />
            <figcaption className="min-h-[3.5rem] border-t border-white/10 px-4 py-3 text-[0.95rem] leading-snug text-btc-white">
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
              <button type="button" onClick={start} className={`answer-pulse mt-5 w-full sm:w-auto ${main}`}>
                Start the lab <span aria-hidden="true">→</span>
              </button>
            </div>
          ) : phase === "lead" ? (
            <div className="border border-white/15 bg-btc-black p-5">
              <div className="label text-btc-orange">Watch the defense</div>
              <p className="display mt-2 text-3xl md:text-4xl">What is the big doing?</p>
              <p className="mt-2 text-btc-white/70">The play will freeze. Then it is your decision.</p>
            </div>
          ) : asking ? (
            <div className="answer-pulse border-2 border-btc-orange bg-btc-black p-4 sm:p-5">
              <div className="label text-btc-orange">Your decision</div>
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
                      <span className="font-semibold text-btc-white">5 or 2</span> to pass.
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
                  {buttons ? (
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
