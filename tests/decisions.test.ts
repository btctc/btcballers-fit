// The shared decision engine: the model, Iverson Curl role by role, every play brought in from
// its own reads, and the 3 on 3 game on the same timeline.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROUTE_COLORS } from "@/components/CourtStage";
import { concepts as allConcepts } from "@/lib/concepts";
import { CONCEPT_IDS } from "@/lib/conceptIds";
import { assignmentsOf, bestOf, consequenceTimeline, decisionFor, decisionKey, firstSession, freezeSpot, holderAt, playSession, possessionsFor, readsWon, sessionFor, setupTimeline, sideOf, turnsOf, type Drill, type Session, type SessionEvent } from "@/lib/decisions";
import { allDrills, drillFor, playDrills, threeOnThreeDrill } from "@/lib/decisionLibrary";
import { iversonCurl, IVERSON_ROLES } from "@/lib/iversonCurl";
import { plays, UNREVIEWED_PLAYS } from "@/lib/plays";
import { scenes, setupStage } from "@/lib/threeOnThree";

const run = (drill: Drill, events: SessionEvent[], from: Session = firstSession) => events.reduce((s, e) => playSession(drill, s, e), from);
const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const get = (id: string) => iversonCurl.possessions.find((p) => p.id === `iverson-curl:${id}`)!;
const labels = (id: string, actor: string) => bestOf(decisionFor(get(id), actor)!).map((c) => c.label);

describe("every drill, in the one model", () => {
  const every = allDrills.flatMap((d) => d.possessions);
  it("each decision is named by play, action, coverage and player, and no two share a name", () => {
    const keys = every.flatMap((p) => p.decisions.map((d) => decisionKey(p, d.actor)));
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k.split("/")).toHaveLength(4);
  });
  it("each decision has a prompt, at least two choices, at least one best, and a reason on every choice", () => {
    for (const p of every)
      for (const d of p.decisions) {
        expect(d.prompt.length, p.id).toBeGreaterThan(8);
        expect(d.choices.length, p.id).toBeGreaterThanOrEqual(2);
        expect(bestOf(d).length, p.id).toBeGreaterThanOrEqual(1);
        expect(d.choices.some((c) => !c.best), p.id).toBe(true);
        for (const c of d.choices) expect(c.why.length, `${p.id} ${c.label}`).toBeGreaterThan(12);
      }
  });
  it("a consequence starts on the exact frame the court froze on, with the same players under the same ids", () => {
    for (const p of every) {
      const setup = setupTimeline(p);
      const ids = setup.stage.actors.map((a) => a.id);
      expect(new Set(ids).size, p.id).toBe(ids.length);
      for (const d of p.decisions)
        for (const c of d.choices) {
          const after = consequenceTimeline(p, c);
          if (!after) continue;
          expect(after.stage.actors.map((a) => a.id), `${p.id} ${c.label}`).toEqual(ids);
          if (p.frames.kind === "authored")
            for (const a of after.stage.actors) expect(a.path[0].slice(0, 2), `${p.id} ${c.label} ${a.id}`).toEqual(p.frames.freeze.spots[a.id]);
          else expect(after.from, p.id).toBe(setup.to); // the same timeline, carried on from the freeze
        }
    }
  });
  it("the player a decision belongs to is on the court, on the side the id says", () => {
    for (const p of every)
      for (const d of p.decisions) {
        const a = setupTimeline(p).stage.actors.find((x) => x.id === d.actor);
        expect(a?.team, `${p.id} ${d.actor}`).toBe(sideOf(d.actor));
        expect(freezeSpot(p, p.cueActor), p.id).not.toBeNull();
      }
  });
  it("the words follow the house rules: no em dash, and defenders switch, they do not trade", () => {
    for (const p of every)
      for (const text of [p.cue, p.coverageName, p.plain ?? "", ...p.decisions.flatMap((d) => [d.prompt, d.role, ...d.choices.flatMap((c) => [c.label, c.result, c.why])])]) {
        expect(text, p.id).not.toMatch(/—/);
        expect(text, p.id).not.toMatch(/\btrad(e|es|ed|ing)\b/i);
      }
  });
});

