"use client";

import GameBar from "@/components/GameBar";
import OpenMark from "@/components/OpenMark";
import { GameTitle, HowTo } from "@/components/GameIntro";
import ShotClock from "@/components/ShotClock";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import CourtStage, { ballAt, makeStageRefs, OffenseRouteKey, paintPlay, paintShot, sampleRoutes } from "@/components/CourtStage";
import { at as spotAt } from "@/lib/courtMath";
import { courtClock, TEACH_HOLD_MS, TEACH_MOVE_MS } from "@/lib/courtPlayback";
import { useMadeShot } from "@/lib/useMadeShot";
import { categories, plays, playChoices, shotFor, stepsFor, toStage, type Category, type Play } from "@/lib/plays";
import { CLOCK_MODES, logRead, secondsFor, stamp, type ClockModeId } from "@/lib/training";
import { useClockMode } from "@/lib/useClockMode";
import { usePlaying } from "@/lib/usePlaying";
import { device } from "@/lib/device";
import { scrollIntoPlace } from "@/lib/scrollIntoPlace";
import Link from "next/link";
import { drillHref, holderAt } from "@/lib/decisions";

// The Chalkboard: 5 on 5 plays that run one step at a time, the way a coach draws them.

const SPEEDS = {
  teach: { name: "Teaching speed", move: TEACH_MOVE_MS, hold: TEACH_HOLD_MS },
  game: { name: "Game speed", move: 1100, hold: 0 },
} as const;
type Speed = keyof typeof SPEEDS;
const TIMED_OUT = -1; // stored as the pick when the clock runs out
// A read tests the action the play is named for, not every action in it. Credit only that.
const testedBy = (play: Play): string[] => {
  const named = play.actions.filter((a) => play.name.toLowerCase().includes(a.toLowerCase().replace(/ (screen|cut)$/, "")));
  return named.length ? named : play.actions.slice(0, 1);
};
const LEAD_IN = 1800; // ms the players stand still before a play starts from the top

const LEVEL = { 1: "Level 1", 2: "Level 2", 3: "Level 3" } as const;
const KEY = "btc-chalkboard-v1";
const ORDER = Object.keys(categories) as Category[];

