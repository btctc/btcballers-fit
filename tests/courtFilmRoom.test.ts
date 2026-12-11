import { describe, expect, test } from "vitest";
import type { StagePlay } from "@/components/CourtStage";
import { at } from "@/lib/courtMath";
import { courtClip, courtClock, DRILL_HOLD_MS, TEACH_MOVE_MS } from "@/lib/courtPlayback";
import { bestOf, consequenceTimeline, holderAt, sessionFor, setupTimeline, spotAt, assignmentsOf } from "@/lib/decisions";
import { drillFor } from "@/lib/decisionLibrary";
import { diagrams } from "@/lib/diagrams";
import { filmShelf } from "@/lib/filmRoom";
import { iversonCurl } from "@/lib/iversonCurl";
import { plays, stepsFor, toStage } from "@/lib/plays";
import { coverages, labStage } from "@/lib/pnrLab";
import { ballAt, toPossession } from "@/lib/possession";
import { sidePnrLab } from "@/lib/sidePnrLab";
import { choiceStage, scenes } from "@/lib/threeOnThree";

const play = (id: string) => plays.find((candidate) => candidate.id === id)!;
const actor = (stage: StagePlay, id: string) => stage.actors.find((item) => item.id === id)!;

function expectOutsideExchange(stage: StagePlay, giver: string, receiver: string) {
  const transfer = stage.ball.findIndex((beat) => beat.actor === receiver && beat.flight !== undefined);
  expect(transfer).toBeGreaterThan(0);
  expect(stage.ball[transfer - 1].actor).toBe(giver);
  const release = stage.ball[transfer - 1].until;
  const flight = stage.ball[transfer].flight!;
  for (const t of [release, release + flight / 2, release + flight]) {
    const [gx, gy] = at(actor(stage, giver).path, t);
    const [rx, ry] = at(actor(stage, receiver).path, t);
    expect(Math.hypot(rx - gx, ry - gy)).toBeGreaterThan(30);
    expect((rx - gx) * (gx - 250) + (ry - gy) * (gy - 413)).toBeGreaterThan(0);
  }
}

describe("outside-shoulder handoffs", () => {
  test("Zoom and its under read exchange outside, and a keeper keeps the ball", () => {
    const zoom = play("zoom");
    expectOutsideExchange(toStage(zoom), "5", "2");
    expectOutsideExchange(toStage(zoom, 1), "5", "2");
    expect(toStage(zoom, 2).ball.at(-1)?.actor).toBe("5");
    const possession = toPossession(zoom);
    const exchange = possession.ball.passes.at(-1)!;
    expect(exchange.arrive - exchange.leave).toBeCloseTo(0.035, 3);
    expect(ballAt(possession, exchange.arrive).holder).toBe("2");
  });

  test("the Iverson counter, 3v3, and the teaching diagram use the same outside shoulder", () => {
    const counter = iversonCurl.possessions.find((p) => p.coverage === "handoff-trail")!;
    for (const read of counter.decisions) {
      for (const choice of read.choices.filter((c) => c.handoff)) {
        expectOutsideExchange(consequenceTimeline(counter, choice)!.stage, "5", "3");
      }
    }
    const chase = scenes.find((s) => s.id === "dho-chase")!;
    expectOutsideExchange(choiceStage(chase, chase.reads[0].choices.find((c) => c.won)!), "2", "1");
    expect(choiceStage(chase, chase.reads[1].choices.find((c) => c.label === "Pass early and step away")!).ball.at(-1)?.flight).toBeUndefined();
    expectOutsideExchange(diagrams.dho, "5", "2");
  });
});

