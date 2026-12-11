"use client";

// One drill for every play, coverage read and practice game: pick an assignment, watch the
// action, read the frozen court, choose, watch what the choice leads to, then replay or go on.
// The data comes from src/lib/decisions.ts. The score is this session's only: it is not saved,
// and it does not touch mastery, badges, backups or assessment.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { courtClip } from "@/lib/courtPlayback";
import { fromThreeOnThreeReport, useThreeOnThreeReport } from "@/components/ThreeOnThreeReport";
import CourtFace from "@/components/CourtFace";
import CourtStage, { ballAt, CourtLegend, makeStageRefs, paintPlay, paintShot, sampleRoutes, SHOT_MS } from "@/components/CourtStage";
import { assignmentsOf, bestOf, READS_PER_ROUND, consequenceTimeline, decisionFor, freezeSpot, pickedChoice, playSession, sessionScore, sessionFor, setupTimeline, sideOf, spotAt, turnsOf, type Session, type SessionEvent, type Timeline } from "@/lib/decisions";
import { drillFor, rolesFor } from "@/lib/decisionLibrary";
import base from "./ThreeOnThree.module.css";
import own from "./DecisionDrill.module.css";

const LETTERS = ["A", "B", "C", "D"];
const idle = () => {};
const sideName = (side: "offense" | "defense") => (side === "offense" ? "Offense" : "Defense");
const show = (actor: string) => actor.toUpperCase();
const perRound = (count: number) => Math.min(count, READS_PER_ROUND);

function Court({ line, you, label, running, onEnd, cue, hint, onHint, shot = null }: { line: Timeline; you?: string; label: string; running: boolean; onEnd: () => void; cue?: [number, number] | null; hint: boolean; onHint?: () => void; shot?: "for" | "against" | null }) {
  const [refs] = useState(makeStageRefs);
  const routes = useMemo(() => sampleRoutes(line.stage.actors), [line.stage]);
  // The athlete's name sits on the side of the avatar with the most room, so it never lands on a defender.
  const side = useMemo((): "left" | "right" | "top" | "bottom" => {
    const me = you ? spotAt(line.stage, you, line.to) : null;
    if (!me) return "right";
    const others = line.stage.actors.filter((a) => a.id !== you).map((a) => spotAt(line.stage, a.id, line.to)!);
    const room = (dx: number, dy: number) => (me[0] + dx < 24 || me[0] + dx > 476 ? 0 : Math.min(...others.map((o) => Math.hypot(o[0] - me[0] - dx, o[1] - me[1] - dy))));
    const sides = [["right", room(42, 0)], ["left", room(-42, 0)], ["top", room(0, -34)], ["bottom", room(0, 38)]] as const;
    const candidates = me[1] > 462 ? sides.slice(0, 2) : sides;
    return candidates.reduce((best, x) => (x[1] > best[1] + 1 ? x : best))[0];
  }, [line, you]);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A right read on offense ends with the shot going in. Still or replayed, the ball rests in the rim.
    const shooter = shot ? ballAt(line.stage, line.to) : null;
    if (!running || reduced) {
      paintPlay(line.stage, refs, routes, line.to);
      if (shooter) paintShot(refs, shooter, 1, shot === "against");
      if (running) onEnd();
      return;
    }
    const clip = courtClip(line.stage.actors.filter((a) => a.team === "offense").map((a) => a.path), line.stage.beatMs, line.from, line.to, "teach");
    const total = clip.duration + (shooter ? SHOT_MS : 0);
    paintPlay(line.stage, refs, routes, line.from);
    let first: number | undefined;
    let frame = 0;
    const tick = (now: number) => {
      first ??= now;
      const elapsed = now - first;
      paintPlay(line.stage, refs, routes, clip.position(Math.min(elapsed, clip.duration)));
      if (shooter && elapsed > clip.duration) paintShot(refs, shooter, Math.min(1, (elapsed - clip.duration) / SHOT_MS), shot === "against");
      if (elapsed < total) frame = requestAnimationFrame(tick);
      else onEnd();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [line, refs, routes, running, onEnd, shot]);
  return (
    <figure className={base.figure}>
      <CourtStage
        play={line.stage}
        refs={refs}
        you={you}
        faces={you ? { [you]: <CourtFace /> } : undefined}
        names={you ? { [you]: show(you) } : undefined}
        labelSide={you ? { [you]: side } : undefined}
        label={label}
        under={cue ? <circle cx={cue[0]} cy={cue[1]} r="27" fill="#F4942A" fillOpacity=".12" stroke="#F4942A" strokeWidth="2.5" strokeDasharray="4 5" /> : null}
      />
      {onHint && (
        <button className={base.cueControl} type="button" aria-expanded={hint} aria-describedby={hint ? "drill-cue" : undefined} onClick={onHint}>
          {hint ? "Hide court cue" : "Show court cue"}
        </button>
      )}
      <CourtLegend actors={line.stage.actors} />
    </figure>
  );
}

