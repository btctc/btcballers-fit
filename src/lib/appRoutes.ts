// The training app and the marketing site share one codebase and one address. This file says
// which pages belong to the app, and what its six destinations are. Plain data, safe anywhere.

export const APP_PREFIXES = ["/playbook", "/play", "/iq", "/chalkboard", "/film-room", "/lab", "/study", "/progress", "/install", "/shots", "/player"] as const;
export const isAppPath = (path: string) => APP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));

export type AppStop = { id: "today" | "shots" | "study" | "play" | "lab" | "progress"; label: string; href: string; covers: string[] };
// covers: every page that lights this destination up
export const APP_STOPS: AppStop[] = [
  { id: "today", label: "Today", href: "/playbook", covers: ["/playbook"] },
  // Coach T, 2026-11-30: the shot tracker gets lost on Today. It has its own place.
  { id: "shots", label: "Shots", href: "/shots", covers: ["/shots"] },
  { id: "study", label: "Study", href: "/study", covers: ["/study"] },
  { id: "play", label: "Play", href: "/play", covers: ["/play", "/iq", "/chalkboard", "/film-room"] },
  { id: "lab", label: "Lab", href: "/lab", covers: ["/lab"] },
  { id: "progress", label: "Progress", href: "/progress", covers: ["/progress"] },
];
export const stopFor = (path: string): AppStop | null => APP_STOPS.find((s) => s.covers.some((c) => path === c || path.startsWith(`${c}/`))) ?? null;

export const filmPlayHref = (id: string) => `/film-room/${id}`;
