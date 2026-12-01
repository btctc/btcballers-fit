// Coach T, 2026-11-30: any color an athlete picks has to be seen. If it cannot be, the nearest
// shade that can be seen is drawn instead.
import { describe, expect, it } from "vitest";
import { accentFor, contrast, nearestVisible, trimOn } from "@/lib/colors";

const BG = "#0A0A0A";
const some = ["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#1D4ED8", "#B91C1C", "#15803D", "#7C3AED", "#333333", "#808080", "#F7931A", "#3B2416", "#FACC15"];

describe("a color that can already be seen is left alone", () => {
  it("on the dark page", () => {
    expect(accentFor({ c1: "#F7931A", c2: "#0A0A0A" }).accent).toBe("#F7931A");
    expect(accentFor({ c1: "#FACC15", c2: "#1D4ED8" }).accent).toBe("#FACC15");
  });
  it("on the jersey", () => {
    expect(trimOn({ c1: "#F7931A", c2: "#0A0A0A" })).toBe("#0A0A0A");
    expect(trimOn({ c1: "#1D4ED8", c2: "#FACC15" })).toBe("#FACC15");
  });
});

describe("a color that cannot be seen moves to the nearest shade that can", () => {
  it("a dark jersey on the dark page becomes a lighter shade of the same color, not a different color", () => {
    const blue = accentFor({ c1: "#1D4ED8", c2: "#FACC15" }).accent;
    expect(blue).not.toBe("#1D4ED8");
    expect(contrast(blue, BG)).toBeGreaterThanOrEqual(4.5);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(blue.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r); // still blue
    expect(b).toBeGreaterThan(g);
  });
  it("a number the same color as the jersey is nudged until it shows", () => {
    for (const c of some) expect(contrast(trimOn({ c1: c, c2: c }), c), c).toBeGreaterThanOrEqual(3);
  });
  it("it stops at the first shade that reads, so it stays as close as it can", () => {
    const near = nearestVisible("#7F1D1D", BG);
    expect(contrast(near, BG)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(near, BG)).toBeLessThan(6.5); // not blown all the way out to white
  });
});

describe("whatever two colors are picked", () => {
  it("the page color reads on the page, the ink reads on it, and the number reads on the jersey", () => {
    for (const c1 of some) for (const c2 of some) {
      const { accent, ink } = accentFor({ c1, c2 });
      expect(contrast(accent, BG), `${c1} ${c2}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ink, accent), `${c1} ${c2} ink`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(trimOn({ c1, c2 }), c1), `${c1} ${c2} number`).toBeGreaterThanOrEqual(3);
    }
  });
});

import { brightOn } from "@/lib/colors";
describe("the goal line", () => {
  it("is a bright color that stands out from the bars, whatever the jersey color", () => {
    for (const fill of ["#F7931A", "#FFE600", "#00E5FF", "#FFFFFF", "#1B1B2B", "#22C55E", "#E63946"]) {
      const c = brightOn(fill);
      expect(contrast(c, fill), fill).toBeGreaterThanOrEqual(1.25);
      expect(contrast(c, "#0A0A0A"), fill).toBeGreaterThanOrEqual(4.5);
      expect(c.toLowerCase()).not.toBe(fill.toLowerCase());
    }
  });
});
