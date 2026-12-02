import { describe, expect, it } from "vitest";
import { QUOTES, quoteFor } from "@/lib/dailyQuote";
import { shiftDay } from "@/lib/shots";

describe("the line of the day", () => {
  it("has at least 60 lines, none twice, none empty, none long, and none with a dash a person would not type", () => {
    expect(QUOTES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(QUOTES.map((q) => q.toLowerCase())).size).toBe(QUOTES.length);
    for (const q of QUOTES) {
      expect(q.trim().length, q).toBeGreaterThan(8);
      expect(q.length, q).toBeLessThanOrEqual(110);
      expect(q, q).not.toMatch(/[–—]/);
    }
  });
  it("gives the same line all day, and a different line the next day", () => {
    expect(quoteFor("2026-12-02")).toBe(quoteFor("2026-12-02"));
    for (let i = 0, day = "2026-01-01"; i < 400; i += 1, day = shiftDay(day, 1)) expect(quoteFor(day), day).not.toBe(quoteFor(shiftDay(day, 1)));
  });
  it("goes through every line before any line comes back, all year", () => {
    let day = "2026-01-01";
    for (let lap = 0; lap < 5; lap += 1) {
      const seen = new Set<string>();
      for (let i = 0; i < QUOTES.length; i += 1, day = shiftDay(day, 1)) seen.add(quoteFor(day));
      expect(seen.size).toBe(QUOTES.length);
    }
  });
});