describe("Iverson Curl, with Coach T's rulings of 2026-12-09", () => {
  it("keeps the three reads the play already had", () => {
    expect(labels("trail", "2")).toEqual(["Curl tight around 5 to the rim"]);
    expect(labels("under", "2")).toEqual(["Stop on the wing"]);
    expect(labels("step-out", "5")).toEqual(["Roll to the rim"]);
    const play = plays.find((p) => p.id === "iverson-curl")!;
    expect(play.reads!.options.map((o) => o.open)).toEqual(["Curl to the rim", "Stop on the wing and shoot", "5 is open rolling to the rim"]);
  });
  it("the step-out and the switch are separate reads, and the freeze shows which one it is", () => {
    const [show, sw] = [get("step-out"), get("switch-slip")];
    expect(show.coverage).not.toBe(sw.coverage);
    if (show.frames.kind !== "authored" || sw.frames.kind !== "authored") throw new Error("authored");
    // step-out: X2 is working back to 2, closer to 2 than to 5
    const a = show.frames.freeze.spots;
    expect(dist(a.x2, a["2"])).toBeLessThan(dist(a.x2, a["5"]));
    // switch: X2 has taken over 5 and X5 has gone to 2
    const b = sw.frames.freeze.spots;
    expect(dist(b.x2, b["5"])).toBeLessThan(dist(b.x2, b["2"]));
    expect(dist(b.x5, b["2"])).toBeLessThan(dist(b.x5, b["5"]));
    expect(decisionFor(sw, "x2")!.role).toBe("Takes the screener on the switch");
    expect(decisionFor(sw, "x5")!.role).toBe("Takes the cutter on the switch");
  });
  it("a switch keeps every player's id: X5 is still X5 when he is guarding 2", () => {
    for (const id of ["switch-slip", "switch-mismatch"]) {
      const p = get(id);
      const before = setupTimeline(p).stage.actors.map((x) => x.id);
      expect(before).toEqual(["1", "2", "3", "4", "5", "x1", "x2", "x3", "x4", "x5"]);
    }
  });
  it("the switch is graded by the window in the picture", () => {
    const slip = get("switch-slip");
    if (slip.frames.kind !== "authored") throw new Error("authored");
    const s = slip.frames.freeze.spots;
    expect(s.x2[1]).toBeLessThan(s["5"][1]); // X2 is on 5's high side, not between 5 and the rim
    expect(labels("switch-slip", "1")).toEqual(["Hit 5 slipping to the rim"]);
    const mis = get("switch-mismatch");
    if (mis.frames.kind !== "authored") throw new Error("authored");
    const m = mis.frames.freeze.spots;
    expect(mis.frames.freeze.holder).toBe("2"); // 2 has caught it clean
    expect(m.x2[1]).toBeGreaterThan(m["5"][1]); // here X2 is already goal-side of 5
    expect(labels("switch-mismatch", "2")).toEqual(["Attack X5 downhill"]);
  });
  it("5 slips when he leaves before setting the screen, and rolls when he sets it first", () => {
    const [slip, roll] = [get("switch-slip"), get("step-out")];
    if (slip.frames.kind !== "authored" || roll.frames.kind !== "authored") throw new Error("authored");
    expect(slip.frames.screens?.map((x) => x.actor)).toEqual(["4"]); // 5 never screens
    expect(roll.frames.screens?.map((x) => x.actor)).toEqual(["4", "5"]);
    expect(labels("switch-slip", "5")[0]).toMatch(/^Slip/);
    expect(labels("step-out", "5")[0]).toMatch(/^Roll/);
    expect(JSON.stringify(roll)).not.toMatch(/slip/i);
  });
  it("it is called Top-lock, with Deny the cut as the plain words, and top-lock inside", () => {
    const p = get("top-lock");
    expect([p.coverage, p.coverageName, p.plain]).toEqual(["top-lock", "Top-lock", "Deny the cut"]);
  });
  it("X3 starts in normal weak-side help: off the corner, not in the lane, able to get back", () => {
    for (const p of iversonCurl.possessions) {
      if (p.frames.kind !== "authored") throw new Error("authored");
      const s = p.frames.start.spots;
      const off = dist(s.x3, s["3"]);
      expect(off, p.id).toBeGreaterThan(45); // not hugged up on 3
      expect(off, p.id).toBeLessThan(90); // close enough to recover
      expect(s.x3[0], p.id).toBeGreaterThan(330); // not standing in the lane
    }
  });
  it("on the top-lock, X3 tells the passer what is open", () => {
    expect(labels("top-lock", "2")).toEqual(["Backcut behind X2"]);
    expect(labels("top-lock-x3-home", "1")).toEqual(["Hit 2 on the backcut"]);
    expect(labels("top-lock-x3-tags", "1")).toEqual(["Pass to 3 in the corner", "Swing it away and keep the ball moving"]);
    const miss = decisionFor(get("top-lock-x3-home"), "x3")!.choices.find((c) => !c.best)!;
    expect(miss.label).toBe("Hug the corner"); // taught as the defender's mistake, not drawn as his starting spot
  });
  it("an athlete can take any assignment that has a read, on either side, and only those", () => {
    const got = assignmentsOf(iversonCurl);
    expect(got.map((a) => a.actor)).toEqual(["1", "2", "5", "x2", "x3", "x5"]);
    for (const a of got) expect(IVERSON_ROLES[a.actor]).toBeTruthy();
    expect(possessionsFor(iversonCurl, "3")).toEqual([]);
    expect(run(iversonCurl, [{ type: "assign", actor: "3" }]).actor).toBeNull();
  });
  it("every decision is waiting for Coach T's review, and none says it is approved", () => {
    for (const p of iversonCurl.possessions) expect(p.review).toBe("Coach review required");
    expect(JSON.stringify(iversonCurl)).not.toMatch(/approved|checked/i);
  });
});

