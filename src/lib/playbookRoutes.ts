// Where each part of the Playbook lives. Safe to use in the browser: no data, no Zod.

export const stops = [
  { href: "/iq", label: "IQ Game", was: "quiz" },
  { href: "/chalkboard", label: "5 on 5", was: "plays" },
  { href: "/lab", label: "Lab", was: "lab" },
  { href: "/study", label: "Study", was: "glossary" },
  { href: "/progress", label: "Progress", was: "progress" },
] as const;

// Every part used to be a section of one long page at /playbook, reached with a # link such as
// /playbook#quiz. Those links are still out there in texts and bookmarks, so they keep working.
// Given the part after the #, this says where that link should go now.
export function legacyTarget(hash: string): string | null {
  const h = hash.replace(/^#/, "").toLowerCase();
  if (!h) return null;
  const stop = stops.find((s) => s.was === h);
  if (stop) return stop.href;
  // a letter or a single term in Study hall
  if (h.startsWith("letter-") || h.startsWith("term-")) return `/study#${h}`;
  return null;
}
