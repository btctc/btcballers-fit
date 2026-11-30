// Two addresses, one site: each request has to land in the right place.
import { describe, expect, it } from "vitest";
import { makeBackup, type Progress } from "@/lib/backup";
import { APP_HOST, canonicalFor, hostKind, routeFor, SITE_HOST } from "@/lib/domains";
import { hasProgress, MAX_MOVE_CHARS, MOVE_PREFIX, moveFragment, readMove } from "@/lib/move";
import type { ReadRecord } from "@/lib/training";

describe("which address shows what", () => {
  it("knows the business site, the app, and everything else", () => {
    expect(hostKind("btcballers.fit")).toBe("site");
    expect(hostKind("WWW.btcballers.fit")).toBe("site");
    expect(hostKind("btcballers.training:3000")).toBe("app");
    expect(hostKind("btcballers-abc123-btctcs-projects.vercel.app")).toBe("other");
    expect(hostKind("localhost:3000")).toBe("other");
    expect(hostKind("btcballers.fit.evil.example")).toBe("other");
    expect(hostKind(null)).toBe("other");
  });
  it("the app's address opens on Today's training", () => {
    expect(routeFor(APP_HOST, "/")).toEqual({ to: { host: APP_HOST, path: "/playbook" } });
    for (const p of ["/playbook", "/iq", "/chalkboard", "/lab", "/study", "/study/drop", "/progress", "/play", "/install", "/manifest.webmanifest"]) expect(routeFor(APP_HOST, p).to, p).toBeNull();
  });
  it("business pages asked for on the app's address go to the business site", () => {
    expect(routeFor(APP_HOST, "/programs")).toEqual({ to: { host: SITE_HOST, path: "/programs" } });
    expect(routeFor(APP_HOST, "/contact").to?.host).toBe(SITE_HOST);
  });
  it("the business site is left alone", () => {
    for (const p of ["/", "/programs", "/about", "/contact"]) expect(routeFor(SITE_HOST, p), p).toEqual({ to: null });
  });
  it("training pages on the old address are not redirected by the server, so saved progress can be moved first", () => {
    for (const p of ["/playbook", "/iq", "/chalkboard", "/lab", "/study/drop", "/progress"]) expect(routeFor(SITE_HOST, p), p).toEqual({ to: null });
  });
  it("the app can only be installed from its own address", () => {
    expect(routeFor(SITE_HOST, "/manifest.webmanifest")).toEqual({ to: null, gone: true });
    expect(routeFor(SITE_HOST, "/install")).toEqual({ to: { host: APP_HOST, path: "/install" } });
  });
  it("www goes to the plain address, and still lands in the right place", () => {
    expect(routeFor("www.btcballers.fit", "/programs")).toEqual({ to: { host: SITE_HOST, path: "/programs" } });
    expect(routeFor("www.btcballers.training", "/iq")).toEqual({ to: { host: APP_HOST, path: "/iq" } });
    expect(routeFor("www.btcballers.training", "/")).toEqual({ to: { host: APP_HOST, path: "/playbook" } });
  });
  it("a preview link is never redirected", () => {
    for (const p of ["/", "/playbook", "/programs", "/install", "/manifest.webmanifest"]) expect(routeFor("btcballers-abc.vercel.app", p), p).toEqual({ to: null });
  });
  it("every page has one true address", () => {
    expect(canonicalFor("/")).toBe("https://btcballers.fit");
    expect(canonicalFor("/programs")).toBe("https://btcballers.fit/programs");
    expect(canonicalFor("/study/drop")).toBe("https://btcballers.training/study/drop");
  });
});

const read: ReadRecord = { v: 2, id: "a", game: "iq", play: "iq", read: "Drop", concepts: ["Drop"], conceptIds: ["drop"], correct: true, score: 1, kind: "assessment", timedOut: false, ms: null, mode: "study", at: 1 };
const s = { box: 2, total: 4, correct: 3, lastAt: 5, dueAt: 9 };
const progress: Progress = { mastery: { v: 1, concepts: { drop: s, ice: s }, migrated: true }, reads: [read], quiz: { stars: { rookie: 3 }, xp: 120, bestStreak: 6 }, labs: { "btc-pnr-lab-v1": ["low-drop"] }, clockMode: "rookie", shots: { v: 1, days: { "2026-11-29": { mid: 40 } }, sets: [], goal: 250, checkins: { "2026-11-29": [{ f: "happy", why: "felt good", at: 5, makes: 40 }] } } };
const empty: Progress = { mastery: { v: 1, concepts: {} }, reads: [], quiz: { stars: {}, xp: 0, bestStreak: 0 }, labs: {}, clockMode: null, shots: { v: 1, days: {}, sets: [], goal: 250, checkins: {} } };

describe("moving progress to the new address in a link", () => {
  it("knows whether there is anything to move", () => {
    expect(hasProgress(empty)).toBe(false);
    expect(hasProgress(progress)).toBe(true);
    expect(hasProgress({ ...empty, quiz: { stars: {}, xp: 5, bestStreak: 0 } })).toBe(true);
  });
  it("carries mastery, stars, XP, solved coverages and the clock setting, and arrives the same", () => {
    const got = readMove(moveFragment(progress, 77)!);
    expect(got).toEqual(makeBackup({ ...progress, reads: [], shots: { ...progress.shots, checkins: {} } }, 77));
    expect(got!.shots.days["2026-11-29"].mid).toBe(40); // makes come along
    expect(JSON.stringify(got)).not.toContain("felt good"); // what the athlete wrote does not ride in a link
  });
  it("uses only characters that are safe in a link", () => {
    expect(moveFragment(progress, 1)!.slice(MOVE_PREFIX.length)).toMatch(/^[A-Za-z0-9_-]+$/);
  });
  it("a full Study hall of mastery still fits", () => {
    const concepts = Object.fromEntries(Array.from({ length: 250 }, (_, i) => [`some-long-concept-name-${i}`, { box: 3, total: 40, correct: 31, lastAt: 1796000000000, dueAt: 1796600000000 }]));
    const f = moveFragment({ ...progress, mastery: { v: 1, concepts } }, 1);
    expect(f).not.toBeNull();
    expect(f!.length).toBeLessThan(MAX_MOVE_CHARS);
  });
  it("turns away anything that is not a clean backup", () => {
    for (const bad of ["", "#move=", "#move=not-base64!!", `#move=${btoa("{}")}`, `#move=${btoa(JSON.stringify({ app: "other", v: 1 }))}`, "#term-drop", `#move=${"A".repeat(MAX_MOVE_CHARS + 1)}`]) expect(readMove(bad), bad.slice(0, 20)).toBeNull();
  });
});
