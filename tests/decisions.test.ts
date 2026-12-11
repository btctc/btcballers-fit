// The shared decision engine: the model, Iverson Curl role by role, every play brought in from
// its own reads, and the 3 on 3 game on the same timeline.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ROUTE_COLORS } from "@/components/CourtStage";
import { concepts as allConcepts } from "@/lib/concepts";
import { CONCEPT_IDS } from "@/lib/conceptIds";
import { assignmentsOf, bestOf, consequenceTimeline, decisionFor, decisionKey, firstSession, freezeSpot, holderAt, playSession, spotAt, possessionsFor, readsWon, READS_PER_ROUND, sessionScore, sessionFor, setupTimeline, sideOf, turnsOf, type Drill, type Session, type SessionEvent } from "@/lib/decisions";
import { allDrills, drillFor, playDrills, threeOnThreeDrill } from "@/lib/decisionLibrary";
import { iversonCurl, IVERSON_ROLES } from "@/lib/iversonCurl";
import { plays, stepsFor, toStage } from "@/lib/plays";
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
          // a role read that carries on with the play's own timeline starts where the court froze
          if (c.rest) expect(c.rest.from, `${p.id} ${c.label}`).toBe(setup.to);
          else if (p.frames.kind === "authored")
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
        if (p.mode === "guided") expect(p.cueActor, p.id).toBeUndefined();
        else expect(freezeSpot(p, p.cueActor!), p.id).not.toBeNull();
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
    expect(labels("top-lock-x3-tags", "1")).toEqual(["Pass to 3 lifting out of the corner", "Swing it away and keep the ball moving"]);
    // Coach T, 2026-12-09: 3 lifts when X3 tags. With 2 denied, 4 can screen for 1 in the slot or flash and hit the backdoor.
    expect(labels("top-lock-x3-tags", "3")).toEqual(["Lift up the sideline into the passer's window"]);
    expect(labels("top-lock-x3-home", "3")).toEqual(["Hold the corner"]);
    expect(labels("top-lock", "4")).toEqual(["Step up to the slot and screen for 1", "Flash to the ball, then hit 2 on the backcut"]);
    const miss = decisionFor(get("top-lock-x3-home"), "x3")!.choices.find((c) => !c.best)!;
    expect(miss.label).toBe("Hug the corner"); // taught as the defender's mistake, not drawn as his starting spot
  });
  it("a scored prompt is neutral: it never names the coverage or says what a defender is doing", () => {
    for (const p of [...iversonCurl.possessions, ...threeOnThreeDrill.possessions])
      for (const d of p.decisions) {
        expect(d.prompt, p.id).toMatch(/^(What's your cut\?|Where do you go\?|What do you do\?|What do you do with the ball\?|What's your move\?|How do you guard it\?)$/);
        expect(d.situation?.length, p.id).toBeGreaterThan(10); // what the athlete is looking at is kept for the coach
      }
    expect(decisionFor(get("trail"), "2")!.prompt).toBe("What's your cut?");
    expect(decisionFor(get("switch-mismatch"), "2")!.prompt).toBe("What do you do with the ball?"); // here 2 has it
  });
  it("4's flash runs both passes in order, 1 to 4 to 2, and 2 has cleared X2 before the second one", () => {
    const p = get("top-lock");
    const flash = decisionFor(p, "4")!.choices.find((c) => c.passes)!;
    expect(flash.passes).toEqual(["4", "2"]);
    const { stage } = consequenceTimeline(p, flash)!;
    expect(stage.ball.map((b) => b.actor)).toEqual(["1", "4", "2"]);
    const [first, second] = stage.ball.map((b) => b.until);
    expect(first).toBeLessThan(second);
    expect(second).toBeLessThan(1);
    const [two, x2] = [spotAt(stage, "2", second)!, spotAt(stage, "x2", second)!];
    expect(two[1]).toBeGreaterThan(x2[1] + 20); // 2 is below X2, between him and the rim, when 4 lets it go
    expect(holderAt(stage, 1)).toBe("2");
  });
  it("X4 has two different pictures: bump when the curl is clear, stay connected when X5 has it", () => {
    expect(labels("trail", "x4")).toEqual(["Bump the cutter, then recover to 4"]);
    expect(labels("step-out", "x4")).toEqual(["Stay connected to 4"]);
    expect(labels("trail", "x1")).toEqual(["Contain 1 and pressure the pass"]);
    // the bump is on the court: X4 goes out to the cutter and comes back to 4. The chase miss gives 4 the outlet.
    const x4 = decisionFor(get("trail"), "x4")!;
    const bump = consequenceTimeline(get("trail"), bestOf(x4)[0])!.stage;
    const [four, out, back] = [spotAt(bump, "4", 1)!, spotAt(bump, "x4", 0.5)!, spotAt(bump, "x4", 1)!];
    expect(dist(out, four)).toBeGreaterThan(70);
    expect(dist(back, four)).toBeLessThan(35);
    const chase = x4.choices.find((c) => c.label === "Chase 2 and leave 4 open")!;
    expect(chase.best).toBe(false);
    expect(holderAt(consequenceTimeline(get("trail"), chase)!.stage, 1)).toBe("4");
    const [a, b] = [get("trail"), get("step-out")];
    if (a.frames.kind !== "authored" || b.frames.kind !== "authored") throw new Error("authored");
    // trail: X5 is still on 5. step-out: X5 has left 5 to meet the cutter.
    expect(dist(a.frames.freeze.spots.x5, a.frames.freeze.spots["5"])).toBeLessThan(dist(b.frames.freeze.spots.x5, b.frames.freeze.spots["5"]));
  });
  it("5 on 4's flash: hold the opposite elbow while X5 is attached, move into the window when X5 tags", () => {
    expect(labels("top-lock", "5")).toEqual(["Hold the opposite elbow"]);
    expect(labels("top-lock-x5-tags", "5")).toEqual(["Move into the open window for 4's pass"]);
    expect(labels("top-lock-x5-tags", "4")).toEqual(["Hit 5 in the open window"]);
    const [a, b] = [get("top-lock"), get("top-lock-x5-tags")];
    if (a.frames.kind !== "authored" || b.frames.kind !== "authored") throw new Error("authored");
    expect(dist(a.frames.freeze.spots.x5, a.frames.freeze.spots["5"])).toBeLessThan(40); // attached
    expect(dist(b.frames.freeze.spots.x5, b.frames.freeze.spots["5"])).toBeGreaterThan(90); // gone to tag
    expect(b.frames.freeze.holder).toBe("4");
  });
  it("5 has a step-up screen of his own, and only one big initiates at a time", () => {
    expect(labels("top-lock-step-up", "5")).toEqual(["Step up and screen for 1"]);
    expect(labels("top-lock-step-up", "4")).toEqual(["Space to the far slot"]);
    expect(labels("top-lock", "4")).toContain("Step up to the slot and screen for 1");
    for (const id of ["top-lock", "top-lock-step-up", "handoff-trail"]) {
      const starters = get(id).decisions.filter((d) => ["4", "5"].includes(d.actor)).map((d) => bestOf(d).some((c) => /screen for 1|hand it off|Flash/.test(c.label)));
      expect(starters.filter(Boolean), id).toHaveLength(1);
    }
  });
  it("5 sets the screen before 1 attacks, from both assignments", () => {
    const p = get("top-lock-step-up");
    for (const role of ["4", "5"]) {
      const win = bestOf(decisionFor(p, role)!)[0];
      const { stage } = consequenceTimeline(p, win)!;
      const screen = stage.screens?.find((s) => s.actor === "5");
      expect(screen).toBeDefined();
      const setAt = screen!.t;
      expect(spotAt(stage, "1", setAt)).toEqual(freezeSpot(p, "1"));
      expect(spotAt(stage, "1", setAt / 2)).toEqual(freezeSpot(p, "1"));
      expect(dist(spotAt(stage, "5", setAt)!, spotAt(stage, "x1", setAt)!)).toBeLessThan(34);
      expect(spotAt(stage, "5", 0.72)).toEqual(spotAt(stage, "5", setAt));
      expect(spotAt(stage, "1", 0.72)![0]).toBeGreaterThan(spotAt(stage, "5", setAt)![0]);
    }
  });
  it("X3 holds the tag until X2 gets back, then recovers toward 3", () => {
    const p = get("top-lock-x3-home");
    const { stage } = consequenceTimeline(p, bestOf(decisionFor(p, "x3")!)[0])!;
    const tag = spotAt(stage, "x3", 0.39)!;
    expect(dist(tag, spotAt(stage, "2", 0.39)!)).toBeLessThan(70);
    expect(spotAt(stage, "x3", 0.64)).toEqual(tag);
    expect(dist(spotAt(stage, "x2", 0.64)!, spotAt(stage, "2", 0.64)!)).toBeLessThan(20);
    expect(dist(spotAt(stage, "x3", 1)!, spotAt(stage, "3", 1)!)).toBeLessThan(40);
  });
  it("on the handoff, 4 in the far slot leaves the lane clear for 3 and is his outlet", () => {
    const p = get("handoff-trail");
    const { stage } = consequenceTimeline(p, bestOf(decisionFor(p, "4")!)[0])!;
    const [three, four, x4] = [spotAt(stage, "3", 1)!, spotAt(stage, "4", 1)!, spotAt(stage, "x4", 1)!];
    expect(three[0]).toBeGreaterThan(170); expect(three[0]).toBeLessThan(330); expect(three[1]).toBeGreaterThan(272); // 3 is in the lane
    expect(x4[1]).toBeLessThan(250); // X4 is up and out of it
    expect(dist(four, x4)).toBeGreaterThan(30); // 4 is an outlet, not covered up
  });
  it("the handoff counter: one big initiates, the other spaces, and 3 takes it tight with X3 trailing", () => {
    const p = get("handoff-trail");
    if (p.frames.kind !== "authored") throw new Error("authored");
    const s = p.frames.freeze.spots;
    expect(p.frames.freeze.holder).toBe("5");
    expect(dist(s.x3, s["5"])).toBeGreaterThan(dist(s["3"], s["5"])); // X3 is behind 3, farther from the ball
    expect(labels("handoff-trail", "5")).toEqual(["Dribble at 3 and hand it off"]);
    expect(labels("handoff-trail", "3")).toEqual(["Come out of the corner and take the handoff tight"]);
    expect(labels("handoff-trail", "4")).toEqual(["Space to the far slot"]);
  });
  it("an athlete can take any assignment that has a read, on either side, and only those", () => {
    const got = assignmentsOf(iversonCurl);
    expect(got.map((a) => a.actor)).toEqual(["1", "2", "3", "4", "5", "x1", "x2", "x3", "x4", "x5"]); // every player on the floor has a read
    for (const a of got) expect(IVERSON_ROLES[a.actor]).toBeTruthy();
    expect(run(iversonCurl, [{ type: "assign", actor: "x9" }]).actor).toBeNull();
  });
  it("every decision is waiting for Coach T's review, and none says it is approved", () => {
    for (const p of iversonCurl.possessions) expect(p.review).toBe("In play");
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
  // Coach T, 2026-12-10: every player gets the same number of reads. A round is three. This test
  // used to play all six of 1's reads in one session. Now the other three come on "Play again".
  it("a round is three reads, then the recap, and Play again brings the next three", () => {
    const all = possessionsFor(iversonCurl, "1");
    expect(all.length).toBe(6); // trail, under, step-out, switch, and the two top-lock pictures
    const round = (s: Session) => {
      for (let turn = 0; turn < READS_PER_ROUND; turn += 1)
        s = run(iversonCurl, [{ type: "settle", phase: "setup", turn, replay: 0 }, { type: "pick", choice: 0, turn }, { type: "settle", phase: "outcome", turn, replay: 0 }, { type: "next" }], s);
      return s;
    };
    let s = round(run(iversonCurl, start.slice(0, 2)));
    expect(s.phase).toBe("summary");
    expect(turnsOf(iversonCurl, s).map((t) => t.possession.id)).toEqual(all.slice(0, 3).map((p) => p.id));
    expect(readsWon(iversonCurl, s)).toBe(READS_PER_ROUND);
    s = run(iversonCurl, [{ type: "restart" }], s);
    expect(s).toEqual({ ...firstSession, actor: "1", round: 1 });
    expect(turnsOf(iversonCurl, s).map((t) => t.possession.id)).toEqual(all.slice(3).map((p) => p.id));
    s = run(iversonCurl, [{ type: "restart" }], round(run(iversonCurl, [{ type: "start" }], s)));
    expect(turnsOf(iversonCurl, s).map((t) => t.possession.id)).toEqual(all.slice(0, 3).map((p) => p.id)); // and around again
  });
  it("every player on every play has at least three reads and plays exactly three a round, offense and defense", () => {
    for (const d of allDrills.filter((x) => !x.sides))
      for (const a of assignmentsOf(d)) {
        expect(a.count, `${d.id} ${a.actor}`).toBeGreaterThanOrEqual(READS_PER_ROUND);
        for (const r of [0, 1, 2, 3]) {
          const turns = turnsOf(d, { ...firstSession, actor: a.actor, round: r });
          expect(turns.length, `${d.id} ${a.actor} round ${r}`).toBe(READS_PER_ROUND);
          expect(new Set(turns.map((t) => t.possession.id)).size, `${d.id} ${a.actor} round ${r}`).toBe(READS_PER_ROUND);
        }
      }
    // nothing authored is lost: over its rounds a player sees every read he has
    for (const actor of ["1", "5", "x2"]) {
      const seen = new Set([0, 1, 2, 3, 4].flatMap((r) => turnsOf(iversonCurl, { ...firstSession, actor, round: r }).map((t) => t.possession.id)));
      expect(seen.size, actor).toBe(possessionsFor(iversonCurl, actor).length);
    }
  });
  it("a settle that belongs to an earlier moment is ignored", () => {
    const s = run(iversonCurl, start);
    expect(run(iversonCurl, [{ type: "settle", phase: "setup", turn: 0, replay: 0 }], s)).toBe(s);
  });
});