function expectLeftExchange(stage: StagePlay, lifting: string, filling: string) {
  const lift = actor(stage, lifting).path;
  const fill = actor(stage, filling).path;
  expect(lift.at(-1)![1]).toBeLessThan(lift[0][1] - 120);
  expect(fill.at(-1)![1]).toBeGreaterThan(fill[0][1] + 120);
  for (let i = 0; i <= 100; i++) {
    const [ax, ay] = at(lift, i / 100);
    const [bx, by] = at(fill, i / 100);
    if (i >= 85 || fill[0][0] < 180) expect(Math.max(ax, bx)).toBeLessThan(180);
    expect(Math.hypot(ax - bx, ay - by)).toBeGreaterThan(36);
  }
}

test("5v5 exchanges leave the drive and the Blitz elbow outlet intact", () => {
  for (const coverage of coverages) {
    const stage = labStage(coverage);
    if (coverage.id === "blitz") {
      expect(at(actor(stage, "4").path, 1)).toEqual([186, 266]);
      expect(at(actor(stage, "3").path, 1)).toEqual([71, 268]);
      expect(labStage(coverage, "flash").ball.at(-1)?.actor).toBe("4");
    } else {
      expectLeftExchange(stage, "3", "4");
    }
  }
  for (const index of play("peja").reads!.options.keys()) expectLeftExchange(toStage(play("peja"), index), "4", "1");
  for (const lane of sidePnrLab.coverages) expectLeftExchange(sidePnrLab.stage(lane), "3", "4");
  for (const [id, fill] of [["zoom", "1"], ["cov-high-pnr", "4"], ["horns-flare-dive", "1"], ["miami", "4"]]) {
    const item = play(id);
    for (const index of item.reads!.options.keys()) expectLeftExchange(toStage(item, index), "3", fill);
  }
});

test("the weak-side pindown precedes the lift in every side ball-screen read", () => {
  const item = play("cov-side-pnr");
  for (const index of item.reads!.options.keys()) {
    const stage = toStage(item, index);
    const screen = stage.screens!.find((s) => s.actor === "2")!;
    expect(at(actor(stage, "3").path, screen.t)).toEqual(item.start["3"]);
    expect(at(actor(stage, "2").path, screen.t)).toEqual([72, 353]);
    expect(at(actor(stage, "3").path, 2 / stepsFor(item, index).length)).toEqual([68, 237]);
    expect(stage.ball[0].actor).toBe("1");
  }
});

test("Film Room includes each playable catalog entry once and features the authored Iverson drill", () => {
  expect(filmShelf).toHaveLength(plays.length);
  expect(new Set(filmShelf.map((p) => p.id)).size).toBe(plays.length);
  expect(filmShelf.find((p) => p.id === iversonCurl.id)).toMatchObject({ reads: 11, mode: "Court reads" });
  // Hammer has scored court reads since the 2026-12-10 role batch. Flex is still guided practice.
  expect(filmShelf.find((p) => p.id === "hammer")).toMatchObject({ reads: 6, mode: "Court reads" });
  expect(filmShelf.find((p) => p.id === "flex")).toMatchObject({ mode: "Guided practice" });
});


test("Elbow Scissors earns either shot or handoff from one freeze and leaves the next help read for 4", () => {
  const p = drillFor("elbow-scissors")!.possessions[1];
  const setup = setupTimeline(p);
  const [shot, handoff] = bestOf(p.decisions[0]);
  expect(shot.label).toBe("5 turns and shoots");
  expect(handoff.label).toBe("5 dribbles at 4 for a handoff");
  const result = consequenceTimeline(p, handoff)!;
  expectOutsideExchange(result.stage, "5", "4");
  expect(holderAt(result.stage, 1)).toBe("4");
  expect(spotAt(result.stage, "x4", 1)).toEqual([401, 297]);
  expect(spotAt(result.stage, "4", 1)).toEqual([378, 323]);
  for (const player of setup.stage.actors) {
    expect(spotAt(result.stage, player.id, result.from)).toEqual(spotAt(setup.stage, player.id, setup.to));
  }
  expect(drillFor("elbow-scissors")!.possessions[0].decisions[0].choices.at(-1)?.best).toBe(false);
});

