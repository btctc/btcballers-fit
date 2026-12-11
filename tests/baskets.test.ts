// Made baskets (Coach T, 2026-12-10). A branch that ends in a basket names its shooter, and the
// court draws the ball going in from that. A branch that ends in a screen, a spacing move or a
// live pass names nobody, so the right-read feedback is all the athlete gets.
import { describe, expect, it } from "vitest";
import { ballAt } from "@/components/CourtStage";
import { BASKETS, LAB_BASKETS, basketKey } from "@/lib/baskets";
import { bestOf, consequenceTimeline, decisionFor, firstSession, holderAt, playSession, sessionScore, sideOf, spotAt, type Session, type SessionEvent } from "@/lib/decisions";
import { allDrills, drillFor } from "@/lib/decisionLibrary";
import { plays, shotFor } from "@/lib/plays";
import { pnrLab, type Lab } from "@/lib/pnrLab";
import { sidePnrLab } from "@/lib/sidePnrLab";

const branches = allDrills.flatMap((d) => d.possessions.flatMap((p) => p.decisions.flatMap((dd) => dd.choices.map((c) => ({ drill: d, p, actor: dd.actor, c, key: basketKey(p.id, dd.actor, c) })))));
const read = (drill: string, coverage: string, actor: string, label: string) => {
  const p = drillFor(drill)!.possessions.find((x) => x.coverage === coverage)!;
  return { p, c: decisionFor(p, actor)!.choices.find((x) => x.label === label)! };
};

describe("which branches end in a basket", () => {
  it("every entry in the list is a real branch, and the list is the only source for authored reads", () => {
    const keys = new Set(branches.map((b) => b.key));
    for (const key of Object.keys(BASKETS)) expect(keys.has(key), key).toBe(true);
    for (const b of branches.filter((x) => !x.p.coverage.startsWith("read-"))) expect(b.c.shot, b.key).toBe(BASKETS[b.key]);
  });
  it("the shooter is on offense, holds the ball when the branch ends, and is on the floor", () => {
    const withShot = branches.filter((b) => b.c.shot);
    expect(withShot.length).toBeGreaterThan(200);
    for (const b of withShot) {
      const end = consequenceTimeline(b.p, b.c);
      expect(end, b.key).not.toBeNull();
      expect(sideOf(b.c.shot!), b.key).toBe("offense");
      expect(holderAt(end!.stage, end!.to), b.key).toBe(b.c.shot);
      expect(ballAt(end!.stage, end!.to)[1], b.key).toBeLessThanOrEqual(462); // not an inbounder still out of bounds
      // the ball has been caught: the shot leaves the shooter's hands, never from mid-pass
      const hands = spotAt(end!.stage, b.c.shot!, end!.to)!;
      const ball = ballAt(end!.stage, end!.to);
      expect(Math.hypot(ball[0] - hands[0], ball[1] - hands[1]), b.key).toBeLessThan(1);
    }
  });
  it("a play's own read names the shooter the play data names", () => {
    for (const play of plays) {
      const drill = drillFor(play.id)!;
      for (const p of drill.possessions.filter((x) => x.coverage.startsWith("read-"))) {
        const i = Number(p.coverage.slice(5));
        for (const c of p.decisions[0].choices) {
          if (!c.best) expect(c.shot, `${p.id} ${c.label}`).toBeUndefined();
          else expect([shotFor(play, i), shotFor(play, i, true)], `${p.id} ${c.label}`).toContain(c.shot);
        }
      }
    }
  });
  it("on defense, a right read never ends with the other team scoring", () => {
    for (const b of branches.filter((x) => sideOf(x.actor) === "defense" && x.c.best)) expect(b.c.shot, b.key).toBeUndefined();
  });
});

describe("the two regressions Coach T asked for", () => {
  it("Iverson Curl: 5's step-up screen is a right read that ends in a screen, so no ball goes in", () => {
    const { p, c } = read("iverson-curl", "top-lock-step-up", "5", "Step up and screen for 1");
    expect(c.best).toBe(true);
    expect(c.result).toBe("1 comes off to the open side"); // the feedback is still there
    expect(c.shot).toBeUndefined();
    const end = consequenceTimeline(p, c)!;
    expect(holderAt(end.stage, end.to)).toBe("1"); // 1 still has it: the possession is live
    // 4's spacing on the same play is the same: right, and still live
    expect(read("iverson-curl", "top-lock-step-up", "4", "Space to the far slot").c).toMatchObject({ best: true });
    expect(read("iverson-curl", "top-lock-step-up", "4", "Space to the far slot").c.shot).toBeUndefined();
  });
  it("Hammer: the baseline pass ends in 3's made corner three", () => {
    const { p, c } = read("hammer", "driver-hammer", "2", "Baseline pass to 3 in the corner");
    expect(c).toMatchObject({ best: true, shot: "3", result: "Corner three" });
    const end = consequenceTimeline(p, c)!;
    expect(holderAt(end.stage, end.to)).toBe("3");
    const [x, y] = ballAt(end.stage, end.to);
    expect(x).toBeLessThan(60); // the left corner
    expect(y).toBeGreaterThan(400);
    // the driver's wrong reads on the same picture end with nobody scoring
    for (const wrong of decisionFor(p, "2")!.choices.filter((x) => !x.best)) expect(wrong.shot, wrong.label).toBeUndefined();
  });
});