function loadSolved(): string[] {
  try {
    const raw = device.get(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function shuffled(n: number): number[] {
  const list = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// A "what is open?" test: the play runs with one coverage and freezes when the defense shows it.
type Quiz = { order: number[]; frozen: boolean; pick: number | null };

type BoardProps = {
  play: Play;
  solved: boolean;
  onSolved: () => void;
  next: Play; // the play that comes after this one
  onNext: () => void;
  autoRun: boolean; // arrived here from "Next play", so start right away
  studyLinks: Record<string, string>; // action name -> Study hall entry id
};

function Board({ play, solved, onSolved, next, onNext, autoRun, studyLinks }: BoardProps) {
  const [option, setOption] = useState(0); // which coverage is on the board
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const choices = useMemo(() => playChoices(play), [play]);
  const picked = quiz?.pick != null ? choices[quiz.pick] : undefined;
  const rightPick = picked?.coverage === option;
  const useCounter = rightPick && !!picked.counter;
  const stage = useMemo(() => toStage(play, option, useCounter), [play, option, useCounter]);
  const steps = useMemo(() => stepsFor(play, option, useCounter), [play, option, useCounter]);
  const routes = useMemo(() => {
    const all = sampleRoutes(stage.actors);
    // only the offense leaves lines on the board, the way a coach draws it
    for (const a of stage.actors) if (a.team === "defense") all[a.id] = [];
    return all;
  }, [stage]);
  const refs = useRef(makeStageRefs()).current;
  const n = steps.length;
  const reads = play.reads;

  const [stepAt, setStep] = useState(0);
  // Reads on one play can have different numbers of steps. When a shorter read comes on while a
  // longer one was on its last step, the old step number is past the end for one draw. Keep it
  // on the floor so the page never asks for a step that is not there. (Coach T hit this on Flex, 2026-12-01.)
  const step = Math.min(stepAt, n - 1);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState<Speed>("teach");
  const [guess, setGuess] = useState<string | null>(null);
  // After an answer the athlete can put the court back at the freeze to see what the defense
  // showed. Looking back is never saved and never changes a score. (Coach T, 2026-12-01.)
  const [look, setLook] = useState<"end" | "freeze">("end");

  const clock = useRef(0); // ms into the play, counting each step's move and hold
  const timings = useMemo(() => ({
    teach: courtClock(steps.map(() => SPEEDS.teach.move), SPEEDS.teach.hold),
    game: courtClock(stage.beatMs ?? steps.map(() => SPEEDS.game.move)),
  }), [stage, steps]);
  const timing = timings[speed];
  const board = useRef<HTMLDivElement>(null);
  // Bring the court to the top of the screen so the play and the question are seen together.
  const settle = useRef(0);
  const scrollToBoard = () => scrollIntoPlace(() => board.current, "start", settle);
  useEffect(() => () => window.clearTimeout(settle.current), []);
  // A tap that changes what is on the screen (Test me swaps the play notes for the question) also
  // changes how tall the page is. Scrolling before that change is drawn left the court stuck part
  // way, with an answer off the bottom of the screen. So a tap only asks for the scroll, and the
  // scroll happens once the new screen is drawn. (CI run 110 on main, 2026-12-01.)
  const [scrollAsk, setScrollAsk] = useState(0);
  const toBoard = () => setScrollAsk((k) => k + 1);
  useEffect(() => {
    if (scrollAsk) scrollToBoard();
  }, [scrollAsk]);
  const pendingRun = useRef(autoRun); // run from the top once the new read is on the board
  const [answered, setAnswered] = useState(0); // how many reads have been tested on this play
  const stopStep = useRef<number | null>(null); // freeze after this step, for the test
  const bag = useRef<number[]>([]); // coverages still to come, so none repeats until all have been seen
  const lastTest = useRef(-1);

  // Draw the play at the clock's position and report which step that is.
  // Every play ends with its shot (shotFor names the shooter). When the play has run to the end,
  // the ball goes in. Not while it is still moving, and not while looking back at the freeze.
  // After a wrong answer the court still runs the play to show what was open, but the ball does
  // not go in: that basket was not the athlete's read.
  const missed = !!quiz && quiz.pick !== null && choices[quiz.pick]?.coverage !== option;
  const shooting = done && !playing && look === "end" && !missed && holderAt(stage, 1) === shotFor(play, option, useCounter);
  const shotU = useRef(0);
  const paint = useCallback(() => {
    const { step, progress } = timing.locate(clock.current);
    paintPlay(stage, refs, routes, (step + progress) / n);
    if (shooting) paintShot(refs, ballAt(stage, 1), shotU.current);
    return step;
  }, [n, refs, routes, stage, timing, shooting]);
  useMadeShot(shooting, shotU, paint);

  const startCoverage = useEffectEvent(() => {
    clock.current = 0;
    setStep(paint());
    if (pendingRun.current) {
      pendingRun.current = false;
      setDone(false);
      setStarted(true);
      setPlaying(true);
    }
  });
  useEffect(() => startCoverage(), [option, play]);

  useEffect(() => {
    if (!playing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    // a play that starts from the top waits a moment first, so there is time to find the ball
    let wait = clock.current === 0 && !still && speed === "teach" ? LEAD_IN : 0;
    const tick = (now: number) => {
      const { total } = timing;
      const dt = last ? Math.min(now - last, 50) : 0;
      last = now;
      if (wait > 0) {
        wait -= dt;
        frame = requestAnimationFrame(tick);
        return;
      }
      clock.current += dt;
      // with motion turned off, each step is shown finished instead of moving
      const stop = stopStep.current;
      if (still) {
        const current = timing.locate(clock.current).step;
        const next = clock.current >= timing.end(current) ? current + 1 : current;
        clock.current = stop !== null ? timing.end(stop) : quiz ? total : timing.end(Math.min(next, n - 1));
      }
      if (stop !== null && clock.current >= timing.end(stop)) {
        clock.current = timing.end(stop);
        setStep(paint());
        setPlaying(false);
        setQuiz((q) => (q ? { ...q, frozen: true } : q));
        return;
      }
      if (clock.current >= total) {
        clock.current = total;
        setStep(paint());
        setPlaying(false);
        setDone(true);
        return;
      }
      setStep(paint());
      if (still) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const onHide = () => document.hidden && setPlaying(false);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [playing, n, paint, quiz, speed, timing]);

  // Jump to the start of a step and run from there.
  const goTo = (k: number) => {
    clock.current = timing.starts[Math.max(0, Math.min(n - 1, k))];
    setStep(paint());
    setDone(false);
    setStarted(true);
    setPlaying(true);
  };

  // Put one read on the board and run it from the top.
  const run = (i: number) => {
    if (i === option) goTo(0);
    else {
      pendingRun.current = true;
      setPlaying(false);
      setOption(i);
    }
  };
  const show = (i: number) => {
    stopStep.current = null;
    setQuiz(null);
    setLook("end");
    toBoard();
    run(i);
  };
  const leaveTest = () => {
    stopStep.current = null;
    setQuiz(null);
    setLook("end");
  };
  const test = () => {
    if (!reads) return;
    toBoard();
    setLook("end");
    stopStep.current = reads.from;
    setQuiz({ order: shuffled(choices.length), frozen: false, pick: null });
    // Deal the coverages like a deck of cards: every one comes up once before any repeats,
    // and the same one never comes up twice in a row.
    if (bag.current.length === 0) {
      bag.current = shuffled(reads.options.length);
      if (bag.current.length > 1 && bag.current[0] === lastTest.current) bag.current.push(bag.current.shift()!);
    }
    const pickNext = bag.current.shift()!;
    lastTest.current = pickNext;
    run(pickNext);
  };
  const answer = (i: number) => {
    if (!quiz || quiz.pick !== null) return;
    const correct = choices[i]?.coverage === option;
    setQuiz({ ...quiz, pick: i });
    logRead({ game: "5on5", play: play.id, read: String(option), action: String(i), concepts: testedBy(play), format: "choice", correct, timedOut: false, mode }, frozeAt.current);
    setAnswered((n) => n + 1);
    if (correct) onSolved();
    stopStep.current = null;
    setPlaying(true);
  };

  // ---- looking back, after the answer ----
  const freezeClock = () => timing.end(reads?.from ?? 0);
  // Put the court back where it froze: this is what the defense showed.
  const showFreeze = () => {
    clock.current = freezeClock();
    setPlaying(false);
    setStep(paint());
    setLook("freeze");
  };
  // Run the read on from the freeze again.
  const replayRead = () => {
    clock.current = freezeClock();
    setLook("end");
    setDone(false);
    setPlaying(true);
  };

  // The read clock. It starts when the play freezes and stops the moment an answer is tapped.
  // The athlete picks the mode. Study has no clock at all.
  usePlaying(started);
  const [mode, setMode] = useClockMode();
  const deciding = !!quiz && quiz.frozen && quiz.pick === null;
  useLayoutEffect(() => {
    if (deciding) board.current?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [deciding]);
  const seconds = secondsFor(mode, "text");
  const onClock = deciding && seconds !== null;
  const frozeAt = useRef(0); // when the question appeared, to time the answer
  useEffect(() => {
    if (!deciding) return;
    frozeAt.current = stamp();
    if (seconds === null) return;
    const id = window.setTimeout(() => {
      logRead({ game: "5on5", play: play.id, read: String(option), concepts: testedBy(play), format: "choice", correct: false, timedOut: true, mode }, null);
      setQuiz((q) => (q && q.pick === null ? { ...q, pick: TIMED_OUT } : q));
      setAnswered((n) => n + 1);
      stopStep.current = null;
      setPlaying(true);
    }, seconds * 1000);
    return () => window.clearTimeout(id);
    // the mode is read when the question appears; changing it mid-question restarts the clock
  }, [deciding, seconds, mode, option, play]);

  // Coming from "Next play": bring the new play to the top of the screen.
  useEffect(() => {
    if (autoRun) scrollToBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalReads = reads ? reads.options.length : 0;
  const allSeen = totalReads > 0 && answered >= totalReads; // every coverage on this play has come up

  const changeSpeed = (next: Speed) => {
    // keep the same place in the play when the speed changes
    const { step, progress } = timing.locate(clock.current);
    const to = timings[next];
    clock.current = to.starts[step] + progress * (to.end(step) - to.starts[step]);
    setSpeed(next);
  };

  const pick = (id: string) => {
    if (guess) return;
    setGuess(id);
    if (id === play.shot) onSolved();
  };

  const testing = !!quiz && quiz.pick === null; // the answer is still hidden
  const lookingBack = !!quiz && quiz.pick !== null && look === "freeze";
  // What was open: the player who ends up with the shot in this read, marked where he gets it.
  // It comes from the read as it is already written. Nothing is added for the defense.
  const openMark = (() => {
    if (!lookingBack || !reads) return null;
    const who = stage.ball[stage.ball.length - 1].actor;
    const path = stage.actors.find((a) => a.id === who)!.path;
    return (
      <g data-open-marks="" pointerEvents="none">
        <OpenMark from={spotAt(path, (reads.from + 1) / n)} to={spotAt(path, 1)} />
      </g>
    );
  })();
  const lookBtn = (on: boolean) => `min-h-[2.5rem] border px-3 py-1.5 text-sm font-semibold transition ${on ? "border-emerald-400 text-emerald-300" : "border-white/30 hover:border-btc-orange hover:text-btc-orange"}`;
  const hidden = (i: number) => testing && !!reads && i > reads.from;
  const ids = Object.keys(play.start).sort();
  const button = "min-h-[2.75rem] border border-white/20 px-4 py-2.5 text-sm font-semibold transition hover:border-btc-orange hover:text-btc-orange disabled:opacity-30 disabled:hover:border-white/20 disabled:hover:text-inherit";
  const main = "bg-btc-orange px-5 py-2.5 text-sm font-semibold text-btc-black transition hover:bg-btc-white disabled:opacity-40 disabled:hover:bg-btc-orange";

  return (
    <div ref={board} data-board-choices={quiz ? choices.length : undefined} className="game-top grid min-w-0 gap-x-6 gap-y-3 lg:gap-y-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {/* The buttons, the court and the controls are sized to fit one screen together.
          The court shrinks on a short window so nothing is pushed below the fold. */}
      <div data-choice-count={choices.length} className={`board-col min-w-0 lg:sticky lg:top-24 lg:self-start ${quiz ? "is-test" : ""}`}>
        {quiz ? null : (
          <div className={`mb-2 grid gap-2 ${reads ? "grid-cols-2" : ""}`}>
          {!started ? (
            <button
              type="button"
              onClick={() => {
                toBoard();
                goTo(0);
              }}
              className={`${main} w-full py-3 text-sm sm:text-base`}
            >
              {reads ? "Step 1: Run the play" : "Run the play"}
            </button>
          ) : done ? (
            <button type="button" onClick={() => show(option)} className={`${main} w-full py-3 text-sm sm:text-base`}>
              {reads ? "Step 1: Run it again" : "Run it again"}
            </button>
          ) : (
            <button type="button" onClick={() => setPlaying((p) => !p)} className={`${main} w-full py-3 text-sm sm:text-base`}>
              {playing ? "Pause" : "Keep going"}
            </button>
          )}
            {reads ? (
              <button
                type="button"
                onClick={test}
                className={`w-full border-2 border-btc-orange bg-btc-orange/10 px-3 py-1.5 text-left transition hover:bg-btc-orange hover:text-btc-black ${done ? "answer-pulse" : ""}`}
              >
                <span className="block text-sm font-semibold leading-tight sm:text-base">Step 2: Test me →</span>
                <span className="block text-xs leading-tight opacity-75">It freezes. You pick what is open.</span>
              </button>
            ) : null}
          </div>
        )}
        <figure className={`relative overflow-hidden border bg-[#0D1016] transition-colors ${quiz?.frozen && testing ? "border-btc-orange" : "border-white/10"}`}>
          {/* After a wrong answer the court runs the right read. The label sits on the court so the
              playback is never taken for the athlete's own answer (Coach T, 2026-12-10). */}
          {missed && look === "end" ? (
            <p className="label pointer-events-none absolute left-2 top-2 z-10 border border-btc-orange bg-btc-black/90 px-2 py-1 text-btc-orange" data-testid="right-read-playback" aria-live="polite">
              The right read, not your answer
            </p>
          ) : null}
          <CourtStage play={stage} refs={refs} label={`${play.name}. ${steps.map((s) => s.say).join(" ")}`} over={openMark} />
          <figcaption className={`border-t border-white/10 ${quiz ? "hidden" : "px-4 py-2"}`}>
            <div className="grid grid-cols-[auto_1fr] items-start gap-3 lg:hidden">
              <span className="mono text-sm text-btc-orange">
                {started ? step + 1 : 0}/{n}
              </span>
              <span className="text-[0.95rem] leading-snug text-btc-white">
                {!started ? "Tap Run the play. It moves one step at a time." : steps[step].say}
              </span>
            </div>
            <OffenseRouteKey actors={stage.actors} />
          </figcaption>
        </figure>
        <div className={`mt-2 flex-wrap items-center gap-2 ${quiz ? "hidden" : "flex"}`}>
          <button type="button" onClick={() => goTo(step - 1)} disabled={!started || step === 0 || testing} className={button}>
            Back a step
          </button>
          <button type="button" onClick={() => goTo(step + 1)} disabled={!started || step >= n - 1 || testing} className={button}>
            Next step
          </button>
          <button
            type="button"
            onClick={() => changeSpeed(speed === "teach" ? "game" : "teach")}
            aria-pressed={speed === "game"}
            className="ml-auto mono min-h-[2.75rem] border border-white/15 px-3 py-2.5 text-xs text-btc-white/75 transition hover:border-btc-orange hover:text-btc-orange"
          >
            {SPEEDS[speed].name}
          </button>
        </div>
        {reads && !quiz ? (
          <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-btc-white/60 lg:hidden">
            <span className="inline-flex items-center gap-2">
              <span className="h-3 w-3 rounded-full border-2 border-[#C9CED8]" aria-hidden="true" /> Defense. X1 guards 1, X2 guards 2, and so on.
            </span>
          </p>
        ) : null}
      </div>

      <div className="min-w-0">
        {quiz && reads ? (
          <div className={`board-read-card border-2 border-btc-orange bg-btc-black px-4 py-3 sm:px-5 sm:py-5 [@media(max-height:640px)]:!py-3 ${quiz.frozen && quiz.pick === null ? "answer-pulse" : ""}`} aria-live="polite">
            <GameBar exit="The play" onExit={leaveTest} title={play.name} right={
                <>
                  {onClock && quiz.frozen && quiz.pick === null && seconds !== null ? <ShotClock key={`${option}-${answered}-${mode}`} seconds={seconds} from={frozeAt} /> : null}
                  <span>
                    Read {Math.min(totalReads, answered + (quiz.pick === null ? 1 : 0))} of {totalReads}
                  </span>
                </>
              } />
            {!quiz.frozen && quiz.pick === null ? (
              <>
                <p className="display mt-2 text-3xl leading-tight md:text-4xl">Watch the defense.</p>
                <p className="mt-2 text-base text-btc-white/70">{seconds === null ? "The play will freeze. Take your time and make the read." : `The play will freeze. Then you have ${seconds} seconds to make the read.`}</p>
                <label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-btc-white/70">
                  <span className="label text-btc-orange">Clock</span>
                  <select value={mode} onChange={(e) => setMode(e.target.value as ClockModeId)} className="min-h-[2.25rem] border border-white/25 bg-btc-black px-2 text-sm font-semibold text-btc-white">
                    {CLOCK_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                        {m.seconds === null ? " (no clock)" : ` (${secondsFor(m.id, "text")}s)`}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                {onClock ? (
                  <div className="mt-2 flex items-center gap-3" role="timer" aria-label={`${seconds} seconds to answer`} key={`${option}-${answered}-${mode}`}>
                    <div className="h-1.5 flex-1 overflow-hidden bg-white/15">
                      <div className="read-clock h-full bg-btc-orange" style={{ animationDuration: `${seconds}s` }} />
                    </div>
                  </div>
                ) : null}
                <p key="ask" className="quiz-pop display mt-1 text-3xl leading-tight text-btc-orange sm:mt-3 sm:text-4xl md:text-5xl [@media(max-height:640px)]:!mt-1 [@media(max-height:640px)]:!text-3xl">What is open?</p>
                {quiz.pick === null ? <p className="mt-2 hidden text-base text-btc-white/80 sm:block [@media(max-height:640px)]:!hidden">Look at where the defenders are. Tap your answer.</p> : null}
                <div className="board-read-options mt-2 grid gap-2 sm:mt-4 sm:gap-3 [@media(max-height:640px)]:!mt-2 [@media(max-height:640px)]:!gap-2">
                  {quiz.order.map((i, n) => {
                    const right = quiz.pick !== null && i === (rightPick ? quiz.pick : option);
                    const wrong = quiz.pick === i && !rightPick;
                    // once answered, only the right answer and the one they picked stay, to leave room for what is next
                    if (quiz.pick !== null && !right && !wrong) return null;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => answer(i)}
                        disabled={quiz.pick !== null}
                        className={`grid min-h-11 grid-cols-[2rem_1fr] items-center gap-3 border-2 px-3 py-2.5 text-left text-[0.95rem] font-semibold leading-snug transition sm:px-4 sm:py-3 sm:text-base md:py-4 md:text-lg [@media(max-height:640px)]:!py-2 [@media(max-height:640px)]:!text-[0.95rem] ${
                          right
                            ? "border-emerald-400 bg-emerald-400/15 text-emerald-300"
                            : wrong
                              ? "border-red-400 bg-red-400/10 text-red-300"
                              : "border-white/30 bg-white/5 text-btc-white hover:border-btc-orange hover:bg-btc-orange/10 disabled:opacity-40 disabled:hover:border-white/30 disabled:hover:bg-white/5"
                        }`}
                      >
                        <span className="mono text-sm opacity-60">{String.fromCharCode(65 + n)}</span>
                        <span>{choices[i].open}</span>
                      </button>
                    );
                  })}
                </div>
                {quiz.pick !== null ? (
                  <>
                    <p className="mt-4 text-base leading-relaxed text-btc-white/85">
                      <span className={`font-semibold ${rightPick ? "text-emerald-300" : "text-btc-orange"}`}>{rightPick ? "That is the read." : quiz.pick === TIMED_OUT ? "Out of time. The defense recovered." : "Not this time."}</span>{" "}
                      {useCounter
                        ? reads.options[option].counter?.why
                        : `${reads.options[option].see}, so ${reads.options[option].open.toLowerCase()}.`} Watch it finish.
                    </p>
                    {allSeen ? (
                      <>
                        <p className="mt-3 text-sm font-semibold text-emerald-300">You have seen every read on this play.</p>
                        <div className="mt-3 grid gap-2">
                          <button type="button" onClick={onNext} className={`${main} answer-pulse w-full py-3 text-base`}>
                            Next play: {next.name} →
                          </button>
                          <button type="button" onClick={test} className={`${button} w-full`}>
                            Run these reads again
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" onClick={test} className={main}>
                          Next read ({answered + 1} of {totalReads})
                        </button>
                        <button type="button" onClick={leaveTest} className={button}>
                          Back to the play
                        </button>
                      </div>
                    )}
                    {/* Look back at it on the court. Watching never changes a score and is never saved. */}
                    <div className="mt-3 border-t border-white/10 pt-3" role="group" aria-label="See it on the court">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={showFreeze} aria-pressed={lookingBack} className={lookBtn(lookingBack)}>
                          What the defense showed
                        </button>
                        <button type="button" onClick={replayRead} className={lookBtn(false)}>
                          Replay the read
                        </button>
                      </div>
                      {lookingBack ? (
                        <p className="mt-2 text-sm text-btc-white/70" aria-live="polite">
                          On the court: the freeze. The green ring is what was open.
                        </p>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </>
            )}
          </div>
        ) : (
          <>
        <div className="label text-btc-orange">
          {categories[play.category].name} · {LEVEL[play.level]} · {play.entry}
          {play.timeout ? <span className="ml-2 border border-btc-orange/60 px-1.5 py-0.5 text-btc-orange">Good out of a timeout</span> : null}
        </div>
        <h3 className="display mt-2 text-4xl md:text-5xl">{play.name}</h3>
        <p className="mt-3 text-base leading-relaxed text-btc-white/80">
          <span className="text-btc-white">What it gets you:</span> {play.goal}
        </p>

        <div className="mt-4">
          <Link href={drillHref(play.id)} className="mono inline-block min-h-[44px] border border-white/25 px-3 py-2.5 text-sm text-btc-white transition hover:border-btc-orange focus-visible:outline focus-visible:outline-btc-orange" data-testid="play-drill-link">
            Practice the reads as a player <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="mt-4">
          <div className="label">Built from</div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {play.actions.map((a, i) =>
              studyLinks[a] ? (
                <li key={i}>
                  <a
                    href={studyLinks[a]}
                    title={`Study ${a}`}
                    className="mono block border border-btc-orange/50 px-2.5 py-1 text-xs text-btc-orange transition hover:bg-btc-orange hover:text-btc-black"
                  >
                    {a} <span aria-hidden="true">↓</span>
                  </a>
                </li>
              ) : (
                <li key={i} className="mono border border-white/15 px-2.5 py-1 text-xs text-btc-white/80">
                  {a}
                </li>
              ),
            )}
          </ul>
        </div>

        <ol className="mt-5 grid gap-px border border-white/10 bg-white/10">
          {steps.map((s, i) => {
            const on = started && i === step;
            const past = started && (i < step || done);
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  disabled={testing}
                  aria-current={on ? "step" : undefined}
                  className={`grid w-full grid-cols-[1.75rem_1fr] gap-3 px-4 py-3 text-left transition ${
                    on ? "bg-btc-orange/15" : "bg-btc-black hover:bg-white/5 disabled:hover:bg-btc-black"
                  }`}
                >
                  <span className={`mono text-sm ${on ? "text-btc-orange" : past ? "text-btc-white/70" : "text-btc-white/35"}`}>{i + 1}</span>
                  <span className={`text-[0.95rem] leading-snug ${on ? "text-btc-white" : past ? "text-btc-white/75" : "text-btc-white/60"}`}>
                    {hidden(i) ? "Make the read first." : s.say}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {reads ? (
          <div className="mt-5 border border-btc-orange/40 bg-btc-black px-4 py-4" aria-live="polite">
            <div className="label text-btc-orange">Read the defense</div>
            <p className="mt-2 text-sm leading-relaxed text-btc-white/70">Knowing the play is step one. The defense decides what is open. Tap a card to watch the defense guard it that way. When you are ready, tap Step 2: Test me above the court.</p>
            <div className={`mt-3 grid gap-2 ${testing ? "hidden" : ""}`}>
              {reads.options.map((r, i) => {
                const on = !quiz && started && i === option;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => show(i)}
                    className={`border px-3 py-2.5 text-left transition ${on ? "border-btc-orange bg-btc-orange/10" : "border-white/15 hover:border-white/40"}`}
                  >
                    <span className="mono block text-xs text-btc-white/50">If</span>
                    <span className="block text-sm text-btc-white">{r.see}</span>
                    <span className="mono mt-1 block text-xs text-btc-white/50">Then</span>
                    <span className="block text-sm text-btc-orange">{r.open}</span>
                  </button>
                );
              })}
            </div>

            {solved ? <p className="mono mt-3 text-xs text-emerald-300">You already made this read. Test yourself again, the defense changes.</p> : null}
          </div>
        ) : (
          <div className="mt-5 border border-white/10 bg-btc-black px-4 py-4" aria-live="polite">
            <div className="label text-btc-orange">Check yourself</div>
            {!done && !guess ? (
              <p className="mt-2 text-sm text-btc-white/60">Run the play to the end, then answer.</p>
            ) : (
              <>
                <p className="mt-2 text-base text-btc-white">Who ends up with the shot?</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {ids.map((id) => {
                    const right = guess && id === play.shot;
                    const wrong = guess === id && id !== play.shot;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => pick(id)}
                        disabled={!!guess}
                        className={`mono h-11 w-11 border text-base font-semibold transition ${
                          right
                            ? "border-emerald-400 bg-emerald-400/15 text-emerald-300"
                            : wrong
                              ? "border-red-400 bg-red-400/10 text-red-300"
                              : "border-white/20 text-btc-white hover:border-btc-orange hover:text-btc-orange disabled:opacity-40 disabled:hover:border-white/20 disabled:hover:text-btc-white"
                        }`}
                      >
                        {id}
                      </button>
                    );
                  })}
                </div>
                {guess ? (
                  <p className="mt-3 text-sm leading-relaxed text-btc-white/80">
                    <span className={guess === play.shot ? "text-emerald-300" : "text-btc-orange"}>{guess === play.shot ? "That is the read." : `It is ${play.shot}.`}</span> {play.goal}
                  </p>
                ) : null}
              </>
            )}
            {solved && !guess ? <p className="mono mt-3 text-xs text-emerald-300">You already got this one.</p> : null}
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}

// studyLinks: for each action name, the link to its Study hall entry (worked out on the server).
export default function PlayBoard({ studyLinks = {} }: { studyLinks?: Record<string, string> }) {
  const [category, setCategory] = useState<Category>("half");
  const [playId, setPlayId] = useState(plays.find((p) => p.category === "half" && p.level === 1)!.id);
  const [solved, setSolved] = useState<string[]>([]);

  useEffect(() => setSolved(loadSolved()), []);

  const list = useMemo(() => plays.filter((p) => p.category === category).sort((a, b) => a.level - b.level), [category]);
  const play = plays.find((p) => p.id === playId) ?? list[0];

  const markSolved = (id: string) =>
    setSolved((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        device.set(KEY, JSON.stringify(next));
      } catch {
        // private browsing: progress just does not save
      }
      return next;
    });

  // The play after this one: the next in this group, then the first play of the next group.
  const at = list.findIndex((p) => p.id === play.id);
  const nextPlay = useMemo(() => {
    if (at >= 0 && at < list.length - 1) return list[at + 1];
    const c = ORDER[(ORDER.indexOf(category) + 1) % ORDER.length];
    return plays.filter((p) => p.category === c).sort((a, b) => a.level - b.level)[0];
  }, [at, list, category]);
  const [auto, setAuto] = useState(false);
  const [startKey, setStartKey] = useState(0); // bumping this restarts the board from the top
  const goNext = () => {
    setAuto(true);
    setCategory(nextPlay.category);
    setPlayId(nextPlay.id);
  };

  const choose = (c: Category) => {
    setAuto(false);
    setCategory(c);
    setPlayId(plays.filter((p) => p.category === c).sort((a, b) => a.level - b.level)[0].id);
  };

  return (
    <div className="scanline border border-white/10 bg-btc-dim px-5 py-8 md:px-10 md:py-10">
      <GameTitle
        label="5 on 5"
        title="The Chalkboard."
        stat={
          <>
            <span className="text-btc-orange">{solved.filter((id) => plays.some((p) => p.id === id)).length}</span> of {plays.length} plays read
          </>
        }
      />
      {/* The one obvious way in. It runs the selected play and brings the court into view. */}
      <HowTo
        className="mt-5"
        steps={["Watch the play run.", "Tap Test me.", "The play freezes and you pick who is open."]}
        start={solved.length > 0 ? "Keep playing" : "Start the game"}
        onStart={() => {
          setAuto(true);
          setStartKey((k) => k + 1);
        }}
      />

      <p className="mt-4 max-w-2xl text-base leading-relaxed text-btc-white/80">
        When a coach draws a play in a timeout, you get about ten seconds to understand it. Every play is built from a few actions. Learn the actions and you can read any play. Watch each one a step at a time, then run it at game speed. The numbers are positions: 1 point guard, 2 shooting guard, 3 small forward, 4 power forward, 5 center.
      </p>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-btc-white/60">
        Spots on the floor used in the steps: top, slot, wing, corner, elbow, block, and dunker spot. The slot is the spot above the wing, in line with the edge of the lane.
      </p>

      <div role="tablist" aria-label="Play type" className="mt-6 grid grid-cols-2 gap-px border border-white/10 bg-white/10 md:grid-cols-5">
        {ORDER.map((c) => {
          const on = c === category;
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => choose(c)}
              className={`px-4 py-3 text-left transition ${on ? "bg-btc-orange text-btc-black" : "bg-btc-black text-btc-white hover:bg-white/5"}`}
            >
              <span className="block text-sm font-semibold">{categories[c].name}</span>
              <span className={`mono block text-xs ${on ? "text-btc-black/70" : "text-btc-white/50"}`}>{plays.filter((p) => p.category === c).length} plays</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-btc-white/60">{categories[category].about}</p>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {list.map((p) => {
          const on = p.id === play.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setAuto(false);
                setPlayId(p.id);
              }}
              aria-pressed={on}
              className={`shrink-0 border px-4 py-2.5 text-left transition ${
                on ? "border-btc-orange bg-btc-orange/10" : "border-white/15 bg-btc-black hover:border-white/40"
              }`}
            >
              <span className="mono block text-xs text-btc-white/50">
                {LEVEL[p.level]}
                {p.reads ? " · reads" : ""}
                {solved.includes(p.id) ? <span className="text-emerald-300"> · done</span> : null}
              </span>
              <span className={`block text-sm font-semibold ${on ? "text-btc-orange" : "text-btc-white"}`}>{p.name}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        <Board key={`${play.id}-${startKey}`} play={play} solved={solved.includes(play.id)} onSolved={() => markSolved(play.id)} next={nextPlay} onNext={goNext} autoRun={auto} studyLinks={studyLinks} />
      </div>
    </div>
  );
}