// The drill is found by id here, on the device: its timelines hold functions, which cannot be
// handed from a page to a screen.
export default function DecisionDrill({ drillId, back = { href: "/lab", label: "Back to the Lab" }, studyHref, studyLinks = {} }: { drillId: string; back?: { href: string; label: string }; studyHref?: string; studyLinks?: Record<string, string> }) {
  const drill = drillFor(drillId)!;
  const roles = rolesFor(drillId);
  const report = useThreeOnThreeReport();
  const saved = drill.sides ? report?.report : null;
  const [session, dispatch] = useReducer((s: Session, e: SessionEvent) => playSession(drill, s, e), saved, (snapshot) => snapshot ?? sessionFor(drill));
  const [hint, setHint] = useState(false);
  const [watchBest, setWatchBest] = useState(0); // a wrong read with no authored consequence: watch the right one, unscored
  const focus = useRef<HTMLHeadingElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const { phase, turn, replay } = session;
  // Everything the court and the panel show, worked out together so the court's timeline only
  // changes when the session does (opening the hint must not restart the animation).
  const view = useMemo(() => {
    const queue = turnsOf(drill, session);
    const p = queue[session.turn]?.possession ?? drill.possessions[0];
    const actor = queue[session.turn]?.actor ?? null;
    const decision = actor ? decisionFor(p, actor) : undefined;
    const chosen = pickedChoice(drill, session, session.turn);
    const setup = setupTimeline(p);
    const consequence = chosen ? consequenceTimeline(p, chosen) : null;
    const bestLine = decision && watchBest ? consequenceTimeline(p, bestOf(decision)[0]) : null;
    const line: Timeline = bestLine ?? (chosen ? (consequence ?? { ...setup, from: setup.to }) : session.phase === "ready" ? { ...setup, to: setup.from } : setup);
    return { queue, p, actor, decision, chosen, consequence, bestLine, line };
  }, [drill, session, watchBest]);
  const { queue, p, actor, decision, chosen, consequence, bestLine, line } = view;
  const seats = session.seats;
  const as = seats ? `${show(seats.offense)} and ${show(seats.defense)}` : actor ? show(actor) : "";
  // A scored offensive read leaves the coverage name for the answer or the hint.
  const guided = p.mode === "guided";
  const named = !actor || sideOf(actor) === "defense" || !!chosen || hint;
  const all = assignmentsOf(drill);
  const ready = phase === "ready";
  const onlyAssignment = all.length === 1 ? all[0] : undefined;
  const summary = phase === "summary";
  const { wins, attempts } = sessionScore(drill, session);
  const scoresReads = (queue.length ? queue.map(({ possession }) => possession) : drill.possessions).some((item) => item.mode !== "guided");
  const verdict = chosen?.best ? (guided ? "Good option" : "Read won") : (guided ? "Review this option" : "Review this read");
  const recap = scoresReads ? `${wins} of ${attempts} reads won as ${as}. This score is for this session only.`
    : `You reviewed ${queue.length} ${queue.length === 1 ? "read" : "reads"} as ${as}.`;
  const announceRecap = scoresReads ? `Recap. ${wins} of ${attempts} reads won.` : "Guided practice complete. Recap.";

  const settle = useCallback(() => {
    if (phase === "setup" || phase === "outcome") dispatch({ type: "settle", phase, turn, replay });
  }, [phase, turn, replay]);
  // a choice with no authored consequence has nothing to animate: go straight to the reason
  useEffect(() => {
    if (phase === "outcome" && chosen && !consequence) dispatch({ type: "settle", phase: "outcome", turn, replay });
  }, [phase, chosen, consequence, turn, replay]);
  useEffect(() => {
    if (phase === "setup" || phase === "summary") top.current?.scrollIntoView({ block: "start", behavior: "instant" });
    if (phase === "read" || phase === "review" || phase === "summary") focus.current?.focus({ preventScroll: true });
  }, [phase, turn]);

  const running = !!bestLine || phase === "setup" || (phase === "outcome" && !!consequence);
  // The ball goes in when the branch on the court ends in a basket: the data names the shooter
  // (src/lib/baskets.ts, or the play's own shot). A right read that ends in a screen, a spacing
  // move or a live pass keeps its feedback and no ball goes in. "Watch the right read" shows the
  // best branch. On defense the basket is the other team's, and the rim lights white.
  const branch = bestLine && decision ? bestOf(decision)[0] : chosen && consequence && phase !== "setup" && phase !== "read" ? chosen : null;
  const gaveUp = chosen?.shot && actor && sideOf(actor) === "defense" ? chosen.shot : null;
  const madeShot = branch?.shot && actor && !ready ? (sideOf(actor) === "offense" ? "for" as const : "against" as const) : null;
  const cueAt = hint && phase === "read" && p.cueActor ? freezeSpot(p, p.cueActor) : null;
  const bestLabels = decision ? bestOf(decision).map((c) => c.label) : [];

  return (
    <div className={base.game} ref={top} data-live={!ready && !summary} data-single={!!onlyAssignment} data-drill="true" data-match={!!drill.sides} data-phase={phase} data-guided={guided} data-choices={decision?.choices.length ?? 0} data-testid="decision-drill">
      <header className={base.heading}>
        <Link href={back.href} className={base.back}><span aria-hidden="true">←</span> {back.label}</Link>
        <h1 className="display">{drill.name}</h1>
      </header>
      {!ready && (
        <div className={base.score}>
          <div>
            <p className="label">Read</p>
            <p className={base.scoreValue}>{summary ? queue.length : turn + 1} <span>/ {queue.length}</span></p>
          </div>
          {scoresReads && (
            <div>
              <p className="label">Reads won</p>
              <p className={base.scoreValue} aria-label={`${wins} of ${attempts} reads won`}>{wins} <span>/ {attempts}</span></p>
            </div>
          )}
        </div>
      )}

      {summary ? (
        <section id={drill.sides ? "report" : undefined} className={base.summary}>
          <h2 className="display" tabIndex={-1} ref={focus}>Recap</h2>
          <p>{recap}</p>
          <ol className={base.recap}>
            {queue.map((item, i) => {
              const picked = pickedChoice(drill, session, i)!;
              const d = decisionFor(item.possession, item.actor)!;
              return (
                <li key={item.possession.id}>
                  <p className="label">{item.possession.coverageName}{item.possession.plain ? ` · ${item.possession.plain}` : ""} · {show(item.actor)} {d.role}</p>
                  {drill.sides && <p className={own.reportVerdict} data-won={picked.best}>{picked.best ? "Read won" : "Review"}</p>}
                  <strong>{picked.result}</strong>
                  <p>{picked.best ? picked.why : `Look for: ${bestOf(d).map((c) => c.label).join(", or ")}. ${bestOf(d)[0].why}`}</p>
                  {studyLinks[item.possession.action] && (
                    <Link
                      className={base.studyLink}
                      href={drill.sides ? fromThreeOnThreeReport(studyLinks[item.possession.action]) : studyLinks[item.possession.action]}
                      scroll={!drill.sides}
                      onNavigate={drill.sides ? () => report?.remember(session) : undefined}
                    >
                      Study {item.possession.actionName.toLowerCase()}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
          {studyHref && <Link className={base.studyLink} href={studyHref}>Study this action</Link>}
          <button className={base.primary} type="button" onClick={() => { if (drill.sides) report?.remember(null); dispatch({ type: "restart" }); }}>Play again</button>
        </section>
      ) : (
        <div className={base.grid} data-ready={ready}>
          <div className={base.courtColumn}>
            <p className={base.context}>
              {ready ? (line.stage.inbounder ? "Baseline inbound" : "Half court") : guided ? "Guided practice" : `${drill.sides ? `${p.actionName} · ` : ""}${named ? p.coverageName : "Read the coverage"}`}
              {!ready && decision && <span>{sideName(sideOf(actor!))} · {decision.role}</span>}
            </p>
            <Court
              key={`${actor}:${turn}:${replay}:${watchBest}:${chosen ? "answer" : "setup"}`}
              line={line}
              you={ready ? onlyAssignment?.actor : (actor ?? undefined)}
              label={ready ? `${drill.name} setup${line.stage.inbounder ? `. ${line.stage.inbounder} is inbounding.` : ""}` : `${p.playName}${!guided && named ? `, ${p.coverageName}` : ""}. You are ${show(actor!)}, ${decision?.role.toLowerCase()}.`}
              running={running}
              onEnd={bestLine ? idle : settle}
              cue={cueAt}
              hint={hint}
              onHint={phase === "read" && p.cueActor ? () => setHint(!hint) : undefined}
              shot={madeShot}
            />
          </div>

          <section className={base.panel} aria-label="Drill controls">
            {ready ? (
              <>
                {onlyAssignment ? (
                  <>
                    <p className={own.assignmentMode}>{scoresReads ? "Court reads" : "Guided practice"}</p>
                    <h2>{onlyAssignment.role === "Has the ball" ? "Ball handler" : onlyAssignment.role}</h2>
                    <p>Player {show(onlyAssignment.actor)} · {sideName(onlyAssignment.side)} · {perRound(onlyAssignment.count)} {perRound(onlyAssignment.count) === 1 ? "read" : "reads"}</p>
                  </>
                ) : (
                  <>
                    <h2>Pick your assignment</h2>
                    <p>{seats ? "Pick an offensive player and a defender. Possessions switch sides." : "Pick the player whose decisions you want to practice."}</p>
                    {(["offense", "defense"] as const).map((side) => {
                      const list = all.filter((a) => a.side === side);
                      return list.length ? (
                        <fieldset className={base.field} key={side}>
                          <legend>{sideName(side)}</legend>
                          <div className={`${base.roles} ${own.roles}`}>
                            {list.map((a) => (
                              <button key={a.actor} type="button" aria-pressed={seats ? seats[side] === a.actor : session.actor === a.actor} onClick={() => dispatch({ type: "assign", actor: a.actor })}>
                                <span>{show(a.actor)}</span>
                                {roles[a.actor] ?? a.role}
                                <small>{perRound(a.count)} {perRound(a.count) === 1 ? "read" : "reads"}</small>
                              </button>
                            ))}
                          </div>
                        </fieldset>
                      ) : null;
                    })}
                  </>
                )}
                <div className={own.actions}>
                  <button className={base.primary} type="button" disabled={!queue.length} onClick={() => { setHint(false); dispatch({ type: "start" }); }}>
                    {queue.length ? `Start as ${as}` : "Pick a player to start"}
                  </button>
                </div>
              </>
            ) : phase === "setup" ? (
              <>
                <h2>Watch the action</h2>
                <p>Find {show(actor!)}. The court stops when it is time to read.</p>
                <button className={base.secondary} type="button" onClick={settle}>Skip animation</button>
              </>
            ) : phase === "read" && decision ? (
              <>
                <h2 tabIndex={-1} ref={focus}>{decision.prompt}</h2>
                {guided && <p className={own.guidance}>{p.cue}</p>}
                <div className={base.options} role="group" aria-label="Choose your read">
                  {decision.choices.map((c, i) => (
                    <button type="button" key={c.id} className={own.choice} onClick={() => dispatch({ type: "pick", choice: i, turn })}>
                      <span className={own.letter} aria-hidden="true">{LETTERS[i]}</span>
                      <span><span className="sr-only">{LETTERS[i]}. </span>{c.label}</span>
                      <span aria-hidden="true">›</span>
                    </button>
                  ))}
                </div>
                {hint && <p id="drill-cue" className={base.hint}>{p.cue}</p>}
              </>
            ) : chosen && decision ? (
              <>
                <p className={base.verdict} data-won={chosen.best}>{verdict} · {p.coverageName}</p>
                {p.plain && <p className={own.plain}>{p.plain}</p>}
                <h2 tabIndex={-1} ref={focus}>{chosen.result}</h2>
                {/* on defense, a wrong read that ends in a basket says plainly what it gave up */}
                {gaveUp && <p className={own.gaveUp} data-testid="gave-up">You gave up a basket. {show(gaveUp)} scores.</p>}
                <p>{chosen.why}</p>
                <p className={own.plain}>On the court: {p.cue}</p>
                {!chosen.best && <p className={base.hint}>Try next time: {bestLabels.join(", or ")}.</p>}
                {phase === "outcome" && consequence ? (
                  <button className={base.secondary} type="button" onClick={settle}>Skip animation</button>
                ) : (
                  <div className={`${base.actions} ${own.actions}`}>
                    <button className={base.primary} type="button" onClick={() => { setHint(false); setWatchBest(0); dispatch({ type: "next" }); }}>
                      {turn + 1 >= queue.length ? "See recap" : "Next read"}
                    </button>
                    {consequence ? (
                      <button className={base.secondary} type="button" onClick={() => { setWatchBest(0); dispatch({ type: "replay" }); }}>Replay choice</button>
                    ) : (
                      <button className={base.secondary} type="button" onClick={() => setWatchBest(watchBest + 1)}>Watch the right read</button>
                    )}
                  </div>
                )}
                {!consequence && !chosen.best && <p className={own.note}>This choice has no animation yet. The court is showing what you were looking at.</p>}
              </>
            ) : null}
          </section>
        </div>
      )}
      <div className="sr-only" role="status" aria-live="polite">
        {phase === "review" && chosen ? `${verdict}. ${chosen.result}. ${gaveUp ? `You gave up a basket. ${show(gaveUp)} scores. ` : ""}${chosen.why}` : summary ? announceRecap : ""}
      </div>
    </div>
  );
}
