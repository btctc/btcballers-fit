"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import CourtFace from "@/components/CourtFace";
import CourtStage, { BALL_OFFSET, RIM, SHOT_MS, ballAt, makeStageRefs, paintPlay, paintShot, sampleRoutes, type StagePlay } from "@/components/CourtStage";
import { courtClip } from "@/lib/courtPlayback";
import { listProfiles, onProfileChange } from "@/lib/device";
import { assignedActor, drawScene, levelFor, levels, playPossession, possessionsPerMatch, scoreOf, type Level, type Match, type PossessionResult, type Seats } from "@/lib/threeOnThreeOpponent";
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
const ASSIGNMENT_MS = 1800;

function MatchCourt({ stage, actor, running, assignment, shot, onEnd }: {
  stage: StagePlay;
  actor: string;
  running: boolean;
  assignment?: CourtAssignment;
  shot?: PossessionResult;
  onEnd: () => void;
}) {
  const [refs] = useState(makeStageRefs);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; }, [onEnd]);

  useEffect(() => {
    const routes = sampleRoutes(stage.actors);
    const ball = shot ? ballAt(stage, 1) : null;
    const paint = (t: number, progress: number) => {
      paintPlay(stage, refs, routes, t);
      if (!shot || !ball || progress < 0) return;
      if (shot.made) {
        paintShot(refs, ball, progress, shot.side === "defense");
        return;
      }
      const fromX = ball[0] + BALL_OFFSET[0];
      const fromY = ball[1] + BALL_OFFSET[1];
      const hit = Math.min(1, progress / .7);
      const carom = Math.max(0, (progress - .7) / .3);
      const direction = ball[0] < RIM[0] ? 1 : -1;
      refs.ball?.setAttribute("transform", `translate(${fromX + (RIM[0] - fromX) * hit + 28 * direction * carom},${fromY + (RIM[1] - fromY) * hit - 24 * carom})`);
    };
    if (!running || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(assignment ? 0 : 1, 1);
      if (running) end.current();
      return;
    }

    const moved = stage.actors.some(({ path }) => path.some(([x, y]) => x !== path[0][0] || y !== path[0][1]));
    const clip = courtClip(stage.actors.map((a) => a.path), stage.beatMs, 0, 1);
    const travel = moved || stage.ball.length > 1 ? clip.duration : 0;
    const release = travel + (shot?.made ? 0 : 180);
    const duration = shot ? release + SHOT_MS : travel;
    let start: number | undefined;
    let raf = 0;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      paint(travel ? clip.position(Math.min(travel, elapsed)) : 1, Math.min(1, (elapsed - release) / SHOT_MS));
      if (elapsed < duration) raf = requestAnimationFrame(tick);
      else end.current();
    };
    paint(0, -1);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, refs, running, shot, assignment]);

  return (
    <figure className={base.figure}>
      <CourtStage
        play={stage}
        refs={refs}
        label={`Half court. Your player is ${actor.toUpperCase()}.`}
        you={actor}
        faces={{ [actor]: <CourtFace /> }}
        names={{ [actor]: actor.toUpperCase() }}
        labelSide={{ [actor]: "top" }}
      />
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

type Phase = "intro" | "setup" | "read" | "move" | "finish" | "feedback" | "final";
type ActiveMatch = Match & { ranked: boolean; id: string; initialRating: number };
type MatchState = { phase: Phase; results: PossessionResult[]; replay: number };
const first: MatchState = { phase: "intro", results: [], replay: 0 };
const playing: Partial<Record<Phase, Phase>> = { setup: "read", move: "finish", finish: "feedback" };

function startPossession(state: MatchState, turn: number): MatchState {
  return state.phase === "intro" && state.results.length === turn ? { ...state, phase: "setup" } : state;
}

function resultLabel(result: PossessionResult) {
  if (result.side === "offense") return result.made ? `You score ${result.points}` : "No basket";
  return result.made ? `CPU scores ${result.points}` : "Defensive stop";
}

export default function ThreeOnThreeOpponent() {
  const profileId = useSyncExternalStore(onProfileChange, activeProfile, getDefaultProfile);
  return <OpponentGame key={profileId} profileId={profileId} />;
}

function OpponentGame({ profileId }: { profileId: string }) {
  const rank = useSyncExternalStore(onRankChange, () => JSON.stringify(loadRank(profileId)), () => "");
  const ladder = useMemo(() => rank ? JSON.parse(rank) as typeof emptyRank : emptyRank, [rank]);
  const [mode, setMode] = useState<"ranked" | "practice">("ranked");
  const [level, setLevel] = useState<Level>("Varsity");
  const [seats, setSeats] = useState<Seats>({ offense: 0, defense: 0 });
  const [match, setMatch] = useState<ActiveMatch | null>(null);
  const [state, setState] = useState<MatchState>(first);
  const [saved, setSaved] = useState(true);
  const focus = useRef<HTMLHeadingElement>(null);
  const { phase, results, replay } = state;
  const turn = phase === "intro" || phase === "setup" || phase === "read" ? results.length : Math.max(0, results.length - 1);
  const current = useMemo(() => match ? drawScene(match, turn, results.slice(0, turn)) : null, [match, turn, results]);
  const side = current?.scene.side;
  const read = current && match ? current.scene.reads[match.seats[current.scene.side]] : null;
  const role = current && match ? current.scene.roles[match.seats[current.scene.side]] : undefined;
  const answer = phase === "move" || phase === "finish" || phase === "feedback" ? results.at(-1) : undefined;
  const score = scoreOf(results.slice(0, (phase === "move" || phase === "finish") && replay === 0 ? -1 : undefined));
  const opponent = mode === "ranked" ? levelFor(ladder.rating) : level;
  const live = !!match && phase !== "final";

  useLayoutEffect(() => {
    if (!match) return;
    if (phase === "intro" || phase === "read" || phase === "final") {
      // Starting from the bottom of the lobby can carry over a scroll offset.
      // Reset after the new court has been laid out, before offering its choices.
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    if (phase === "read" || phase === "feedback" || phase === "final") focus.current?.focus({ preventScroll: true });
  }, [match, phase, turn]);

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
    const next = playing[phase];
    if (!next) return;
    setState((prev) => prev.phase === phase && prev.replay === replay ? { ...prev, phase: next } : prev);
  };

  const pick = (choice: 0 | 1) => {
    if (!match) return;
    setState((prev) => prev.phase !== "read" || prev.results.length !== turn ? prev : {
      ...prev, phase: "move", results: [...prev.results, playPossession(match, turn, prev.results, choice)],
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
    <div className={`${base.game} ${styles.game}`} data-live={live} data-match="true" data-phase={phase} data-testid="opponent-game">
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
                {results.map((result, i) => <li key={i}><p className="label">{i + 1} · {result.coverage}</p><strong>{resultLabel(result)}</strong><p>{result.read.why}</p></li>)}
              </ol>
              <button type="button" className={base.primary} onClick={() => { setMatch(null); setState(first); }}>Back to match setup</button>
            </section>
          ) : current && read && side && role ? (
            <div className={base.grid}>
              <div className={styles.court}>
                <p className={base.context}>{current.scene.action}<span>{current.actor.toUpperCase()} · {role}</span></p>
                <MatchCourt
                  key={`${turn}:${phase}:${replay}`}
                  stage={phase === "move" && answer ? answer.play : answer ? answer.finish : current.setup}
                  actor={current.actor}
                  assignment={phase === "intro" ? { side, role } : undefined}
                  running={!!playing[phase]}
                  shot={phase === "finish" || phase === "feedback" ? answer : undefined}
                  onEnd={settle}
                />
              </div>
              <section className={base.panel} aria-label="Possession controls">
                {phase === "intro" ? (
                  <>
                    <h2>Find your player</h2>
                    <button className={base.secondary} type="button" onClick={() => setState((prev) => startPossession(prev, turn))}>Start play</button>
                  </>
                ) : phase === "read" ? (
                  <>
                    <h2 tabIndex={-1} ref={focus}>{side === "defense" ? "How do you guard it?" : "What’s your move?"}</h2>
                    <div className={base.options} role="group" aria-label="Choose your move">
                      {read.choices.map((choice, i) => (
                        <button key={choice.label} type="button" onClick={() => pick(i as 0 | 1)}><span>{choice.label}</span><span aria-hidden="true">›</span></button>
                      ))}
                    </div>
                  </>
                ) : phase === "feedback" && answer ? (
                  <>
                    <p className="label" role="status">{resultLabel(answer)}</p>
                    <h2 tabIndex={-1} ref={focus}>{answer.read.result}</h2>
                    <p>{answer.read.why}</p>
                    <p className={styles.details}>{answer.action}</p>
                    <div className={base.actions}>
                      <button className={base.primary} type="button" onClick={next}>{results.length === possessionsPerMatch ? "See final score" : "Next possession"}</button>
                      <button className={base.secondary} type="button" onClick={() => setState({ ...state, phase: "move", replay: replay + 1 })}>Replay</button>
                    </div>
                  </>
                ) : (
                  <>
                    <h2>{phase === "setup" ? "Watch the action" : "Play it out"}</h2>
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
