// A page that wears the athlete's jersey colors still has to be readable.
import { describe, expect, it } from "vitest";
import { accentFor, contrast } from "@/lib/colors";

const BG = "#0A0A0A";
describe("jersey colors on a dark page", () => {
  it("a bright jersey color is used as it is", () => {
    expect(accentFor({ c1: "#F7931A", c2: "#0A0A0A" }).accent).toBe("#F7931A");
    expect(accentFor({ c1: "#FACC15", c2: "#1D4ED8" }).accent).toBe("#FACC15");
  });
  it("a black or navy jersey falls back to the trim color", () => {
    expect(accentFor({ c1: "#000000", c2: "#FACC15" }).accent).toBe("#FACC15");
    expect(accentFor({ c1: "#0B1F4D", c2: "#FFFFFF" }).accent).toBe("#FFFFFF");
  });
  it("when both are too dark, the jersey color is lightened until it can be read", () => {
    const a = accentFor({ c1: "#7F1D1D", c2: "#000000" }).accent;
    expect(a).not.toBe("#7F1D1D");
    expect(contrast(a, BG)).toBeGreaterThanOrEqual(4.5);
  });
  it("whatever two colors are picked, the accent reads on the page and the ink reads on the accent", () => {
    const some = ["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#1D4ED8", "#B91C1C", "#15803D", "#7C3AED", "#333333", "#808080", "#F7931A", "#3B2416"];
    for (const c1 of some) for (const c2 of some) {
      const { accent, ink } = accentFor({ c1, c2 });
      expect(contrast(accent, BG), `${c1} ${c2}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ink, accent), `${c1} ${c2} ink`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
