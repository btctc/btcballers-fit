// Two addresses, one site: each request has to land in the right place.
import { describe, expect, it } from "vitest";
import { APP_HOST, canonicalFor, hostKind, routeFor, SITE_HOST } from "@/lib/domains";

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
  it("every training page on the old address goes to the same page on the app's address", () => {
    for (const p of ["/playbook", "/iq", "/chalkboard", "/lab", "/study/drop", "/progress", "/shots", "/player", "/play"]) expect(routeFor(SITE_HOST, p), p).toEqual({ to: { host: APP_HOST, path: p } });
    expect(routeFor("www.btcballers.fit", "/shots")).toEqual({ to: { host: APP_HOST, path: "/shots" } });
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
