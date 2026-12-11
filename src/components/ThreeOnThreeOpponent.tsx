"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import CourtFace from "@/components/CourtFace";
import CourtStage, { BALL_OFFSET, RIM, SHOT_MS, ballAt, makeStageRefs, paintPlay, paintShot, sampleRoutes, type StagePlay } from "@/components/CourtStage";
import { courtClip } from "@/lib/courtPlayback";
import { useJerseyMark } from "@/lib/useNickname";
import { listProfiles, onProfileChange } from "@/lib/device";
import { assignedActor, drawScene, levelFor, levels, nextRead, playPossession, possessionsPerMatch, scoreOf, type Level, type Match, type PossessionResult, type Seats } from "@/lib/threeOnThreeOpponent";
import { emptyRank, loadRank, onRankChange, saveRankedMatch } from "@/lib/threeOnThreeRank";
import type { Role, Side } from "@/lib/threeOnThree";
import base from "./ThreeOnThree.module.css";
import styles from "./ThreeOnThreeOpponent.module.css";

const names = { offense: ["Guard", "Screener", "Spacer"], defense: ["On-ball", "Screen", "Help"] };
const levelDetails = { Rookie: "Basic reads and shorter closeouts", Varsity: "One pass away and quicker closeouts", Elite: "Reads the far side and repeats actions that work" };
const activeProfile = () => listProfiles().active.id;
const getDefaultProfile = () => "main";

type CourtAssignment = { side: Side; role: string };
const assignmentLabel = (side: Side) => side === "offense" ? "Offense" : "Defense";
const ASSIGNMENT_MS = 2500;
const BUCKET_HOLD_MS = 550;
const REBOUND_MIN_MS = 1650;

function MatchCourt({ stage, actor, running, assignment, shot, rebounding, jerseyColor, onBucket, onEnd }: {
  stage: StagePlay;
  actor: string;
  running: boolean;
  assignment?: CourtAssignment;
  shot?: PossessionResult;
  rebounding: boolean;
  jerseyColor: string;
  onBucket: () => void;
  onEnd: () => void;
}) {
  const [refs] = useState(makeStageRefs);
  const end = useRef(onEnd);
  const score = useRef(onBucket);
  const bucket = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current = onEnd;
    score.current = onBucket;
  }, [onEnd, onBucket]);

  useEffect(() => {
    const routes = sampleRoutes(stage.actors);
    const ball = shot?.made ? ballAt(stage, 1) : null;
    const paint = (t: number, progress: number) => {
      paintPlay(stage, refs, routes, t);
      if (rebounding) {
        // Box-outs start while the shot is in flight. When the rim sends the ball
        // away, track it to the defender's hands without drawing a pass.
        const from = ballAt(stage, 0);
        const to = ballAt(stage, 1);
        const toRim = Math.min(1, Math.max(0, (t - .12) / .46));
        const toBoard = Math.min(1, Math.max(0, (t - .58) / .38));
        const x = (from[0] + BALL_OFFSET[0]) * (1 - toRim) + RIM[0] * (toRim - toBoard) + (to[0] + BALL_OFFSET[0]) * toBoard;
        const y = (from[1] + BALL_OFFSET[1]) * (1 - toRim) + RIM[1] * (toRim - toBoard) + (to[1] + BALL_OFFSET[1]) * toBoard;
        const scale = 1 + .36 * Math.sin(Math.PI * toRim) + .2 * Math.sin(Math.PI * toBoard);
        refs.ball?.setAttribute("transform", `translate(${x},${y}) scale(${scale})`);
      }
      if (shot && ball && progress >= 0) {
        paintShot(refs, ball, progress, shot.side === "defense");
        if (bucket.current && bucket.current.dataset.visible !== "true" && running && progress >= .76) {
          bucket.current.dataset.visible = "true";
          score.current();
        }
      }
    };
    if (!running || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(assignment ? 0 : 1, 1);
      if (running) end.current();
      return;
    }

    const moved = stage.actors.some(({ path }) => path.some(([x, y]) => x !== path[0][0] || y !== path[0][1]));
    const clip = courtClip(stage.actors.map((a) => a.path), stage.beatMs, 0, 1);
    const travel = moved || stage.ball.length > 1 ? clip.duration : 0;
    const duration = rebounding ? Math.max(REBOUND_MIN_MS, travel) : ball ? travel + SHOT_MS + BUCKET_HOLD_MS : travel;
    let start: number | undefined;
    let raf = 0;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      const t = rebounding ? Math.min(1, elapsed / duration) : travel ? clip.position(Math.min(travel, elapsed)) : 1;
      paint(t, Math.min(1, (elapsed - travel) / SHOT_MS));
      if (elapsed < duration) raf = requestAnimationFrame(tick);
      else end.current();
    };
    paint(0, -1);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, refs, running, shot, assignment, rebounding]);

  return (
    <figure className={base.figure} data-rebounding={rebounding || undefined}>
      <CourtStage
        play={stage}
        refs={refs}
        label={`Half court. Your player is ${actor.toUpperCase()}.`}
        you={actor}
        faces={{ [actor]: <CourtFace /> }}
        names={{ [actor]: actor.toUpperCase() }}
        labelSide={{ [actor]: "top" }}
      />
      {shot?.made && (
        <div ref={bucket} className={styles.bucket} data-still={!running} aria-hidden="true">
          <span className="display" style={{ color: shot.side === "offense" ? jerseyColor : "#fff" }}>
            {shot.side === "offense" ? "BUCKET" : "CPU BUCKET"}
          </span>
        </div>
      )}
      {assignment && (
        <div className={styles.assignment} data-side={assignment.side} role="status" aria-atomic="true">
          <div className={styles.assignmentCard}>
            <strong className="display">{assignmentLabel(assignment.side)}</strong>
            <span>{actor.toUpperCase()} · {assignment.role}</span>
          </div>
        </div>
      )}
    </figure>
  );
}