describe("the role batch after Iverson Curl: Line, Elbow Scissors, Zoom (2026-12-10)", () => {
  const seats = (id: string) => assignmentsOf(drillFor(id)!).map((x) => x.actor);
  const roleReads = (id: string) => drillFor(id)!.possessions.filter((p) => !p.coverage.startsWith("read-"));
  it("each play offers only the roles that have an authored read, on both sides", () => {
    expect(seats("line")).toEqual(["2", "3", "4", "5", "x2", "x5"]);
    expect(seats("elbow-scissors")).toEqual(["4", "5", "x3", "x5"]);
    expect(seats("zoom")).toEqual(["2", "5", "x5"]);
    expect(seats("hammer")).toEqual(["2", "3", "4", "5", "x1", "x3"]);
    expect(seats("post-splits")).toEqual(["1", "2", "3", "5", "x1", "x3"]);
  });
  it("every new decision is a scored read with a neutral prompt, a miss, and a consequence for every choice", () => {
    for (const id of ["line", "elbow-scissors", "zoom", "hammer", "post-splits"])
      for (const p of roleReads(id)) {
        expect(p.mode, p.id).toBeUndefined();
        expect(p.review, p.id).toBe("In play");
        expect(freezeSpot(p, p.cueActor!), p.id).not.toBeNull();
        for (const d of p.decisions) {
          expect(d.prompt, p.id).toMatch(/^(What's your cut\?|Where do you go\?|What do you do\?|What do you do with the ball\?|Who is open\?|How do you guard it\?)$/);
          expect(bestOf(d).length, p.id).toBeGreaterThanOrEqual(1);
          for (const c of d.choices) expect(consequenceTimeline(p, c), `${p.id} ${c.label}`).not.toBeNull();
        }
      }
  });
  it("Line: the inbounder and the ball start beyond the baseline, and each coverage is a different picture", () => {
    const [caught, fronted, switched] = roleReads("line");
    for (const p of [caught, fronted, switched]) {
      const { stage } = setupTimeline(p);
      expect(stage.inbounder, p.id).toBe("3");
      expect(spotAt(stage, "3", 1)![1], p.id).toBeGreaterThan(462); // out of bounds
      expect(spotAt(stage, "x3", 1)![1], p.id).toBeLessThan(462); // his defender stays in
      expect(holderAt(stage, 1), p.id).toBe("3");
      expect(consequenceTimeline(p, bestOf(decisionFor(p, "3")!)[0])!.stage.inbounder, p.id).toBe("3");
    }
    const spots = (p: (typeof caught)) => (p.frames.kind === "authored" ? p.frames.freeze.spots : {});
    const ball = spots(caught)["3"];
    expect(dist(spots(fronted).x5, ball)).toBeLessThan(dist(spots(fronted)["5"], ball)); // fronted: X5 is between the ball and 5
    expect(dist(spots(caught).x5, ball)).toBeGreaterThan(dist(spots(caught)["5"], ball)); // caught: X5 is behind 5
    expect(dist(spots(fronted).x2, spots(fronted)["2"])).toBeGreaterThan(dist(spots(caught).x2, spots(caught)["2"]) + 20); // and X2 has sunk in
    expect(dist(spots(switched).x4, spots(switched)["5"])).toBeLessThan(30); // switch: X4 has 5
    expect(bestOf(decisionFor(caught, "3")!).map((c) => c.label)).toEqual(["5 in front of the ball"]);
    expect(bestOf(decisionFor(fronted, "3")!).map((c) => c.label)).toEqual(["2 in the corner"]);
    expect(bestOf(decisionFor(switched, "3")!).map((c) => c.label)).toEqual(["4 on the other block"]);
  });
  it("Elbow Scissors and Zoom run the play's own movement into the freeze, and the right read carries the play on", () => {
    for (const id of ["elbow-scissors", "zoom"])
      for (const p of roleReads(id)) {
        // 2026-12-10: reads added for the players who had one. Some freeze later in the same action
        // (after the handoff, or after a defender's mistake), and two run Elbow Scissors' own handoff counter.
        const later = /roles-(handoff|downhill|contain|recover)$/.test(p.id);
        const base = drillFor(id)!.possessions.find((b) => b.frames.kind === "timeline" && b.frames.stage === setupTimeline(p).stage)!;
        if (/elbow-scissors:roles-(handoff|downhill)$/.test(p.id)) {
          expect(holderAt(setupTimeline(p).stage, 1), p.id).toBe("4"); // the counter: 5 hands it to 4
          continue;
        }
        expect(base, p.id).toBeTruthy();
        if (later) expect(setupTimeline(p).to, p.id).toBeGreaterThanOrEqual(setupTimeline(base).to);
        else expect(setupTimeline(p).to, p.id).toBe(setupTimeline(base).to);
      }
    const lift = roleReads("elbow-scissors").find((p) => p.id.endsWith("roles-lift"))!;
    const handoff = consequenceTimeline(lift, bestOf(decisionFor(lift, "4")!)[0])!;
    expect(holderAt(handoff.stage, handoff.from)).toBe("5");
    expect(holderAt(handoff.stage, 1)).toBe("4"); // 5 dribbles at 4 and hands it off
    const zoomTrail = roleReads("zoom").find((p) => p.id.endsWith("roles-trail"))!;
    const turn = consequenceTimeline(zoomTrail, bestOf(decisionFor(zoomTrail, "2")!)[0])!;
    expect(holderAt(turn.stage, 1)).toBe("2");
  });
});

describe("the third role batch: Hammer and Post Splits (2026-12-10)", () => {
  const read = (id: string, coverage: string) => drillFor(id)!.possessions.find((p) => p.coverage === coverage)!;
  const frame = (p: ReturnType<typeof read>) => (p.frames.kind === "authored" ? p.frames.freeze : (null as never));
  const bestLabels = (id: string, coverage: string, actor: string) => bestOf(decisionFor(read(id, coverage), actor)!).map((c) => c.label);
  it("Hammer: the driver's three reads are three different pictures, taken from the play's own timeline", () => {
    const [corner, big, top] = [frame(read("hammer", "driver-hammer")), frame(read("hammer", "driver-big")), frame(read("hammer", "driver-top"))];
    for (const f of [corner, big, top]) expect(f.holder).toBe("2");
    expect(dist(corner.spots.x3, corner.spots["3"])).toBeGreaterThan(70); // X3 is caught on the screen, 3 is in the corner
    expect(corner.spots["3"][1]).toBeGreaterThan(400);
    expect(dist(big.spots.x5, big.spots["2"])).toBeLessThan(45); // X5 has come to the ball
    expect(dist(big.spots.x3, big.spots["3"])).toBeLessThan(40); // and X3 stayed home
    expect(dist(top.spots.x1, top.spots["2"])).toBeLessThan(60); // X1 dropped to the ball
    expect(dist(top.spots.x1, top.spots["1"])).toBeGreaterThan(200);
    expect(bestLabels("hammer", "driver-hammer", "2")).toEqual(["Baseline pass to 3 in the corner"]);
    expect(bestLabels("hammer", "driver-big", "2")).toEqual(["Drop it off to 5 cutting to the rim"]);
    expect(bestLabels("hammer", "driver-top", "2")).toEqual(["Kick it out to 1 at the top"]);
  });
  it("Hammer: the screen is set before the shooter uses it, and the pass leaves after he is in the corner", () => {
    const p = read("hammer", "hammer-coming");
    const { stage, from } = consequenceTimeline(p, bestOf(decisionFor(p, "4")!)[0])!;
    const set = stage.screens!.find((s) => s.actor === "4")!.t;
    const release = stage.ball[0].until;
    expect(from).toBeLessThan(set); // the read comes before the screen
    expect(set).toBeLessThan(release); // the screen is set before the pass
    expect(spotAt(stage, "3", set)![1]).toBeLessThan(300); // 3 is still on the wing when the screen is set
    expect(spotAt(stage, "3", release)![1]).toBeGreaterThan(400); // and in the corner when the ball leaves
    expect(holderAt(stage, 1)).toBe("3");
    // the defender's mistake plays the same sequence: ball watching gives up the hammer three
    const watch = decisionFor(p, "x3")!.choices.find((c) => !c.best)!;
    expect(holderAt(consequenceTimeline(p, watch)!.stage, 1)).toBe("3");
  });
  it("Post Splits: the passer's three reads are three different pictures, and the split screen is set before the cut", () => {
    const [wing, rim, skip] = [frame(read("post-splits", "post-wing")), frame(read("post-splits", "post-rim")), frame(read("post-splits", "post-skip"))];
    for (const f of [wing, rim, skip]) expect(f.holder).toBe("5");
    expect(dist(wing.spots.x1, wing.spots["1"])).toBeGreaterThan(60); // X1 is caught
    expect(dist(rim.spots.x1, rim.spots["1"])).toBeLessThan(45); // both went with the cutter
    expect(dist(rim.spots.x2, rim.spots["1"])).toBeLessThan(45);
    expect(dist(rim.spots.x2, rim.spots["2"])).toBeGreaterThan(80);
    expect(dist(skip.spots.x3, skip.spots["5"])).toBeLessThan(45); // the trap has arrived
    expect(dist(skip.spots.x3, skip.spots["3"])).toBeGreaterThan(200);
    expect(bestLabels("post-splits", "post-wing", "5")).toEqual(["Pass out to 1 on the wing"]);
    expect(bestLabels("post-splits", "post-rim", "5")).toEqual(["Hit 2 cutting to the rim"]);
    expect(bestLabels("post-splits", "post-skip", "5")).toEqual(["Skip it to 3 on the weak side"]);
    const split = read("post-splits", "split-screen");
    const { stage, to } = setupTimeline(split);
    expect(stage.screens!.find((s) => s.actor === "2")!.t).toBeLessThan(to); // 2 is set when 1 is asked for his cut
    // Coach T: a slip comes before the screen is set. 2 sets this one first, so his cut is not called a slip.
    for (const c of decisionFor(read("post-splits", "screener-rim"), "2")!.choices) expect(`${c.label} ${c.why}`).not.toMatch(/slip/i);
    // the same wording on the Chalkboard (Coach T, 2026-12-10): "Cut to the rim", and the step says the screen comes first
    const branch = plays.find((x) => x.id === "post-splits")!.reads!.options[1];
    expect(branch.open).toBe("Cut to the rim");
    expect(JSON.stringify(branch)).toContain("2 sets the screen, then cuts to the rim when both defenders follow 1.");
    expect(JSON.stringify(plays.find((x) => x.id === "post-splits"))).not.toMatch(/slip/i);
    // the weak side has a job: 3 and 4 exchange, and it is a read for 3 and for X3
    expect(bestLabels("post-splits", "split-screen", "3")).toEqual(["Exchange with 4: lift to the slot"]);
    expect(bestLabels("post-splits", "weak-side-trap", "x3")).toEqual(["Stay with 3 through the exchange"]);
  });
});

describe("slip, roll and cut (Coach T, 2026-12-09 and 2026-12-10)", () => {
  it("a play says slip only when that player never set the screen; after a set screen it is a roll or a cut", () => {
    const found: string[] = [];
    for (const play of plays)
      play.reads!.options.forEach((o, i) => {
        const steps = stepsFor(play, i);
        const text = `${o.open} ${steps.map((x) => x.say).join(" ")}`;
        const m = text.match(/(\d) slips to the rim/) ?? (/screener slips to the rim/.test(text) ? text.match(/(\d) never sets/) : null);
        if (!/slips to the rim/.test(text)) return;
        found.push(play.id);
        const who = m![1];
        expect((toStage(play, i).screens ?? []).filter((x) => x.actor === who && x.t >= play.reads!.from / steps.length), `${play.id} read ${i}`).toEqual([]);
      });
    expect(found).toEqual(["stagger-slip"]); // 5 never sets the second screen there
    for (const id of ["stagger-twirl", "flare-the-flarer", "veer", "drag-wide-pin", "elevator", "horns-flare", "cov-pindown"])
      expect(JSON.stringify(plays.find((x) => x.id === id)!.reads), id).toMatch(/rolls to the rim/);
  });
});

describe("every play and the 3 on 3 game", () => {
  it("all 49 plays are drills, with one possession for each authored coverage read", () => {
    expect(playDrills).toHaveLength(plays.length);
    for (const play of plays) {
      const d = drillFor(play.id)!;
      if (["iverson-curl", "line", "hammer", "post-splits"].includes(play.id)) continue; // written out role by role, with freezes of their own
      const imported = d.possessions.filter((p) => p.coverage.startsWith("read-")); // role reads sit after the play's own reads
      expect(imported.map((p) => p.coverageName), play.id).toEqual(play.reads!.options.map((o) => o.see));
      for (const [i, p] of imported.entries()) {
        const [best] = bestOf(p.decisions[0]);
        expect(bestOf(p.decisions[0]), p.id).toHaveLength(play.reads!.options[i].counter ? 2 : 1);
        expect(best.label.toLowerCase().endsWith(play.reads!.options[i].open.toLowerCase()), `${p.id} ${best.label}`).toBe(true);
        // the question is for the player holding the ball on the exact frame the court freezes on
        const { stage, to } = setupTimeline(p);
        expect(p.decisions[0].actor, p.id).toBe(holderAt(stage, to));
        expect(p.decisions[0].role, p.id).toBe(stage.inbounder === p.decisions[0].actor ? "Inbounder" : "Has the ball");
        const prompt = p.mode === "guided"
          ? stage.inbounder === p.decisions[0].actor ? "Who is open?" : "What is open?"
          : `You are ${holderAt(stage, to)} and you have the ball. What is open?`;
        expect(p.decisions[0].prompt, p.id).toBe(prompt);
        if (p.mode === "guided") expect(p.cueActor, p.id).toBeUndefined();
        else expect(p.cueActor, p.id).toMatch(/^x[1-5]$/);
        expect(p.review, p.id).toBe("Draft");
        expect(setupTimeline(p).to, p.id).toBeGreaterThan(0);
        expect(setupTimeline(p).to, p.id).toBeLessThan(1);
        const wrong = p.decisions[0].choices.find((c) => !c.best)!;
        expect(consequenceTimeline(p, wrong), p.id).toBeNull(); // nothing is made up for a wrong read
        expect(consequenceTimeline(p, bestOf(p.decisions[0])[0])!.stage, p.id).toBe(setupTimeline(p).stage);
      }
    }
  });
  it("scores imported reads only when the court shows the coverage before the response", () => {
    const scoredIds = ["zoom", "cov-high-pnr", "cov-side-pnr"];
    for (const drill of playDrills.filter((d) => d.id !== "iverson-curl")) {
      const scored = scoredIds.includes(drill.id);
      const seen: { id: string; spots: (readonly [number, number])[] }[] = [];
      for (const p of drill.possessions.filter((x) => x.coverage.startsWith("read-"))) {
        const { stage, to } = setupTimeline(p);
        if (!scored) {
          expect(p.mode, p.id).toBe("guided");
          continue;
        }
        expect(p.mode, p.id).toBeUndefined();
        expect(p.cueActor, p.id).toMatch(/^x[1-5]$/);
        const defenders = stage.actors.filter((a) => a.team === "defense");
        const spots = defenders.map((a) => spotAt(stage, a.id, to)!);
        for (const pre of seen) {
          const difference = Math.max(...spots.map((spot, i) => dist(spot, pre.spots[i])));
          expect(difference, `${p.id} vs ${pre.id}`).toBeGreaterThan(20);
        }
        seen.push({ id: p.id, spots });
      }
    }
  });
  it("a best answer in guided practice stays out of both parts of the score", () => {
    const drill = drillFor("elbow-scissors")!;
    const p = drill.possessions[0];
    const d = p.decisions[0];
    const s = run(drill, [
      { type: "assign", actor: d.actor }, { type: "start" },
      { type: "settle", phase: "setup", turn: 0, replay: 0 },
      { type: "pick", turn: 0, choice: d.choices.findIndex((c) => c.best) },
    ]);
    expect(s.picks).toHaveLength(1);
    expect(sessionScore(drill, s)).toEqual({ wins: 0, attempts: 0 });
  });
  it("when the ball changes hands before the read, the question follows the ball", () => {
    // Elbow Scissors: 1 starts with it and enters to 5 before the freeze. Zoom: 1 swings to 5.
    for (const id of ["elbow-scissors", "zoom"]) {
      const play = plays.find((x) => x.id === id)!;
      const d = drillFor(id)!;
      expect(play.ball, id).toBe("1");
      for (const p of d.possessions.filter((x) => x.coverage.startsWith("read-"))) {
        const { stage, to } = setupTimeline(p);
        expect(holderAt(stage, 0), p.id).toBe("1");
        expect(holderAt(stage, to), p.id).toBe("5");
        expect(p.decisions.map((x) => x.actor), id).toEqual(["5"]); // the play's own read is still the ball holder's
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
    const cueMode = d.possessions.every((p) => p.mode === "guided") ? "Guided practice" : "Visible cue";
    const coverages = d.possessions.map((p) => (p.plain ? `${p.coverageName} (${p.plain})` : p.coverageName)).join(" / ");
    return `| ${d.name} | \`${d.id}\` | ${d.possessions.length} | ${coverages.replace(/\|/g, " ")} | ${roles} | ${authored ? "Authored for each role" : "One playable read per coverage, role coverage in progress"} | ${cueMode} | ${wrong.every(Boolean) ? "Every choice" : wrong.some(Boolean) ? "Some choices" : "Right read only"} | ${review} |`;
  });
  const need = playDrills.filter((d) => d.id !== "iverson-curl");
  return [
    "# Decision engine rollout matrix",
    "",
    "Made from the data by `tests/decisions.test.ts`. Do not edit by hand: run `UPDATE_MATRIX=1 npx vitest run tests/decisions.test.ts`.",
    "",
    `Drills: ${allDrills.length} (${playDrills.length} plays and the 3 on 3 Lab). Possessions: ${allDrills.reduce((n, d) => n + d.possessions.length, 0)}. Decisions: ${allDrills.reduce((n, d) => n + d.possessions.reduce((m, p) => m + p.decisions.length, 0), 0)}.`,
    "",
    "Nothing here is marked as approved by Coach T, and nothing is marked as waiting for him (his call, 2026-12-10). He changes a read later if he does not like it after playing.",
    "- `In play`: written out role by role and looked through by Coach T.",
    "- `Draft`: brought in from the play's own reads, with one read per coverage for the player with the ball.",
    "",
    "| Play | Id | Coverages | Coverage reads | Playable roles (reads) | Frames | Decision mode | Consequence shown for | Review |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    "## Still to author, for coaching review",
    "",
    `- ${need.length} imported plays have one playable read per coverage. Zoom Action, High Pick and Roll, and Side Pick and Roll show the coverage before a scored read. The other ${need.filter((d) => d.possessions.every((p) => p.mode === "guided")).length} use the written cue in guided practice.`,
    "- Imported plays still need role decisions, defensive reads, and authored consequences for wrong choices. Add a visible coverage beat before promoting a guided read to scored practice.",
    "- Iverson Curl: all ten players have a read. It is the model for the other plays. The decisions are in `docs/DECISION_REVIEW_SHEET.html`.",
    "- 3 on 3 Lab: all 18 decisions are in play.",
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
  const block = (d: Drill) => d.possessions.map((p) => `<section><h3>${esc(p.actionName)} · ${esc(p.coverageName)}${p.plain ? ` (${esc(p.plain)})` : ""}</h3><p class="k">${esc(p.id)} · ${p.review}</p><div class="row">${picture(p)}<div><p><b>What the freeze shows:</b> ${esc(p.cue)}</p><p class="k">Dashed ring: the player to look at. Small ball: who has it.</p></div></div>${p.decisions.map((x) => `<h4>${x.actor.toUpperCase()} · ${esc(x.role)}</h4><p><b>Situation:</b> ${esc(x.situation ?? "")}<br><b>Prompt the athlete sees:</b> ${esc(x.prompt)}</p><table><tr><th></th><th>Choice</th><th>Grade</th><th>What happens</th><th>Why</th><th>Consequence shown</th><th>Coach T</th></tr>${x.choices.map((c, i) => { const after = consequenceTimeline(p, c); return `<tr><td>${"ABCD"[i]}</td><td>${esc(c.label)}</td><td class="${c.best ? "b" : "m"}">${c.best ? "Best" : "Miss"}</td><td>${esc(c.result)}</td><td>${esc(c.why)}</td><td>${after ? `Animated${c.passes ? `, ball goes ${[p.frames.kind === "authored" ? p.frames.freeze.holder : "", ...c.passes].map((k) => k.toUpperCase()).join(" to ")}` : c.passTo ? `, ball goes to ${c.passTo.toUpperCase()}` : ""}${c.move ? `, ${Object.keys(c.move).map((k) => k.toUpperCase()).join(" ")} move` : ""}${c.beats?.some((b) => b.screen) ? ", screen set before the drive" : c.beats?.length ? ", staged tag and recovery" : ""}` : "No animation yet"}</td><td class="box"></td></tr>`; }).join("")}</table>`).join("")}</section>`).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BTC Ballers IQ decision review sheet</title><style>body{font:15px/1.45 system-ui,sans-serif;max-width:1050px;margin:2rem auto;padding:0 1rem;color:#111}h2{margin-top:2.5rem;border-bottom:3px solid #F4942A}section{border:1px solid #ccc;border-radius:8px;padding:1rem;margin:1rem 0;break-inside:avoid}.row{display:flex;gap:1rem;flex-wrap:wrap;align-items:flex-start}.k{color:#555;font-size:13px}table{border-collapse:collapse;width:100%;margin:.4rem 0 1rem}td,th{border:1px solid #bbb;padding:.35rem .5rem;text-align:left;vertical-align:top;font-size:14px}.b{color:#0a6b2c;font-weight:700}.m{color:#a23b00;font-weight:700}.box{min-width:120px}svg{border-radius:6px}</style><h1>Decision review sheet</h1><p>Made from the data by <code>tests/decisions.test.ts</code>. Coach T looked through these on 2026-12-10. Nothing is labeled as approved. If a read plays wrong, write the correction in the last column or tell Claude the row.</p><h2>Iverson Curl, in the app (${iversonCurl.possessions.reduce((n, p) => n + p.decisions.length, 0)} decisions)</h2>${block(iversonCurl)}<h2>3 on 3 Lab (${threeOnThreeDrill.possessions.reduce((n, p) => n + p.decisions.length, 0)} decisions)</h2>${block(threeOnThreeDrill)}${["hammer", "post-splits"].map((id) => { const d = drillFor(id)!; return `<h2>${esc(d.name)} (${d.possessions.reduce((n, p) => n + p.decisions.length, 0)} decisions, ${assignmentsOf(d).length} playable roles)</h2><p>Each freeze is a moment of the play's own movement. "Accepted answers" are the rows graded Best.</p>${block(d)}`; }).join("")}</html>\n`;
}
describe("the review sheet", () => {
  const file = "docs/DECISION_REVIEW_SHEET.html";
  it("is in step with the data, and follows the house rules", () => {
    if (process.env.UPDATE_MATRIX) writeFileSync(file, sheet());
    expect(existsSync(file) ? readFileSync(file, "utf8") : "").toBe(sheet());
    expect(sheet()).not.toMatch(/—|approved by|\btrad(e|es|ed|ing)\b/i);
    expect(sheet()).toContain("ball goes 1 to 4 to 2");
    // Hammer and Post Splits are in the sheet, every flagged call points at a real decision, and every role has a freeze picture
    for (const id of ["hammer", "post-splits"]) {
      const d = drillFor(id)!;
      expect(sheet()).toContain(`<h2>${d.name} (`);
      for (const p of d.possessions) expect(p.frames.kind, p.id).toBe("authored");
    }
    expect(sheet()).not.toMatch(/coach review required|Coaching call/i); // Coach T, 2026-12-10: nothing is marked as waiting for him
  });
});
