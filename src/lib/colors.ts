// Turning an athlete's jersey colors into colors a page can safely use.
//
// The app is dark. A black or navy jersey would make a button nobody can see, so the accent is
// the first of these that can be read on the dark background:
//   1. the jersey color
//   2. the trim color
//   3. the jersey color, lightened until it can be read
// The ink is black or white, whichever reads better on top of the accent.

const BG = "#0A0A0A";
const NEED = 4.5; // WCAG contrast for normal text

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const toHex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
const lighten = (hex: string, t: number) => toHex(rgb(hex).map((v) => v + (255 - v) * t));

export function accentFor(look: { c1: string; c2: string }): { accent: string; ink: string } {
  let accent = [look.c1, look.c2].find((c) => contrast(c, BG) >= NEED);
  for (let t = 0.1; !accent && t <= 1; t += 0.1) {
    const c = lighten(look.c1, t);
    if (contrast(c, BG) >= NEED) accent = c;
  }
  accent ??= "#FFFFFF";
  const ink = contrast("#0A0A0A", accent) >= contrast("#FFFFFF", accent) ? "#0A0A0A" : "#FFFFFF";
  return { accent, ink };
}