describe("names and colors on the court", () => {
  it("the term is Top-lock everywhere, under the same id, and Top Lock still finds it", () => {
    const c = allConcepts.find((x) => x.id === "top-lock")!;
    expect([c.name, c.studyTerm, c.gameTerm]).toEqual(["Top-lock", "Top-lock", "Top-lock"]);
    expect(c.aliases).toContain("Top Lock");
    expect([CONCEPT_IDS["top-lock"], CONCEPT_IDS["top lock"]]).toEqual(["top-lock", "top-lock"]);
  });
  it("each offensive player has a line color of their own, and none is the sky blue of a choice", () => {
    const colors = ["1", "2", "3", "4", "5"].map((id) => ROUTE_COLORS[id]);
    expect(new Set(colors).size).toBe(5);
    expect(colors).not.toContain("#7dd3fc".toUpperCase());
  });
});

describe("a session: scored once, and only here", () => {
  const start: SessionEvent[] = [{ type: "assign", actor: "1" }, { type: "start" }, { type: "settle", phase: "setup", turn: 0, replay: 0 }];
  it("a pick is scored once, and replaying the consequence adds nothing", () => {
    let s = run(iversonCurl, [...start, { type: "pick", choice: 0, turn: 0 }]);
    expect(s.picks).toEqual([0]);
    s = run(iversonCurl, [{ type: "pick", choice: 1, turn: 0 }], s); // a second tap
    expect(s.picks).toEqual([0]);
    s = run(iversonCurl, [{ type: "settle", phase: "outcome", turn: 0, replay: 0 }, { type: "replay" }, { type: "settle", phase: "outcome", turn: 0, replay: 1 }, { type: "replay" }], s);
    expect(s.picks).toEqual([0]);
    expect(readsWon(iversonCurl, s)).toBe(1);
  });
  it("the session runs through every coverage that player reads, then ends in the recap", () => {
    const n = possessionsFor(iversonCurl, "1").length;
    expect(n).toBe(6); // trail, under, step-out, switch, and the two top-lock pictures
    let s = run(iversonCurl, start.slice(0, 2));
    for (let turn = 0; turn < n; turn += 1)
      s = run(iversonCurl, [{ type: "settle", phase: "setup", turn, replay: 0 }, { type: "pick", choice: 0, turn }, { type: "settle", phase: "outcome", turn, replay: 0 }, { type: "next" }], s);
    expect(s.phase).toBe("summary");
    expect(readsWon(iversonCurl, s)).toBe(n);
    expect(run(iversonCurl, [{ type: "restart" }], s)).toEqual({ ...firstSession, actor: "1" });
  });
  it("a settle that belongs to an earlier moment is ignored", () => {
    const s = run(iversonCurl, start);
    expect(run(iversonCurl, [{ type: "settle", phase: "setup", turn: 0, replay: 0 }], s)).toBe(s);
  });
});