// Checked against the court action on 2026-12-10, at Codex's request: who has the ball when the
// action ends, whether he is at the rim or in an open shot, and how close the nearest defender is.
describe("the 3 on 3 baskets, against the court", () => {
  const end = (coverage: string, actor: string, label: string) => {
    const { p, c } = read("three-on-three", coverage, actor, label);
    const t = consequenceTimeline(p, c)!;
    const holder = holderAt(t.stage, t.to);
    const at = spotAt(t.stage, holder, t.to)!;
    const defenders = t.stage.actors.filter((a) => a.team === "defense").map((a) => spotAt(t.stage, a.id, t.to)!);
    return { shot: c.shot, holder, rim: Math.hypot(at[0] - 250, at[1] - 413), nearest: Math.min(...defenders.map((d) => Math.hypot(d[0] - at[0], d[1] - at[1]))) };
  };
  it("six finishes at the rim: the ball is within five feet of it and no defender is within six feet", () => {
    for (const [coverage, actor, label, shooter] of [
      ["pnr-switch:defense", "x1", "Keep chasing the ball", "2"],
      ["dho-under:defense", "x2", "Jump to the receiver and leave the giver", "2"],
      ["give-go-overplay:offense", "1", "Cut behind X1 to the rim", "1"],
      ["give-go-overplay:offense", "2", "Lead the cutter into space", "1"],
      ["give-go-overplay:offense", "3", "Stay wide for the kickout", "1"],
      ["give-go-help:defense", "x1", "Follow directly behind and reach", "1"],
      ["give-go-help:defense", "x3", "Stay glued to the corner", "1"],
    ] as const) {
      const e = end(coverage, actor, label);
      expect(e, label).toMatchObject({ shot: shooter, holder: shooter });
      expect(e.rim, label).toBeLessThan(50);
      expect(e.nearest, label).toBeGreaterThan(60);
    }
  });
  it("the pull-up against the drop is an open shot: fifteen feet out with the defense off him", () => {
    const e = end("pnr-drop:offense", "1", "Take the balanced pull-up");
    expect(e).toMatchObject({ shot: "1", holder: "1" });
    expect(e.rim).toBeGreaterThan(120);
    expect(e.nearest).toBeGreaterThan(45);
  });
  it("a drive that still needs a read, and a kickout that ends at the catch, stay live", () => {
    // the handoff's "edge to the rim" ends 14 feet out with X2 still below the ball
    expect(end("dho-chase:offense", "1", "Take it outside and turn downhill")).toMatchObject({ shot: undefined, holder: "1" });
    expect(end("dho-chase:offense", "1", "Take it outside and turn downhill").rim).toBeGreaterThan(120);
    expect(end("pnr-switch:defense", "x2", "Sink back to the screener").shot).toBeUndefined(); // downhill, with a defender seven feet away
    expect(end("pnr-switch:defense", "x3", "Commit to the paint early").shot).toBeUndefined(); // the corner catch is an outlet
    expect(end("dho-under:defense", "x3", "Chase across the floor").shot).toBeUndefined();
    expect(end("give-go-help:defense", "x2", "Turn toward the cutter and lose the ball").shot).toBeUndefined(); // a wing drive, 14 feet out
    expect(end("pnr-drop:offense", "2", "Roll down the open lane").shot).toBeUndefined(); // the ball handler still has the read
  });
});

describe("replay and score", () => {
  it("replaying a branch that ends in a basket adds no pick and no credit", () => {
    const hammer = drillFor("hammer")!;
    const run = (events: SessionEvent[], s: Session = { ...firstSession }) => events.reduce((st, e) => playSession(hammer, st, e), s);
    let s = run([{ type: "assign", actor: "2" }, { type: "start" }, { type: "settle", phase: "setup", turn: 0, replay: 0 }]);
    const p = hammer.possessions.find((x) => x.coverage === "driver-hammer")!;
    const pick = decisionFor(p, "2")!.choices.findIndex((c) => c.shot === "3");
    s = run([{ type: "pick", choice: pick, turn: 0 }, { type: "settle", phase: "outcome", turn: 0, replay: 0 }], s);
    const before = sessionScore(hammer, s);
    expect(before).toEqual({ wins: 1, attempts: 1 });
    for (let k = 0; k < 3; k += 1) s = run([{ type: "replay" }, { type: "settle", phase: "outcome", turn: 0, replay: k + 1 }], s);
    expect(s.picks).toHaveLength(1);
    expect(sessionScore(hammer, s)).toEqual(before);
    expect(bestOf(decisionFor(p, "2")!)[0].shot).toBe("3");
  });
});

describe("the Pick and Roll Labs", () => {
  const labs: Lab[] = [pnrLab, sidePnrLab];
  it("every entry is a real outcome, and its shooter holds the ball when the outcome ends", () => {
    const seen = new Set<string>();
    for (const lab of labs)
      for (const coverage of lab.coverages)
        for (const choice of lab.choices) {
          const key = `${lab.id}/${coverage.id}/${choice.id}`;
          seen.add(key);
          const shooter = LAB_BASKETS[key];
          if (!shooter) continue;
          const stage = lab.stage(coverage, choice.id);
          expect(holderAt(stage, 1), key).toBe(shooter);
          expect(["Optimal", "Strong"], key).toContain(coverage.outcomes[choice.id].grade); // a basket is never a poor or risky play
        }
    for (const key of Object.keys(LAB_BASKETS)) expect(seen.has(key), key).toBe(true);
  });
  it("a pass out of a trap leaves the possession live", () => {
    for (const choice of ["pocket", "flash", "corner"]) expect(LAB_BASKETS[`pnr/blitz/${choice}`], choice).toBeUndefined();
  });
});
