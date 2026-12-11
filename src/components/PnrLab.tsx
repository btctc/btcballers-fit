"use client";

import GameBar from "@/components/GameBar";
import OpenMark from "@/components/OpenMark";
import SessionDone, { DonePanel } from "@/components/SessionDone";
import { GameTitle, HowTo } from "@/components/GameIntro";
import ShotClock from "@/components/ShotClock";
import dynamic from "next/dynamic";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CameraMode, Tap } from "@/components/Court3D";
import CourtFace from "@/components/CourtFace";
import CourtStage, { ballAt, makeStageRefs, OffenseRouteKey, paintPlay, paintShot, sampleRoutes } from "@/components/CourtStage";
import { labShot } from "@/lib/baskets";
import { useMadeShot } from "@/lib/useMadeShot";
import { at as spotAt, type Point } from "@/lib/courtMath";
import { bestOf, pnrLab, type Grade, type Lab } from "@/lib/pnrLab";
import { CLOCK_MODES, GRADE_SCORE, SUCCESS_AT, logRead, secondsFor, stamp, type ClockModeId } from "@/lib/training";
import { useClockMode } from "@/lib/useClockMode";
import { usePlaying } from "@/lib/usePlaying";
import { device } from "@/lib/device";
import { passSummary, type PassAnswer } from "@/lib/labPass";
import { scrollIntoPlace } from "@/lib/scrollIntoPlace";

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
// Coach T, 2026-11-30: give the athlete 3 seconds to read the setup and what to look for
// before anything moves. The clock starts below zero and the play starts at zero.
const READ_FIRST = 3000;
// the first lab keeps the key it has always saved under, so nobody loses progress
const keyFor = (id: string) => (id === "pnr" ? "btc-pnr-lab-v1" : `btc-lab-${id}-v1`);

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
const readSaved = (key: string) => () => {
  try {
    return device.get(key) ?? "[]";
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

// late: the clock ran out before a choice. summary: every coverage has come up once.
type Phase = "ready" | "lead" | "frozen" | "outcome" | "done" | "late" | "summary";
// Tapping yourself or 5 leaves one more thing to decide: how.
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
      <circle className={active ? "" : "read-you"} r="23" fill={active ? "rgba(255,255,255,0.18)" : "rgba(56,189,248,0.14)"} stroke={active ? "#FFFFFF" : "#38BDF8"} strokeWidth="3.5" />
      {tag ? (
        <text y="-31" textAnchor="middle" fontSize="15" fontWeight="800" fill="#38BDF8" stroke="#0D1016" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke">
          {tag}
        </text>
      ) : null}
    </g>
  );
}

// The end of a pass: every coverage has come up once. Real numbers only: each one is counted from
// the first answers the athlete just gave, or read from what is saved as solved.
function PassDone({ lab, pass, solved, onAgain, onLeave }: { lab: Lab; pass: PassAnswer[]; solved: number; onAgain: () => void; onLeave: () => void }) {
  const sum = passSummary(pass);
  return (
    <div className="mt-6 px-1 py-6 text-center sm:py-10" data-testid="lab-done">
      <SessionDone
        label={lab.title.replace(/\.$/, "")}
        title="Every coverage seen."
        note={sum.again.length ? "Run the ones below again. Look at what the defense shows before you choose." : sum.best === sum.seen ? "The best play on your first answer, every time." : "No misses. Now find the best play in each one."}
        tiles={[
          { k: "Best play", v: `${sum.best}/${sum.seen}` },
          { k: "Missed", v: sum.again.length },
          { k: "Solved", v: `${solved}/${lab.coverages.length}` },
        ]}
        actions={
          <>
            <button type="button" onClick={onAgain} className="bg-btc-orange px-6 py-3 font-semibold text-btc-black transition hover:bg-btc-white">
              Run the coverages again
            </button>
            <button type="button" onClick={onLeave} className="border border-white/30 px-6 py-3 font-semibold transition hover:border-btc-orange hover:text-btc-orange">
              Leave the lab
            </button>
          </>
        }
      >
        <DonePanel title="Your first answers">
          <ul className="mt-3 grid gap-2">
            {sum.byGrade.map((g) => (
              <li key={g.grade} className="flex items-center justify-between gap-3">
                <span className={`mono border-2 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${g.n ? gradeStyle[g.grade] : "border-white/15 text-btc-white/40"}`}>{g.grade}</span>
                <span className={`mono text-sm ${g.n ? "text-btc-white" : "text-btc-white/40"}`}>{g.n}</span>
              </li>
            ))}
            {sum.late ? (
              <li className="flex items-center justify-between gap-3">
                <span className="mono border-2 border-btc-orange px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-btc-orange">Out of time</span>
                <span className="mono text-sm">{sum.late}</span>
              </li>
            ) : null}
          </ul>
          <p className="mt-3 text-sm text-btc-white/60">Only your first answer to each coverage is counted. Trying another choice afterwards is not.</p>
        </DonePanel>
        {sum.again.length ? (
          <DonePanel title="Run these again">
            <ul className="mt-3 flex flex-wrap gap-2">
              {sum.again.map((a) => (
                <li key={a.id} className="mono border border-btc-orange/50 px-2.5 py-1.5 text-xs text-btc-orange">
                  {a.name}
                </li>
              ))}
            </ul>
          </DonePanel>
        ) : null}
      </SessionDone>
    </div>
  );
}