describe("every play and the 3 on 3 game", () => {
  it("all 49 plays are drills, with one possession for each authored coverage read", () => {
    expect(playDrills).toHaveLength(plays.length);
    for (const play of plays) {
      const d = drillFor(play.id)!;
      if (play.id === "iverson-curl") continue;
      expect(d.possessions.map((p) => p.coverageName), play.id).toEqual(play.reads!.options.map((o) => o.see));
      for (const [i, p] of d.possessions.entries()) {
        const [best] = bestOf(p.decisions[0]);
        expect(bestOf(p.decisions[0]), p.id).toHaveLength(1);
        expect(best.label.toLowerCase().endsWith(play.reads!.options[i].open.toLowerCase()), `${p.id} ${best.label}`).toBe(true);
        // the question is for the player holding the ball on the exact frame the court freezes on
        const { stage, to } = setupTimeline(p);
        expect(p.decisions[0].actor, p.id).toBe(holderAt(stage, to));
        expect(p.decisions[0].role, p.id).toBe("Has the ball");
        expect(p.decisions[0].prompt, p.id).toBe(`You are ${holderAt(stage, to)} and you have the ball. What is open?`);
        expect(p.cueActor, p.id).toBe(p.decisions[0].actor);
        expect(p.review, p.id).toBe(UNREVIEWED_PLAYS.has(play.id) ? "Coach review required" : "Draft");
        expect(setupTimeline(p).to, p.id).toBeGreaterThan(0);
        expect(setupTimeline(p).to, p.id).toBeLessThan(1);
        const wrong = p.decisions[0].choices.find((c) => !c.best)!;
        expect(consequenceTimeline(p, wrong), p.id).toBeNull(); // nothing is made up for a wrong read
        expect(consequenceTimeline(p, bestOf(p.decisions[0])[0])!.stage, p.id).toBe(setupTimeline(p).stage);
      }
    }
  });
  it("when the ball changes hands before the read, the question follows the ball", () => {
    // Elbow Scissors: 1 starts with it and enters to 5 before the freeze. Zoom: 1 swings to 5.
    for (const id of ["elbow-scissors", "zoom"]) {
      const play = plays.find((x) => x.id === id)!;
      const d = drillFor(id)!;
      expect(play.ball, id).toBe("1");
      for (const p of d.possessions) {
        const { stage, to } = setupTimeline(p);
        expect(holderAt(stage, 0), p.id).toBe("1");
        expect(holderAt(stage, to), p.id).toBe("5");
        expect(assignmentsOf(d).map((a) => a.actor), id).toEqual(["5"]);
      }
    }
    // Zoom: two of the reads are what 2 does after the handoff. From 5's seat they start with getting 2 the ball.
    const zoom = drillFor("zoom")!.possessions[0].decisions[0].choices.map((c) => c.label);
    expect(zoom).toEqual(["Get it to 2: turn the corner and attack", "Get it to 2: stop behind the handoff and shoot", "5 fakes the handoff, keeps it, and drives"]);
  });
  it("3v3 on the shared session: six possessions, sides switching, any of the 18 role decisions, replay never scores", () => {
    expect(threeOnThreeDrill.sides).toBe(true);
    expect(threeOnThreeDrill.possessions.flatMap((p) => p.decisions)).toHaveLength(18);
    for (const off of ["1", "2", "3"])
      for (const def of ["x1", "x2", "x3"]) {
        let s = run(threeOnThreeDrill, [{ type: "assign", actor: off }, { type: "assign", actor: def }], sessionFor(threeOnThreeDrill));
        expect(turnsOf(threeOnThreeDrill, s).map((t) => t.actor)).toEqual([off, def, off, def, off, def]);
        s = run(threeOnThreeDrill, [{ type: "start" }], s);
        for (let turn = 0; turn < 6; turn += 1)
          s = run(threeOnThreeDrill, [{ type: "settle", phase: "setup", turn, replay: 0 }, { type: "pick", choice: 0, turn }, { type: "settle", phase: "outcome", turn, replay: 0 }, { type: "replay" }, { type: "settle", phase: "outcome", turn, replay: 1 }, { type: "next" }], s);
        expect(s.phase).toBe("summary");
        expect(s.picks).toHaveLength(6);
        expect(run(threeOnThreeDrill, [{ type: "restart" }], s).seats).toEqual({ offense: off, defense: def });
      }
  });
  it("the 3 on 3 game is the same data: six possessions, three roles each, on the shared timeline", () => {
    expect(threeOnThreeDrill.possessions).toHaveLength(scenes.length);
    for (const [i, p] of threeOnThreeDrill.possessions.entries()) {
      expect(p.decisions).toHaveLength(3);
      expect(setupTimeline(p).stage).toEqual(setupStage(scenes[i]));
      expect(p.decisions.map((d) => bestOf(d)[0].label)).toEqual(scenes[i].reads.map((r) => r.choices.find((c) => c.won)!.label));
    }
  });
});

