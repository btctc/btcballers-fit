import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import BadgeIcon, { honorFor } from "@/components/BadgeIcon";
import { achievements, FAMILY_OF } from "@/lib/achievements";
import { EMPTY_STORE } from "@/lib/mastery";
import { EMPTY_SHOTS } from "@/lib/shots";

// Coach T, 2026-12-02: badges must not look generic, and the look he approved on the review
// sheets is struck metal with a dark enamel face. These tests hold the rules of that look.

const list = achievements({ mastery: EMPTY_STORE, reads: [], quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots: EMPTY_SHOTS });
const short = (a: (typeof list)[number]) => (a.icon === "stack" ? `${a.target / 1000}K` : a.icon === "calendar" ? String(a.target) : "");
const me = { number: "7", color: "#1E5BD8" };
type Extra = { level?: number; tier?: 1 | 2 | 3 | 4 | 5; state?: "locked" | "earned"; simple?: boolean };
// the badge as the app draws it, with the ids taken out so two drawings can be compared
const draw = (a: (typeof list)[number], x: Extra = {}) =>
  renderToStaticMarkup(
    h(BadgeIcon, { family: FAMILY_OF[a.group], icon: a.icon, tier: x.tier ?? a.tier, state: x.state ?? "earned", label: short(a), rank: a.rank, ranks: a.ranks, bars: a.bars, level: x.level ?? a.level, levels: a.levels, simple: x.simple, mark: me }),
  ).replace(/ id="[^"]*"|url\(#[^)]*\)/g, "");

describe("the badge artwork", () => {
  it("no two of the 49 are drawn the same, earned or locked", () => {
    expect(list).toHaveLength(49);
    for (const state of ["earned", "locked"] as const) {
      const seen = new Map<string, string>();
      for (const a of list) {
        const p = draw(a, { state, level: a.levels ? 1 : undefined, tier: a.levels ? 1 : undefined });
        expect(seen.get(p), `${state}: ${a.name} is drawn the same as ${seen.get(p)}`).toBeUndefined();
        seen.set(p, a.name);
      }
    }
  });
  it("two badges on one ladder in the same metal are told apart by pips", () => {
    const k1 = list.find((a) => a.id === "makes-1k")!;
    const k25 = list.find((a) => a.id === "makes-2-5k")!;
    expect([k1.tier, k25.tier, k1.bars, k25.bars]).toEqual([1, 1, 0, 1]);
    expect(draw(k1)).not.toContain("data-bar");
    expect((draw(k25).match(/data-bar/g) ?? []).length).toBe(1);
  });
  it("laurels and crowns are only on the hardest badges", () => {
    const honored = list.map((a) => ({ a, honor: honorFor(a) })).filter((x) => x.honor);
    for (const { a, honor } of honored) {
      expect(a.tier, a.name).toBeGreaterThanOrEqual(4);
      if (honor === "crown") expect(a.tier, a.name).toBe(5);
    }
    expect(list.filter((a) => a.tier === 5 && !a.levels).every((a) => honorFor(a) === "crown")).toBe(true);
    expect(list.filter((a) => a.tier <= 3).some((a) => honorFor(a))).toBe(false);
    // a badge that has not been earned never wears one
    const top = list.find((a) => a.id === "makes-250k")!;
    expect(draw(top)).toContain('data-honor="crown"');
    expect(draw(top, { state: "locked" })).not.toContain("data-honor");
  });
  it("each shooting workout has its own picture, and wears its level from I to VI", () => {
    const workouts = list.filter((a) => a.levels);
    expect(workouts.map((a) => a.icon)).toEqual(["pullup", "btc150", "fivespot", "gameaction"]);
    const roman = ["I", "II", "III", "IV", "V", "VI"];
    for (const w of workouts) {
      expect(draw(w, { level: 0, state: "locked" }), w.name).not.toContain("data-level");
      for (let level = 1; level <= 6; level += 1) {
        const p = draw(w, { level });
        expect(p, `${w.name} level ${level}`).toContain(`data-level="${level}"`);
        expect(p, `${w.name} level ${level}`).toContain(`>${roman[level - 1]}</text>`);
      }
      expect(honorFor({ ...w, level: 6 }), w.name).toBe("laurel");
      expect(honorFor({ ...w, level: 5 }), w.name).toBeUndefined();
    }
    expect(draw(workouts[1], { level: 1 })).toContain("/logo.png"); // BTC Ballers 150 carries the real logo
  });
  it("a locked badge carries nothing of the athlete: no number, no color", () => {
    for (const a of list) {
      const p = draw(a, { state: "locked" });
      expect(p, a.name).not.toContain("badge-number");
      expect(p, a.name).not.toContain("data-mine");
      expect(p.toUpperCase(), a.name).not.toContain(me.color);
    }
    expect(draw(list[0])).toContain("badge-number");
  });
  it("a jersey color too dark for the enamel is lifted until it can be seen", () => {
    const black = renderToStaticMarkup(h(BadgeIcon, { family: "medal", icon: "ball", tier: 3, state: "earned", mark: { number: "5", color: "#0A0A0A" } }));
    expect(black).not.toContain('fill="#0A0A0A"');
    expect(black).toContain("badge-number");
  });
  it("nothing blurs or glows, so a page of badges stays light on a phone", () => {
    for (const a of list) expect(draw(a), a.name).not.toMatch(/filter|drop-shadow|feGaussian/);
  });
  it("the small badge keeps the picture and drops the extras, so it stays readable", () => {
    const top = list.find((a) => a.id === "makes-250k")!;
    const small = draw(top, { simple: true });
    expect(small).not.toContain("data-honor");
    expect(small).not.toContain("badge-number");
    expect(small).toContain("250K");
  });
});
