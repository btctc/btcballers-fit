// Turning an athlete's jersey colors into colors a page can safely use.
//
// The app is dark and the player card is white. A black jersey on a dark page, a white jersey
// on a white card, or a number the same color as the jersey would all be invisible. Nothing
// here changes what the athlete picked and saved. It only changes what is drawn.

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
const mix = (hex: string, toward: number, t: number) => toHex(rgb(hex).map((v) => v + (toward - v) * t));

// Coach T, 2026-11-30: "make sure any color used can be seen, if not go to the nearest color
// that can be seen clearly." The color is kept when it already reads on its background.
// Otherwise it is moved a little lighter or a little darker, whichever gets there first, and
// stops at the first shade that reads.
export function nearestVisible(color: string, bg: string, need = NEED): string {
  if (contrast(color, bg) >= need) return color.toUpperCase();
  for (let t = 0.04; t <= 1.001; t += 0.04) {
    const lighter = mix(color, 255, t);
    const darker = mix(color, 0, t);
    const [a, b] = [contrast(lighter, bg), contrast(darker, bg)];
    if (a >= need || b >= need) return a >= b ? lighter : darker;
  }
  return contrast("#FFFFFF", bg) >= contrast("#0A0A0A", bg) ? "#FFFFFF" : "#0A0A0A";
}

// The color a dark page uses for this athlete's buttons and numbers: their jersey color, or
// the nearest shade of it that can be read. The ink is what is written on top of it.
export function accentFor(look: { c1: string; c2: string }): { accent: string; ink: string } {
  const accent = nearestVisible(look.c1, BG);
  const ink = contrast("#0A0A0A", accent) >= contrast("#FFFFFF", accent) ? "#0A0A0A" : "#FFFFFF";
  return { accent, ink };
}

// The jersey as it is drawn: the trim and number in the athlete's trim color, or the nearest
// shade of it that shows up on the jersey.
// A bright line that can be seen on the dark page and on top of bars in `fill`.
// Coach T, 2026-11-30: the daily goal line has to be seen whatever the jersey color is.
const BRIGHTS = ["#FFE600", "#00E5FF", "#FF4FD8", "#FFFFFF"];
export const brightOn = (fill: string) => BRIGHTS.reduce((best, c) => (contrast(c, fill) > contrast(best, fill) ? c : best));
export const trimOn = (look: { c1: string; c2: string }, need = 3) => nearestVisible(look.c2, look.c1, need);