// ---- the rollout matrix: made from the data, so it cannot drift ----
function matrix(): string {
  const rows = allDrills.map((d) => {
    const authored = d.possessions.every((p) => p.frames.kind === "authored");
    const roles = assignmentsOf(d).map((a) => `${a.actor.toUpperCase()} ${a.role} (${a.count})`).join("; ");
    const wrong = d.possessions.flatMap((p) => p.decisions.flatMap((x) => x.choices.filter((c) => !c.best).map((c) => !!consequenceTimeline(p, c))));
    const review = [...new Set(d.possessions.map((p) => p.review))].join(", ");
    const coverages = d.possessions.map((p) => (p.plain ? `${p.coverageName} (${p.plain})` : p.coverageName)).join(" / ");
    return `| ${d.name} | \`${d.id}\` | ${d.possessions.length} | ${coverages.replace(/\|/g, " ")} | ${roles} | ${authored ? "Authored for each role" : "One playable read per coverage, role coverage in progress"} | ${wrong.every(Boolean) ? "Every choice" : wrong.some(Boolean) ? "Some choices" : "Right read only"} | ${review} |`;
  });
  const need = playDrills.filter((d) => d.id !== "iverson-curl");
  return [
    "# Decision engine rollout matrix",
    "",
    "Made from the data by `tests/decisions.test.ts`. Do not edit by hand: run `UPDATE_MATRIX=1 npx vitest run tests/decisions.test.ts`.",
    "",
    `Drills: ${allDrills.length} (${playDrills.length} plays and the 3v3 Lab). Possessions: ${allDrills.reduce((n, d) => n + d.possessions.length, 0)}. Decisions: ${allDrills.reduce((n, d) => n + d.possessions.reduce((m, p) => m + p.decisions.length, 0), 0)}.`,
    "",
    "Review status uses the play statuses. Nothing here is marked as approved by Coach T.",
    "- `Coach review required`: the reads are waiting for Coach T. Practice only.",
    "- `Draft`: the play's reads are in use on the Chalkboard. The drill form of them (who decides, the wording of the reason) has not been reviewed.",
    "",
    "| Play | Id | Coverages | Coverage reads | Playable roles (reads) | Frames | Consequence shown for | Review |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Still to author, for coaching review",
    "",
    `- ${need.length} plays have one playable read per coverage, for the player with the ball, with role coverage in progress. Each still needs: role decisions for the other offensive players, defensive decisions, and an authored consequence for each wrong read. They come in batches after Iverson Curl is complete.`,
    "- Iverson Curl: players 3 and 4 and defenders X1 and X4 have no decision in the app yet. Proposed decisions for them are in `docs/DECISION_REVIEW_SHEET.html` for Coach T. Every Iverson Curl decision is waiting for review.",
    "- 3v3 Lab: all 18 decisions are waiting for review.",
    "",
  ].join("\n");
}
describe("the rollout matrix", () => {
  const file = "docs/DECISION_ENGINE_ROLLOUT.md";
  it("is in step with the data", () => {
    if (process.env.UPDATE_MATRIX) writeFileSync(file, matrix());
    expect(existsSync(file) ? readFileSync(file, "utf8") : "").toBe(matrix());
  });
});

