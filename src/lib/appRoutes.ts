// The training app and the marketing site share one codebase and one address. This file says
// which pages belong to the app, and what its five destinations are. Plain data, safe anywhere.

export const APP_PREFIXES = ["/playbook", "/play", "/iq", "/chalkboard", "/lab", "/study", "/progress", "/install", "/shots"] as const;
export const isAppPath = (path: string) => APP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));

export type AppStop = { id: "today" | "study" | "play" | "lab" | "progress"; label: string; href: string; covers: string[] };
// covers: every page that lights this destination up
export const APP_STOPS: AppStop[] = [
  { id: "today", label: "Today", href: "/playbook", covers: ["/playbook", "/shots"] },
  { id: "study", label: "Study", href: "/study", covers: ["/study"] },
  { id: "play", label: "Play", href: "/play", covers: ["/play", "/iq", "/chalkboard"] },
  { id: "lab", label: "Lab", href: "/lab", covers: ["/lab"] },
  { id: "progress", label: "Progress", href: "/progress", covers: ["/progress"] },
];
export const stopFor = (path: string): AppStop | null => APP_STOPS.find((s) => s.covers.some((c) => path === c || path.startsWith(`${c}/`))) ?? null;