test("the shared game clock uses longer cuts and exchanges without moving the freeze", () => {
  const stage = toStage(play("elbow-scissors"), 1, true);
  const paths = stage.actors.filter((a) => a.team === "offense").map((a) => a.path);
  const beats = stage.beatMs!;
  expect(beats[0]).toBeLessThan(beats[2]);
  expect(beats[3]).toBeGreaterThanOrEqual(1750);
  const freeze = 3 / 4;
  const setup = courtClip(paths, beats, 0, freeze);
  const answer = courtClip(paths, beats, freeze, 1);
  expect(setup.duration + answer.duration).toBe(courtClock(beats).total);
  expect(setup.position(setup.duration)).toBe(freeze);
  expect(answer.position(0)).toBe(freeze);
  expect(answer.position(answer.duration)).toBe(1);
  const slow = courtClock(beats.map((b) => b * 1.5), 400);
  expect(slow.locate(slow.end(2))).toEqual({ step: 2, progress: 1 });
});

// Coach T, 2026-12-10: the Film Room moved too fast. A drill now runs at the Chalkboard's teaching
// speed: the same time for every step, a short beat between steps, and the freeze in the same place.
test("a decision drill plays at the Chalkboard's teaching speed and stops on the same freeze", () => {
  const stage = toStage(play("elbow-scissors"), 1, true);
  const paths = stage.actors.filter((a) => a.team === "offense").map((a) => a.path);
  const beats = stage.beatMs!;
  const freeze = 3 / 4;
  const game = courtClip(paths, beats, 0, freeze);
  const teach = courtClip(paths, beats, 0, freeze, "teach");
  expect(teach.duration).toBe(3 * TEACH_MOVE_MS + 2 * DRILL_HOLD_MS); // three steps, two beats between, no wait at the freeze
  expect(teach.duration).toBeGreaterThan(game.duration);
  expect(teach.position(0)).toBe(0);
  expect(teach.position(TEACH_MOVE_MS / 2)).toBeCloseTo(1 / 8); // halfway through the first of four steps
  expect(teach.position(TEACH_MOVE_MS + DRILL_HOLD_MS / 2)).toBe(1 / 4); // holding between steps
  expect(teach.position(teach.duration)).toBe(freeze);
  const answer = courtClip(paths, beats, freeze, 1, "teach");
  expect(answer.position(0)).toBe(freeze);
  expect(answer.duration).toBe(TEACH_MOVE_MS);
  expect(answer.position(answer.duration)).toBe(1);
  // a clip with no steps of its own is slowed by the same ratio, and never under 1.8 seconds
  expect(courtClip(paths, undefined, 0, 1, "teach").duration).toBeGreaterThanOrEqual(1800);
  expect(courtClip(paths, undefined, 0, 1, "teach").duration).toBeGreaterThan(courtClip(paths, undefined, 0, 1).duration * 2);
});

test("the entire catalog auto-assigns a sole role and leaves genuine role selection open", () => {
  // Line has six playable roles since the 2026-12-10 role batch, so it opens on the role picker.
  // Double Drag is a play with one role, so it still starts straight away.
  expect(sessionFor(drillFor("line")!).actor).toBeNull();
  expect(assignmentsOf(drillFor("line")!).map((a) => a.actor)).toEqual(["2", "3", "4", "5", "x2", "x5"]);
  expect(sessionFor(drillFor("double-drag")!).actor).not.toBeNull();
  const { stage: inbound } = setupTimeline(drillFor("line")!.possessions[0]);
  expect(inbound.inbounder).toBe("3");
  expect(spotAt(inbound, "x3", 0)![1]).toBeLessThan(462);
  expect(sessionFor(drillFor("iverson-curl")!).actor).toBeNull();
  expect(sessionFor(drillFor("three-on-three")!).seats).toEqual({ offense: "1", defense: "x1" });
});