// ---- the review sheet for Coach T: every Iverson Curl and 3v3 decision, with its freeze ----
const PROPOSED: { actor: string; role: string; coverage: string; prompt: string; best: string; miss: string; why: string; call: string }[] = [
  { actor: "3", role: "Corner spacer", coverage: "Trail", prompt: "2 curls to the rim and X3 steps in to tag. Where are you?", best: "Stay in the corner, hands ready", miss: "Cut to the rim", why: "X3 left you to help. The kick-out to the corner is the next pass. Cutting brings a second defender to the ball.", call: "Should 3 lift to the wing instead of holding the corner when X3 tags?" },
  { actor: "3", role: "Corner spacer", coverage: "Top-lock, X3 stays home", prompt: "2 backcuts and X3 is still on you. What do you do?", best: "Stay wide and keep X3 with you", miss: "Drift into the lane", why: "Your spacing is what keeps the rim open for the backcut.", call: "None." },
  { actor: "4", role: "First screener", coverage: "Trail or Under", prompt: "2 has cleared your screen. Where do you go?", best: "Step out to the slot behind the play", miss: "Follow 2 toward the rim", why: "The slot gives 1 a safe pass back and keeps X4 out of the lane.", call: "Is the slot right for 4, or do you want him to dive or hold the elbow?" },
  { actor: "4", role: "First screener", coverage: "Top-lock", prompt: "X2 top-locks 2 and 2 backcuts. What is your job?", best: "Hold the elbow and face the ball", miss: "Chase 2 to set the screen anyway", why: "The screen is dead once 2 backcuts. Holding the elbow keeps X4 high and the lane clear.", call: "Would you rather 4 flash to the top for the ball here?" },
  { actor: "x1", role: "Guarding the ball handler", coverage: "Trail", prompt: "2 is curling off the screens. You are on the ball. What do you do?", best: "Pressure the ball with a hand in the passing lane", miss: "Drop back to help on the curl", why: "A hard pass is the best help you can give. Dropping gives 1 a free look at every pass.", call: "None." },
  { actor: "x1", role: "Guarding the ball handler", coverage: "Step-out", prompt: "X5 steps out and 5 rolls. You are on the ball. What do you do?", best: "Stay on the ball and take away the pass to the roll", miss: "Leave 1 to chase the roller", why: "Leaving the ball lets 1 walk into a shot or an easy pass.", call: "None." },
  { actor: "x4", role: "Guarding the first screener", coverage: "Trail", prompt: "2 curls past you with X2 behind him. What do you do?", best: "Bump the cutter, then get back to 4", miss: "Stay attached to 4", why: "One bump slows the curl so X2 can catch up. Staying attached gives 2 a free run.", call: "Do you teach the bump here, or is X5 the only helper on the curl?" },
  { actor: "x4", role: "Guarding the first screener", coverage: "Top-lock", prompt: "2 backcuts behind X2. You are guarding 4 at the elbow. What do you do?", best: "Stay with 4 and see the ball", miss: "Sink to the rim", why: "X3 is the low help on the backcut. If you sink too, 4 is open at the elbow.", call: "None." },
];
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function picture(p: (typeof iversonCurl.possessions)[number]): string {
  if (p.frames.kind !== "authored") return "";
  const { spots, holder } = p.frames.freeze;
  const dots = Object.entries(spots).sort(([a], [b]) => Number(a.startsWith("x")) - Number(b.startsWith("x")) || a.localeCompare(b)).reverse().map(([id, [x, y]]) => {
    const d = id.startsWith("x");
    return `<g transform="translate(${x},${y})">${id === p.cueActor ? '<circle r="24" fill="none" stroke="#F4942A" stroke-width="2.5" stroke-dasharray="4 5"/>' : ""}<circle r="15" fill="${d ? "#0D1016" : "#F4942A"}" stroke="${d ? "#C9CED8" : "#0A0A0A"}" stroke-width="${d ? 3 : 2}"/><text text-anchor="middle" dy="5" font-size="${d ? 12.5 : 16}" font-weight="800" fill="${d ? "#fff" : "#0A0A0A"}">${id.toUpperCase()}</text>${id === holder ? '<circle cx="14" cy="10" r="6.5" fill="#E8762C" stroke="#fff" stroke-width="1.5"/>' : ""}</g>`;
  });
  return `<svg viewBox="0 100 500 370" width="300" role="img" aria-label="Freeze"><rect x="0" y="100" width="500" height="370" fill="#10141b"/><path d="M30 462V330A237 237 0 0 1 470 330V462M170 462V272H330V462M10 462H490" fill="none" stroke="#5b6472" stroke-width="2"/><circle cx="250" cy="413" r="8" fill="none" stroke="#F4942A" stroke-width="3"/>${dots.join("")}</svg>`;
}
function sheet(): string {
  const block = (d: Drill) => d.possessions.map((p) => `<section><h3>${esc(p.actionName)} · ${esc(p.coverageName)}${p.plain ? ` (${esc(p.plain)})` : ""}</h3><p class="k">${esc(p.id)} · ${p.review}</p><div class="row">${picture(p)}<div><p><b>What the freeze shows:</b> ${esc(p.cue)}</p><p class="k">Dashed ring: the player to look at. Small ball: who has it.</p></div></div>${p.decisions.map((x) => `<h4>${x.actor.toUpperCase()} · ${esc(x.role)}</h4><p>${esc(x.prompt)}</p><table><tr><th></th><th>Choice</th><th>Grade</th><th>What happens</th><th>Why</th><th>Consequence shown</th><th>Coach T</th></tr>${x.choices.map((c, i) => { const after = consequenceTimeline(p, c); return `<tr><td>${"ABCD"[i]}</td><td>${esc(c.label)}</td><td class="${c.best ? "b" : "m"}">${c.best ? "Best" : "Miss"}</td><td>${esc(c.result)}</td><td>${esc(c.why)}</td><td>${after ? `Animated${c.passTo ? `, ball goes to ${c.passTo.toUpperCase()}` : ""}${c.move ? `, ${Object.keys(c.move).map((k) => k.toUpperCase()).join(" ")} move` : ""}` : "No animation yet"}</td><td class="box"></td></tr>`; }).join("")}</table>`).join("")}</section>`).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BTC Ballers IQ decision review sheet</title><style>body{font:15px/1.45 system-ui,sans-serif;max-width:1050px;margin:2rem auto;padding:0 1rem;color:#111}h2{margin-top:2.5rem;border-bottom:3px solid #F4942A}section{border:1px solid #ccc;border-radius:8px;padding:1rem;margin:1rem 0;break-inside:avoid}.row{display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-start}.k{color:#555;font-size:13px}table{border-collapse:collapse;width:100%;margin:.4rem 0 1rem}td,th{border:1px solid #bbb;padding:.35rem .5rem;text-align:left;vertical-align:top;font-size:14px}.b{color:#0a6b2c;font-weight:700}.m{color:#a23b00;font-weight:700}.box{min-width:120px}svg{border-radius:6px}</style><h1>Decision review sheet</h1><p>Made from the data by <code>tests/decisions.test.ts</code>. Every decision here is marked Coach review required. Nothing is labeled as approved. Write a correction in the last column, or tell Claude the row.</p><h2>Iverson Curl, in the app (${iversonCurl.possessions.reduce((n, p) => n + p.decisions.length, 0)} decisions)</h2>${block(iversonCurl)}<h2>Iverson Curl, proposed for 3, 4, X1 and X4 (not in the app)</h2><p>Drafts for coaching review. None of these is built. Each needs your call before it gets a freeze and a consequence.</p><table><tr><th>Player</th><th>Coverage</th><th>Question</th><th>Best</th><th>Miss</th><th>Why</th><th>Judgment call for Coach T</th><th>Coach T</th></tr>${PROPOSED.map((r) => `<tr><td>${r.actor.toUpperCase()} ${esc(r.role)}</td><td>${esc(r.coverage)}</td><td>${esc(r.prompt)}</td><td class="b">${esc(r.best)}</td><td class="m">${esc(r.miss)}</td><td>${esc(r.why)}</td><td>${esc(r.call)}</td><td class="box"></td></tr>`).join("")}</table><h2>3v3 Lab (${threeOnThreeDrill.possessions.reduce((n, p) => n + p.decisions.length, 0)} decisions)</h2>${block(threeOnThreeDrill)}</html>\n`;
}
describe("the review sheet", () => {
  const file = "docs/DECISION_REVIEW_SHEET.html";
  it("is in step with the data, and follows the house rules", () => {
    if (process.env.UPDATE_MATRIX) writeFileSync(file, sheet());
    expect(existsSync(file) ? readFileSync(file, "utf8") : "").toBe(sheet());
    expect(sheet()).not.toMatch(/—|approved by|\btrad(e|es|ed|ing)\b/i);
    expect(new Set(PROPOSED.map((r) => r.actor))).toEqual(new Set(["3", "4", "x1", "x4"]));
  });
});
