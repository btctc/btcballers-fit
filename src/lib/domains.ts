// Two addresses, one site.
//   btcballers.fit       the business website
//   btcballers.training  BTC Ballers IQ, the training app
// Both point at the same deployment. This file decides what each address shows. It is plain
// data and plain functions, so the server, the browser and the tests all use the same rules.

import { isAppPath } from "@/lib/appRoutes";

export const APP_NAME = "BTC Ballers IQ";
export const SITE_HOST = "btcballers.fit";
export const APP_HOST = "btcballers.training";
export const SITE_ORIGIN = `https://${SITE_HOST}`;
export const APP_ORIGIN = `https://${APP_HOST}`;

// Pages that only make sense on the business website.
const SITE_ONLY = ["/programs", "/about", "/contact"];
const under = (path: string, list: string[]) => list.some((p) => path === p || path.startsWith(`${p}/`));

export type HostKind = "site" | "app" | "other";
// "other" is a preview link or a developer's machine: every page works on one address there.
export function hostKind(host: string | null | undefined): HostKind {
  const h = (host ?? "").toLowerCase().split(":")[0].replace(/^www\./, "");
  return h === SITE_HOST ? "site" : h === APP_HOST ? "app" : "other";
}

export type Route = { to: { host: string; path: string } | null; gone?: boolean };
// What the server does with a request before any page is drawn.
//   to:   send the visitor to this host and path instead
//   gone: answer "not found" (used to keep the app from being installed from the wrong address)
export function routeFor(host: string | null | undefined, path: string): Route {
  const raw = (host ?? "").toLowerCase().split(":")[0];
  const kind = hostKind(raw);
  if (kind === "other") return { to: null };
  const here = kind === "app" ? APP_HOST : SITE_HOST;

  if (kind === "app") {
    // the app's front door is Today's training
    if (path === "/") return { to: { host: APP_HOST, path: "/playbook" } };
    if (under(path, SITE_ONLY)) return { to: { host: SITE_HOST, path } };
  }
  if (kind === "site") {
    // the app is installed from its own address only
    if (path === "/manifest.webmanifest") return { to: null, gone: true };
    if (under(path, ["/install"])) return { to: { host: APP_HOST, path } };
    // Training pages on the old address are NOT redirected here. An athlete may have progress
    // saved on this address, and the server cannot see it. The page itself checks and offers to
    // bring the progress along (see MoveGate).
  }
  // www goes to the plain address
  if (raw.startsWith("www.")) return { to: { host: here, path } };
  return { to: null };
}

// The one true address of a page, for search engines.
export const canonicalFor = (path: string) => `${isAppPath(path) ? APP_ORIGIN : SITE_ORIGIN}${path === "/" ? "" : path}`;