// session: one coverage, shown as a round inside Today's Training. The lab starts by itself,
// reports the first answer once, and hands "Next" back to the session.
// clockSlot: the place in the session's own bar where the shot clock goes, so the clock sits in the
// same spot in every game. Until the bar has drawn it, the clock stays in the question box.
export type LabSession = { coverageId: string; last: boolean; onResult: (right: boolean) => void; onNext: () => void; clockSlot?: HTMLElement | null };

// "You" is drawn as the athlete's own player (Coach T, 2026-12-02)
const YOU_FACE = { "1": <CourtFace /> };

export default function PnrLab({ lab = pnrLab, session }: { lab?: Lab; session?: LabSession }) {
  const { coverages, choices } = lab;
  const FREEZE_AFTER = lab.freezeAfter;
  const KEY = keyFor(lab.id);
  const [order, setOrder] = useState<number[]>(() => (session ? [Math.max(0, coverages.findIndex((c) => c.id === session.coverageId))] : coverages.map((_, i) => i))); // shuffled when the lab starts
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>(session ? "lead" : "ready");
  const told = useRef(false); // a session hears about the first answer only
  const tell = (right: boolean) => {
    if (!session || told.current) return;
    told.current = true;
    session.onResult(right);
  };
  const tellRef = useRef(tell);
  useEffect(() => {
    tellRef.current = tell;
  });
  const [choice, setChoice] = useState<string | null>(null);
  // The first answer to each coverage in this pass, for the screen at the end. Exploring is never added.
  const [pass, setPass] = useState<PassAnswer[]>([]);
  const saved = useSyncExternalStore(noChange, useMemo(() => readSaved(KEY), [KEY]), () => "[]");
  const [earned, setEarned] = useState<string[]>([]); // solved in this visit
  const solved = useMemo(() => [...new Set([...parseSaved(saved), ...earned])], [saved, earned]);
  const [moving, setMoving] = useState(0); // the step on screen while the play is running
  const [pick, setPick] = useState<string | null>(null); // tapped a target that asks one more thing, such as yourself or 5
  const [view, setView] = useState<"2d" | "3d">("2d"); // 3D is for athletes who already know the reads
  const [camera, setCamera] = useState<CameraMode>("broadcast");
  const [no3D, setNo3D] = useState(false); // this device could not draw 3D

  // Looking back after the grade (Coach T, 2026-11-30). The athlete can put the court back at the
  // freeze, replay their own choice, or watch a best play. None of it is saved as an answer.
  const [shown, setShown] = useState<string | null>(null); // a best play being watched. null: the athlete's own choice
  const [look, setLook] = useState<"end" | "freeze">("end"); // freeze: the court is back where the defense showed its hand
  const [rerun, setRerun] = useState(false); // a look-back replay is moving

  const coverage = coverages[order[at]];
  const drawn = shown ?? choice; // what the court is drawing. The grade always belongs to `choice`.
  const steps = useMemo(() => lab.steps(coverage, drawn ?? undefined), [lab, coverage, drawn]);
  const stage = useMemo(() => lab.stage(coverage, drawn ?? undefined), [lab, coverage, drawn]);
  const routes = useMemo(() => sampleRoutes(stage.actors), [stage]);
  const possession = useMemo(() => lab.possession(coverage, drawn ?? undefined), [lab, coverage, drawn]);
  const n = steps.length;

  const [refs] = useState(makeStageRefs);
  usePlaying(!session && phase !== "ready"); // inside a session the session itself keeps the quote bar away
  const [mode, setMode] = useClockMode();
  const seconds = secondsFor(mode, "tap"); // null in Study mode: no clock
  const frozeAt = useRef(0); // when the play froze, to time the decision
  const replaying = useRef(false); // true after "Try a different choice": exploring, so it is not held against the athlete
  useEffect(() => {
    if (phase !== "frozen") return;
    frozeAt.current = stamp();
    if (seconds === null) return;
    const id = window.setTimeout(() => {
      logRead({ game: "lab", play: lab.id, read: coverage.id, concepts: [coverage.concept], format: "tap", kind: replaying.current ? "replay" : "assessment", timedOut: true, mode }, null);
      if (!replaying.current) setPass((list) => [...list, { id: coverage.id, name: coverage.name, grade: "late" }]);
      setPick(null);
      setPhase("late");
      tellRef.current(false);
    }, seconds * 1000);
    return () => window.clearTimeout(id);
  }, [phase, seconds, mode, coverage, lab.id]);
  const clock = useRef(-READ_FIRST);
  const [wait, setWait] = useState(0); // seconds left before the play starts moving
  const beat = useRef(0); // the same moment, in beats, for the 3D court
  const top = useRef<HTMLDivElement>(null);

  // The outcome on the court ends in a basket (src/lib/baskets.ts): the ball goes in once the
  // play has finished. Not while looking back at the freeze, and not while a replay is still moving.
  const shooting = phase === "done" && look === "end" && !rerun && !!labShot(lab.id, coverage.id, drawn);
  const shotU = useRef(0);
  const paint = useCallback(() => {
    const c = Math.max(0, clock.current); // still while the athlete reads the setup
    const k = Math.min(n - 1, Math.floor(c / PERIOD));
    const u = Math.min(1, (c - k * PERIOD) / MOVE);
    paintPlay(stage, refs, routes, (k + u) / n);
    if (shooting) paintShot(refs, ballAt(stage, 1), shotU.current);
    beat.current = k + u;
    return k;
  }, [n, refs, routes, stage, shooting]);
  useMadeShot(shooting, shotU, paint);

  // redraw whenever the play changes (a new coverage, or a choice was made)
  useEffect(() => {
    paint();
  }, [paint, view, look, rerun]);

  const show3D = () => {
    if (canDo3D()) setView("3d");
    else setNo3D(true);
  };
  const failed3D = useCallback(() => {
    setView("2d");
    setNo3D(true);
  }, []);

  const playing = phase === "lead" || phase === "outcome" || rerun;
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
        setWait(0);
        paint();
        if (rerun) setRerun(false); // a look-back replay ends where it is. The grade does not change.
        else setPhase(phase === "lead" ? "frozen" : "done");
        return;
      }
      setWait(clock.current < 0 ? Math.ceil(-clock.current / 1000) : 0);
      setMoving(paint());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, phase, rerun, n, paint, FREEZE_AFTER]);

  // Starting the lab swaps the how-to box for the game bar, which changes how tall the page is.
  // So the tap only asks for the scroll, and it happens once the new screen is drawn. It goes to
  // the bar, so the bar and its shot clock sit clear of the menu. Before this the page scrolled
  // to the court a moment too early and the bar landed two pixels under the menu.
  const bar = useRef<HTMLDivElement>(null);
  const settle = useRef(0);
  const [scrollAsk, setScrollAsk] = useState(0);
  const toTop = () => setScrollAsk((k) => k + 1);
  useEffect(() => {
    if (scrollAsk) scrollIntoPlace(() => bar.current ?? top.current, "start", settle);
  }, [scrollAsk]);
  useEffect(() => () => window.clearTimeout(settle.current), []);

  const clearLook = () => {
    setShown(null);
    setLook("end");
    setRerun(false);
  };

  const start = () => {
    setOrder(shuffled(coverages.length));
    setPass([]);
    setAt(0);
    clock.current = -READ_FIRST;
    replaying.current = false;
    setChoice(null);
    clearLook();
    setPhase("lead");
    toTop();
  };

  const choose = (id: string) => {
    clock.current = FREEZE_AFTER * PERIOD; // pick up right where the play froze
    setPick(null);
    setChoice(id);
    clearLook();
    setPhase("outcome");
    logRead({ game: "lab", play: lab.id, read: coverage.id, action: id, grade: coverage.outcomes[id].grade, concepts: [coverage.concept], format: "tap", kind: replaying.current ? "replay" : "assessment", timedOut: false, mode }, frozeAt.current);
    if (!replaying.current) tell(GRADE_SCORE[coverage.outcomes[id].grade] >= SUCCESS_AT);
    if (!replaying.current) setPass((list) => [...list, { id: coverage.id, name: coverage.name, grade: coverage.outcomes[id].grade }]);
    // Only a first answer can solve a coverage. Finding the best play while exploring does not count.
    if (!replaying.current && coverage.outcomes[id].grade === "Optimal" && !solved.includes(coverage.id)) {
      setEarned((list) => [...list, coverage.id]);
      try {
        device.set(KEY, JSON.stringify([...solved, coverage.id]));
      } catch {
        // private browsing: progress just does not save
      }
    }
  };

  // Watch the defense set up again before deciding. It is the same look, the attempt still
  // counts as a first answer, and the shot clock starts over when the play freezes again.
  const rewatch = () => {
    clock.current = 0;
    setPick(null);
    setPhase("lead");
  };

  // back to the freeze, same coverage, to try something else
  const again = () => {
    clock.current = (FREEZE_AFTER - 1) * PERIOD + MOVE;
    replaying.current = true;
    setPick(null);
    setChoice(null);
    clearLook();
    setPhase("frozen");
  };

  // ---- looking back, after the grade ----
  // Put the court back at the freeze: this is what the defense showed.
  const showFreeze = () => {
    clock.current = (FREEZE_AFTER - 1) * PERIOD + MOVE;
    setShown(null);
    setRerun(false);
    setLook("freeze");
  };
  // Run the play on from the freeze again: the athlete's own choice (null) or a best play.
  const runFromFreeze = (id: string | null) => {
    clock.current = FREEZE_AFTER * PERIOD;
    setShown(id);
    setLook("end");
    setRerun(true);
  };

  // Every coverage has come up once: stop and show how the pass went. It used to reshuffle and
  // carry on without a word.
  const next = () => {
    if (session) return session.onNext();
    if (at + 1 >= order.length) {
      replaying.current = false;
      setPick(null);
      setChoice(null);
      clearLook();
      setPhase("summary");
      toTop();
      return;
    }
    setAt(at + 1);
    clock.current = -READ_FIRST;
    replaying.current = false;
    setChoice(null);
    clearLook();
    setPhase("lead");
  };

  // A new pass: every coverage again in a new order, not opening with the one just played.
  const runAgain = () => {
    let fresh = shuffled(coverages.length);
    if (fresh[0] === order[at]) fresh = [...fresh.slice(1), fresh[0]];
    setOrder(fresh);
    setPass([]);
    setAt(0);
    clock.current = -READ_FIRST;
    replaying.current = false;
    setChoice(null);
    clearLook();
    setPhase("lead");
    toTop();
  };
  const leave = () => window.location.assign(window.location.pathname);

  // which step's words to show under the court
  const lookingBack = phase === "done" && look === "freeze";
  const step = phase === "lead" || phase === "outcome" || rerun ? Math.min(moving, n - 1) : phase === "done" && !lookingBack ? n - 1 : FREEZE_AFTER - 1;
  const outcome = choice ? coverage.outcomes[choice] : null;
  const bestIds = bestOf(lab, coverage);
  const labelOf = (id: string) => choices.find((x) => x.id === id)!.label;
  const best = bestIds.map(labelOf).join(", or ");
  const otherBest = bestIds.filter((id) => id !== choice); // best plays the athlete did not pick
  // What was open at the freeze. Nothing here is new basketball: each mark is where the ball ends
  // up in a best answer that is already written, one mark per player who ends up with it.
  const open = useMemo(() => {
    const marks: { who: string; from: Point; to: Point }[] = [];
    for (const id of bestIds) {
      const s = lab.stage(coverage, id);
      const who = s.ball[s.ball.length - 1].actor;
      if (marks.some((m) => m.who === who)) continue;
      const path = s.actors.find((a) => a.id === who)!.path;
      marks.push({ who, from: spotAt(path, FREEZE_AFTER / lab.steps(coverage, id).length), to: spotAt(path, 1) });
    }
    return marks;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bestIds is worked out from lab and coverage
  }, [lab, coverage, FREEZE_AFTER]);
  const openMarks = lookingBack ? (
    <g data-open-marks="" pointerEvents="none">
      {open.map((m) => (
        <OpenMark key={m.who} from={m.from} to={m.to} />
      ))}
    </g>
  ) : null;
  const asking = phase === "frozen";
  // where the tap targets sit: on the players as they stand at the freeze, and on the rim
  const here = (id: string): [number, number] => spotAt(stage.actors.find((a) => a.id === id)!.path, 1);
  const targets = asking ? (
    <g>
      {lab.targets.map((t) => (
        <Target key={t.at} at={t.at === "rim" ? RIM : here(t.at)} label={t.label} tag={t.tag} active={pick === t.at} on={() => (t.choice ? choose(t.choice) : setPick(t.at))} />
      ))}
    </g>
  ) : null;
  // the same four places, for the 3D court
  const taps: Tap[] | null = asking
    ? lab.targets
        // through your own eyes you cannot tap yourself, so the buttons cover shooting
        .filter((t) => !(camera === "eyes" && t.at === "1"))
        .map((t) => ({ id: t.at, label: t.label, on: () => (t.choice ? choose(t.choice) : setPick(t.at)), active: pick === t.at }))
    : null;
  const asked = lab.targets.find((t) => t.at === pick)?.ask ?? null;
  const in3D = view === "3d";
  const pill = (on: boolean) =>
    `min-h-[2.25rem] border px-3 text-sm font-semibold transition ${on ? "border-btc-orange bg-btc-orange text-btc-black" : "border-white/25 bg-btc-black/80 text-btc-white hover:border-btc-orange hover:text-btc-orange"}`;
  const option = "border border-white/25 bg-btc-dim px-3 py-2 text-left text-sm font-semibold sm:py-2.5 sm:text-[0.95rem] leading-tight transition hover:border-btc-orange hover:text-btc-orange sm:px-4 sm:text-base";
  const main = "bg-btc-orange px-5 py-3 text-base font-semibold text-btc-black transition hover:bg-btc-white";
  const look2 = (on: boolean) => `min-h-[2.5rem] border px-3 py-1.5 text-sm font-semibold transition ${on ? "border-emerald-400 text-emerald-300" : "border-white/30 hover:border-btc-orange hover:text-btc-orange"}`;
  const plain = "border border-white/25 px-5 py-3 text-base font-semibold transition hover:border-btc-orange hover:text-btc-orange";

  return (
    <div className={session ? "" : "scanline border border-white/10 bg-btc-dim px-5 py-8 md:px-10 md:py-10"}>
      <div className={session ? "hidden" : ""}>
        <GameTitle
          label="You have the ball"
          title={lab.title}
          stat={
            <>
              <span className="text-btc-orange">{solved.filter((id) => coverages.some((c) => c.id === id)).length}</span> of {coverages.length} coverages solved
            </>
          }
        />
      </div>

      {/* the same bar as every other game, while a coverage is being played */}
      {!session && phase !== "ready" ? (
        <div ref={bar} className="game-top mt-4">
        <GameBar
          exit="Coverages"
          onExit={leave}
          title={lab.title.replace(/\.$/, "")} // never the coverage name: naming it would give away the read
          right={
            <>
              {/* the shot clock lives in the bar, the same place in every game */}
              {asking && seconds !== null ? <ShotClock key={`${coverage.id}-${at}`} seconds={seconds} from={frozeAt} /> : null}
              <span>
                <span className="text-btc-orange">{solved.filter((id) => coverages.some((c) => c.id === id)).length}</span> of {coverages.length} solved
              </span>
            </>
          }
        />
        </div>
      ) : null}
      {phase === "summary" ? <PassDone lab={lab} pass={pass} solved={solved.filter((id) => coverages.some((c) => c.id === id)).length} onAgain={runAgain} onLeave={leave} /> : null}
      <div ref={top} className={`${phase === "summary" ? "hidden " : ""}${session ? "" : phase === "ready" ? "mt-6 " : "mt-2 "}game-top grid min-w-0 gap-x-6 gap-y-3 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-y-4`}>
        <div className={`board-col min-w-0 ${phase === "ready" ? "" : session ? "is-lab is-session" : "is-lab"}`}>
          <figure className={`overflow-hidden border bg-[#0D1016] transition-colors ${asking ? "border-btc-orange" : "border-white/10"}`}>
            <div className="relative">
              {in3D ? (
                <Court3D possession={possession} beat={beat} mode={camera} taps={taps} onFail={failed3D} label={`3D view. ${lab.title} Against ${coverage.name}. ${steps.map((s) => s.say).join(" ")}`} />
              ) : (
                <CourtStage play={stage} refs={refs} you="1" faces={YOU_FACE} labelSide={lab.youSide ? { "1": lab.youSide } : undefined} over={targets ?? openMarks} label={`${lab.title} Against ${coverage.name}. ${steps.map((s) => s.say).join(" ")}`} />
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
            <figcaption className={`min-h-[3.5rem] border-t border-white/10 px-4 py-3 text-[0.95rem] leading-snug text-btc-white ${asking ? "max-sm:hidden" : ""}`}>
              {no3D && !in3D ? <span className="text-btc-orange">This device cannot show 3D, so the court stays flat. </span> : null}
              {phase === "ready" || (phase === "lead" && wait > 0) ? lab.ready : asking ? "The play is frozen. Read the defense, then tap the court." : steps[step].say}
              {lookingBack ? <span className="text-emerald-300"> The green ring is what was open.</span> : null}
              <div className="mt-1.5"><OffenseRouteKey actors={stage.actors} /></div>
            </figcaption>
          </figure>
        </div>

        <div className={`min-w-0 ${phase === "ready" ? "order-first lg:order-none" : ""}`}>
          {phase === "ready" ? (
            <HowTo
              steps={["Come off the screen and watch the defense.", "The play freezes. Tap the court: yourself, the rim or a teammate.", "The play keeps going and shows you what happens."]}
              note={SHOW_3D ? <p className="mt-3 text-sm leading-relaxed text-btc-white/70">Already know the reads? Switch the court to 3D and see it the way you see it in a game.</p> : null}
              start="Start the lab"
              onStart={start}
            />
          ) : phase === "lead" ? (
            <div className="border border-white/15 bg-btc-black p-5">
              <div className="label text-btc-orange" aria-live="polite">
                {wait > 0 ? `Read the floor. The play starts in ${wait}` : "Watch the defense"}
              </div>
              <p className="display mt-2 text-3xl md:text-4xl">{lab.watch ?? "What is the big doing?"}</p>
              <p className="mt-2 text-btc-white/70">{seconds === null ? "The play will freeze. Then it is your decision. Take your time." : `The play will freeze. Then the shot clock starts: ${seconds} seconds.`}</p>
              <label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-btc-white/70">
                <span className="label text-btc-orange">Shot clock</span>
                <select value={mode} onChange={(e) => setMode(e.target.value as ClockModeId)} className="min-h-[2.25rem] border border-white/25 bg-btc-black px-2 text-sm font-semibold text-btc-white">
                  {CLOCK_MODES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {m.seconds === null ? " (no clock)" : ` (${secondsFor(m.id, "tap")}s)`}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : asking ? (
            <div className="answer-pulse border-2 border-btc-orange bg-btc-black p-3 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="label text-btc-orange">Your decision</div>
                <div className="flex items-center gap-2">
                  {/* Coach T, 2026-11-29: you need to see the play more than once to make the best decision */}
                  <button type="button" onClick={rewatch} className="border border-white/30 px-2.5 py-1 text-sm font-semibold transition hover:border-btc-orange hover:text-btc-orange">
                    Watch again
                  </button>
                  {session && seconds !== null
                    ? session.clockSlot
                      ? createPortal(<ShotClock key={`${coverage.id}-${at}`} seconds={seconds} from={frozeAt} />, session.clockSlot)
                      : <ShotClock key={`${coverage.id}-${at}`} seconds={seconds} from={frozeAt} />
                    : null}
                </div>
              </div>
              {seconds !== null ? (
                <div className="mt-1.5 h-1.5 overflow-hidden bg-white/15" aria-hidden="true">
                  <div className="read-clock h-full bg-btc-orange" style={{ animationDuration: `${seconds}s` }} />
                </div>
              ) : null}
              {asked ? (
                <>
                  <p className="display mt-1 text-3xl md:text-4xl">{asked.title}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {asked.options.map((o) => (
                      <button key={o.choice} type="button" onClick={() => choose(o.choice)} className={option}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => setPick(null)} className="mt-3 text-sm text-btc-white/70 underline underline-offset-4 hover:text-btc-orange">
                    Pick someone else
                  </button>
                </>
              ) : (
                <>
                  <p className="display mt-1 text-2xl md:text-4xl">What is your play?</p>
                  <p className="mt-1 hidden text-sm text-btc-white/70 sm:block">Pick one here, or tap it on the court.</p>
                  {/* every choice is always written out, so nobody has to guess what a tap means */}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {choices.map((x) => (
                      <button key={x.id} type="button" onClick={() => choose(x.id)} className={option}>
                        {x.label}
                      </button>
                    ))}
                  </div>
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
                  {session ? (session.last ? "See results" : "Next") : "Next coverage"} <span aria-hidden="true">→</span>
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
              <div className="label text-btc-orange">You chose: {labelOf(choice!)}</div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className={`mono border-2 px-3 py-1 text-sm font-semibold uppercase tracking-wider ${gradeStyle[outcome.grade]}`}>{outcome.grade}</span>
                <span className="text-sm text-btc-white/70">{gradeNote[outcome.grade]}</span>
              </div>
              <p className="mt-3 text-lg font-semibold leading-snug">{outcome.result}</p>
              {/* the way forward sits above the explanation so it is never below the fold */}
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button type="button" onClick={next} className={`${outcome.grade === "Optimal" ? "answer-pulse" : ""} ${main}`}>
                  {session ? (session.last ? "See results" : "Next") : "Next coverage"} <span aria-hidden="true">→</span>
                </button>
                <button type="button" onClick={again} className={plain}>
                  Try a different choice
                </button>
              </div>
              {/* Look back at it on the court. Watching never changes a grade and is never saved. */}
              {in3D ? null : (
                <div className="mt-3 border-t border-white/10 pt-3" role="group" aria-label="See it on the court">
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={showFreeze} aria-pressed={lookingBack} className={look2(lookingBack)}>
                      What the defense showed
                    </button>
                    <button type="button" onClick={() => runFromFreeze(null)} className={look2(false)}>
                      Replay my choice
                    </button>
                    {otherBest.map((id) => (
                      <button key={id} type="button" onClick={() => runFromFreeze(id)} aria-pressed={shown === id} className={look2(shown === id)}>
                        {otherBest.length === 1 ? "Show the best play" : `Best play: ${labelOf(id)}`}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-btc-white/70" aria-live="polite">
                    {lookingBack
                      ? "On the court: the freeze. The green ring is what was open."
                      : shown
                        ? `On the court: a best play, ${labelOf(shown)}. Watching it does not change your grade.`
                        : "On the court: your choice."}
                  </p>
                </div>
              )}
              <dl className="mt-4 grid gap-2 border-t border-white/10 pt-4 text-[0.95rem] leading-snug">
                <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <dt className="label pt-0.5 text-btc-orange">Coverage</dt>
                  <dd className="font-semibold">{coverage.name}</dd>
                </div>
                <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <dt className="label pt-0.5 text-btc-orange">Look for</dt>
                  <dd className="text-btc-white/85">{coverage.when}</dd>
                </div>
                <div className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <dt className="label pt-0.5 text-btc-orange">Open</dt>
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