type Phase = "intro" | "setup" | "read" | "advance" | "follow-up" | "replay-opening" | "move" | "finish" | "rebound" | "feedback" | "final";
type ActiveMatch = Match & { ranked: boolean; id: string; initialRating: number };
type MatchState = { phase: Phase; results: PossessionResult[]; replay: number; firstChoice?: number; shownScore?: number };
const first: MatchState = { phase: "intro", results: [], replay: 0 };
const playing: Partial<Record<Phase, Phase>> = {
  setup: "read", advance: "follow-up", "replay-opening": "move", move: "finish", finish: "feedback", rebound: "feedback",
};

function startPossession(state: MatchState, turn: number): MatchState {
  return state.phase === "intro" && state.results.length === turn ? { ...state, phase: "setup" } : state;
}

function resultLabel(result: PossessionResult) {
  if (result.rebound) {
    const defender = result.rebound.by.toUpperCase();
    return result.side === "defense" ? `Defensive rebound · ${defender}` : `Missed shot · ${defender} rebounds`;
  }
  return result.side === "offense" ? `You score ${result.points}` : `CPU scores ${result.points}`;
}

export default function ThreeOnThreeOpponent() {
  const profileId = useSyncExternalStore(onProfileChange, activeProfile, getDefaultProfile);
  return <OpponentGame key={profileId} profileId={profileId} />;
}

