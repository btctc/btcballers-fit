import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AchievementShare, PlayerShare, SHARE_H } from "@/components/ShareCard";
import { EMPTY_STORE } from "@/lib/mastery";
import { addCheckIn, addMakes, EMPTY_SHOTS, type ShotStore } from "@/lib/shots";
import { playerShareData, pointsOutside, shareFileName, standalone } from "@/lib/sharePicture";

// Coach T, 2026-12-02: a picture the athlete can post. These hold what may be on it and what
// may never be on it.

const day = "2026-12-01";
// a feelings check-in, with words that must never reach a share picture
const shots: ShotStore = addCheckIn(addMakes(addMakes(EMPTY_SHOTS, day, "ft", 600, 1), day, "mid", 450, 2), day, "frustrated", "my shot felt terrible today", 3);
const progress = { mastery: EMPTY_STORE, reads: [], quiz: { stars: { rookie: 3, "sixth-man": 2 }, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots };
const me = { name: "Tc", number: "23", look: { skin: 3, hair: "fade" as const, hairColor: "#1B1410", band: false, c1: "#1E5BD8", c2: "#FFD400" } };
const data = playerShareData(progress, []);
const earned = data.list.filter((a) => a.earned);
const player = (size: "post" | "story" = "post") => renderToStaticMarkup(h(PlayerShare, { me, title: data.title, badges: data.badges, of: data.of, stats: data.stats, featured: earned.slice(0, 3), size }));
const badge = (size: "post" | "story" = "post") => renderToStaticMarkup(h(AchievementShare, { me, title: data.title, badge: earned[0], size }));

describe("the share pictures", () => {
  it("the player card shows the nickname, number, title, badge count and makes only", () => {
    expect(earned.length).toBeGreaterThan(0);
    const p = player();
    expect(p).toContain(">TC<");
    expect(p).toContain("#23");
    expect(p).toContain("SIXTH MAN");
    expect(p).toContain(`>${data.badges}<`);
    expect(data.stats.map((s) => s.label)).toEqual(["Makes", "Workouts", "Days in a row"]);
    expect(data.stats[0].value).toBe("1,050");
    expect(p).not.toMatch(/%|attempt|percent/i); // shooting is makes only
  });
  it("the badge card shows the badge, how it was earned and who earned it", () => {
    const b = badge();
    expect(b).toContain(earned[0].name.toUpperCase());
    expect(b).toContain(earned[0].how);
    expect(b).toContain("BADGE EARNED");
    expect(b).toContain(">TC<");
  });
  it("every picture carries the BTC Ballers logo and the address", () => {
    for (const p of [player(), player("story"), badge(), badge("story")]) {
      expect(p).toContain('href="/logo.png"');
      expect(p).toContain("btcballers.training");
      expect(p).toContain("BTC BALLERS IQ");
    }
  });
  it("nothing from the feelings check-in is ever on a picture", () => {
    for (const p of [player(), player("story"), badge(), badge("story")]) {
      expect(p.toLowerCase()).not.toContain("frustrated");
      expect(p.toLowerCase()).not.toContain("terrible");
      expect(p.toLowerCase()).not.toMatch(/feel|check-in|checkin/);
    }
    expect(JSON.stringify(data).toLowerCase()).not.toContain("frustrated");
  });
  it("only earned badges can be featured, and never more than three", () => {
    const locked = data.list.find((a) => !a.earned)!;
    const picked = playerShareData(progress, [locked.id, ...earned.map((a) => a.id)]);
    expect(picked.featured.every((a) => a.earned)).toBe(true);
    expect(picked.featured.length).toBeLessThanOrEqual(3);
  });
  it("with no badges picked, the card shows the three hardest earned badges", () => {
    expect(data.featured.length).toBe(Math.min(3, earned.length));
    expect(data.featured.every((a) => a.earned)).toBe(true);
    const top = Math.max(...earned.map((a) => a.tier));
    expect(data.featured[0].tier).toBe(top);
    // a picked badge wins over the fallback
    const one = earned[earned.length - 1];
    expect(playerShareData(progress, [one.id]).featured.map((a) => a.id)).toEqual([one.id]);
  });
  it("the two sizes are a post and a story", () => {
    expect(player()).toContain(`viewBox="0 0 1080 ${SHARE_H.post}"`);
    expect(player("story")).toContain(`viewBox="0 0 1080 ${SHARE_H.story}"`);
    expect([SHARE_H.post, SHARE_H.story]).toEqual([1350, 1920]);
  });
  it("a picture stands on its own: fonts and logo are put inside it", () => {
    const assets = { logo: "data:image/png;base64,AAAA", fonts: [{ family: "Anton", weight: "400", data: "data:font/woff2;base64,BBBB" }] };
    for (const raw of [player(), badge()]) {
      expect(pointsOutside(raw)).toBe(true); // as drawn on the page it leans on /logo.png
      const alone = standalone(raw, assets);
      expect(pointsOutside(alone)).toBe(false);
      expect(alone).toContain("@font-face{font-family:'Anton'");
      expect(alone).toContain('href="data:image/png;base64,AAAA"');
      expect(alone.startsWith("<svg")).toBe(true);
    }
  });
  it("the file gets a plain, safe name", () => {
    expect(shareFileName("Tc", "5,000 Makes", "post")).toBe("btc-ballers-iq-tc-5-000-makes-post.png");
    expect(shareFileName("../../x<>", "player card", "story")).toBe("btc-ballers-iq-x-player-card-story.png");
    expect(shareFileName("", "player card", "post")).toBe("btc-ballers-iq-player-card-post.png");
  });
});