function OpponentGame({ profileId }: { profileId: string }) {
  const { color: jerseyColor } = useJerseyMark();
  const rank = useSyncExternalStore(onRankChange, () => JSON.stringify(loadRank(profileId)), () => "");
  const ladder = useMemo(() => rank ? JSON.parse(rank) as typeof emptyRank : emptyRank, [rank]);
  const [mode, setMode] = useState<"ranked" | "practice">("ranked");
  const [level, setLevel] = useState<Level>("Varsity");
  const [seats, setSeats] = useState<Seats>({ offense: 0, defense: 0 });
  const [match, setMatch] = useState<ActiveMatch | null>(null);
  const [state, setState] = useState<MatchState>(first);
  const [saved, setSaved] = useState(true);
  const focus = useRef<HTMLHeadingElement>(null);
  const { phase, results, replay, firstChoice } = state;
  const choosing = phase === "read" || phase === "follow-up";
  const waitingForRead = phase === "intro" || phase === "setup" || phase === "advance" || choosing;
  const turn = waitingForRead ? results.length : Math.max(0, results.length - 1);
  const current = useMemo(() => match ? drawScene(match, turn, results.slice(0, turn)) : null, [match, turn, results]);
  const follow = useMemo(() => match && firstChoice !== undefined && (phase === "advance" || phase === "follow-up")
    ? nextRead(match, turn, results, firstChoice)
    : null, [match, turn, results, firstChoice, phase]);
  const side = current?.scene.side;
  const choices = follow?.choices ?? current?.choices;
  const role = current && match ? current.scene.roles[match.seats[current.scene.side]] : undefined;
  const resolving = phase === "replay-opening" || phase === "move" || phase === "finish" || phase === "rebound";
  const answer = resolving || phase === "feedback" ? results.at(-1) : undefined;
  const board = phase === "rebound" || phase === "feedback" ? answer?.rebound : null;
  const stage = phase === "replay-opening" ? answer?.opening
    : phase === "move" ? answer?.play : board?.stage ?? answer?.finish ?? follow?.stage ?? current?.setup;
  const score = scoreOf(results.slice(0, resolving && replay === 0 && state.shownScore !== turn ? -1 : undefined));
  const opponent = mode === "ranked" ? levelFor(ladder.rating) : level;
  const live = !!match && phase !== "final";

  useLayoutEffect(() => {
    if (!match) return;
    if (phase === "intro" || choosing || phase === "final") {
      // Starting from the bottom of the lobby can carry over a scroll offset.
      // Reset after the new court has been laid out, before offering its choices.
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    if (choosing || phase === "feedback" || phase === "final") focus.current?.focus({ preventScroll: true });
  }, [match, phase, turn, choosing]);

  useEffect(() => {
    if (!match || phase !== "intro") return;
    const timeout = window.setTimeout(() => {
      setState((prev) => startPossession(prev, turn));
    }, ASSIGNMENT_MS);
    return () => window.clearTimeout(timeout);
  }, [match, phase, turn]);

  const begin = () => {
    const draw = crypto.getRandomValues(new Uint32Array(1))[0];
    setSaved(true);
    setMatch({ seed: draw, id: crypto.randomUUID(), level: opponent, ranked: mode === "ranked", seats, initialRating: ladder.rating });
    setState(first);
  };

  const settle = () => {
    const next = phase === "finish" && answer?.rebound ? "rebound" : playing[phase];
    if (!next) return;
    setState((prev) => prev.phase === phase && prev.replay === replay ? { ...prev, phase: next } : prev);
  };

  const showScore = () => {
    setState((prev) => prev.phase === "finish" && prev.replay === 0 && prev.results.length === turn + 1 && prev.shownScore !== turn
      ? { ...prev, shownScore: turn }
      : prev);
  };

  const pick = (choice: number) => {
    if (!match || !choices?.[choice]) return;
    setState((prev) => {
      if (prev.results.length !== turn || prev.phase !== phase || !choosing) return prev;
      if (prev.phase === "read" && current?.choices[choice]?.next) {
        return { ...prev, phase: "advance", firstChoice: choice };
      }
      const result = playPossession(match, turn, prev.results, prev.firstChoice ?? choice, prev.firstChoice === undefined ? undefined : choice);
      return { ...prev, phase: "move", firstChoice: undefined, results: [...prev.results, result] };
    });
  };

  const next = () => {
    if (!match || phase !== "feedback") return;
    if (results.length < possessionsPerMatch) {
      setState({ ...state, phase: "intro", replay: 0 });
      return;
    }
    if (match.ranked) {
      const ok = saveRankedMatch(profileId, { id: match.id, at: Date.now(), level: match.level, ...score });
      setSaved(ok);
    }
    setState({ ...state, phase: "final" });
  };

  return (
    <div className={`${base.game} ${styles.game}`} data-live={live} data-match="true" data-phase={phase} data-choices={choices?.length} data-testid="opponent-game">
      <header className={base.heading}>
        <Link href="/lab/3v3" className={base.back}>← 3 on 3 Lab</Link>
        <h1 className="display">Play vs. CPU</h1>
      </header>

      {!match ? (
        <div className={styles.lobby}>
          <section className={`${base.panel} ${styles.setup}`} aria-label="Match setup">
            <h2>Set up your game</h2>
            <p>Six possessions. You play three on offense and three on defense.</p>
            <fieldset className={base.field}>
              <legend>Mode</legend>
              <div className={`${base.roles} ${styles.modes}`}>
                <button type="button" aria-pressed={mode === "ranked"} onClick={() => setMode("ranked")}>Ranked</button>
                <button type="button" aria-pressed={mode === "practice"} onClick={() => setMode("practice")}>Practice</button>
              </div>
            </fieldset>
            {mode === "practice" ? (
              <fieldset className={base.field}>
                <legend>Opponent level</legend>
                <div className={base.roles}>
                  {levels.map((choice) => <button key={choice} type="button" aria-pressed={level === choice} onClick={() => setLevel(choice)}>{choice}</button>)}
                </div>
                <p className={styles.details}>{levelDetails[level]}</p>
              </fieldset>
            ) : <p className={styles.details}>Ranked matches pair you with a {opponent} opponent at your current rating.</p>}
            {(["offense", "defense"] as const).map((team) => (
              <fieldset className={base.field} key={team}>
                <legend>{team === "offense" ? "Offensive assignment" : "Defensive assignment"}</legend>
                <div className={base.roles}>
                  {names[team].map((name, i) => (
                    <button key={name} type="button" aria-pressed={seats[team] === i} onClick={() => setSeats({ ...seats, [team]: i as Role })}>
                      <span>{assignedActor(team, i as Role)}</span>{name}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <button className={base.primary} type="button" onClick={begin}>Start {mode === "ranked" ? "ranked" : "practice"} match</button>
          </section>
          <section className={`${base.panel} ${styles.rank}`} aria-label="Your local rank">
            <p className="label">Your rank</p>
            <h2>{levelFor(ladder.rating)} <span>{ladder.rating}</span></h2>
            <p>{ladder.wins} W · {ladder.losses} L · {ladder.draws} D</p>
            {ladder.recent.length > 0 && (
              <ol className={styles.history} aria-label="Recent ranked matches">
                {ladder.recent.map(({ id, you, cpu, level }) => <li key={id}><span>{you > cpu ? "Win" : you === cpu ? "Draw" : "Loss"} vs. {level}</span><strong>{you}–{cpu}</strong></li>)}
              </ol>
            )}
            <p className={styles.details}>Rank and match history are saved on this device.</p>
          </section>
        </div>
      ) : (
        <>
          <div className={`${base.score} ${styles.score}`} aria-label="Score">
            <div><p className="label">You</p><p className={base.scoreValue}>{score.you}</p></div>
            <div><p className="label">CPU · {match.level}</p><p className={base.scoreValue}>{score.cpu}</p></div>
            <div className={styles.progress} data-side={phase === "final" ? undefined : side}>
              <p className="label">{phase === "final" ? "Final" : `Possession ${turn + 1} / ${possessionsPerMatch}`}</p>
              <p>{phase === "final" ? (match.ranked ? "Ranked" : "Practice") : side && assignmentLabel(side)}</p>
            </div>
          </div>

          {phase === "final" ? (
            <section className={base.summary}>
              <h2 className="display" tabIndex={-1} ref={focus}>{score.you > score.cpu ? "You win" : score.you < score.cpu ? "CPU wins" : "Draw"}</h2>
              <p>{match.ranked ? saved ? `Rating ${match.initialRating} → ${ladder.rating} · ${levelFor(ladder.rating)}` : "This device couldn’t save the ranked result." : "Practice match complete."}</p>
              <ol className={base.recap}>
                {results.map((result, i) => (
                  <li key={i}>
                    <p className="label">{i + 1} · {result.coverage}</p>
                    <strong>{resultLabel(result)}</strong>
                    <p>{result.read.won ? "Correct read." : "Missed read."} {result.read.why}</p>
                  </li>
                ))}
              </ol>
              <button type="button" className={base.primary} onClick={() => { setMatch(null); setState(first); }}>Back to match setup</button>
            </section>
          ) : current && choices && side && role && stage ? (
            <div className={base.grid}>
              <div className={styles.court}>
                <p className={base.context}>{current.scene.action}<span>{current.actor.toUpperCase()} · {role}</span></p>
                <MatchCourt
                  key={`${turn}:${phase}:${replay}`}
                  stage={stage}
                  actor={current.actor}
                  assignment={phase === "intro" ? { side, role } : undefined}
                  running={!!playing[phase]}
                  shot={(phase === "finish" || phase === "feedback") && answer?.made ? answer : undefined}
                  rebounding={phase === "rebound"}
                  jerseyColor={jerseyColor}
                  onBucket={showScore}
                  onEnd={settle}
                />
              </div>
              <section className={base.panel} aria-label="Possession controls">
                {phase === "intro" ? (
                  <>
                    <h2>Find your player</h2>
                    <button className={base.secondary} type="button" onClick={() => setState((prev) => startPossession(prev, turn))}>Start play</button>
                  </>
                ) : choosing ? (
                  <>
                    <h2 tabIndex={-1} ref={focus}>{follow?.prompt ?? current.prompt ?? "What’s your move?"}</h2>
                    <div className={`${base.options} ${styles.choices}`} role="group" aria-label="Choose your move">
                      {choices.map((choice, i) => (
                        <button key={choice.label} type="button" onClick={() => pick(i)}><span>{choice.label}</span><span aria-hidden="true">›</span></button>
                      ))}
                    </div>
                  </>
                ) : phase === "feedback" && answer ? (
                  <>
                    <div className={styles.verdict} role="status">
                      <span data-correct={answer.read.won}>{answer.read.won ? "Correct read" : "Missed read"}</span>
                      <span>{resultLabel(answer)}</span>
                    </div>
                    <h2 tabIndex={-1} ref={focus}>{answer.read.result}</h2>
                    <p>
                      {answer.read.why}
                      {answer.betterRead && <><br /><strong>Next time</strong> {answer.betterRead}.</>}
                    </p>
                    <div className={base.actions}>
                      <button className={base.primary} type="button" onClick={next}>{results.length === possessionsPerMatch ? "See final score" : "Next possession"}</button>
                      <button className={base.secondary} type="button" onClick={() => setState({ ...state, phase: answer.opening ? "replay-opening" : "move", replay: replay + 1 })}>Replay</button>
                    </div>
                  </>
                ) : (
                  <>
                    <h2>{phase === "setup" ? "Watch the action" : phase === "rebound" ? "Box out and rebound" : phase === "advance" ? "Watch the defense react" : "Play it out"}</h2>
                    {phase === "finish" && answer && <p>{answer.action}</p>}
                    <button className={base.secondary} type="button" onClick={settle}>Skip animation</button>
                  </>
                )}
              </section>
            </div>
          ) : null}
        </>
      )}
    </div>
  );

}
