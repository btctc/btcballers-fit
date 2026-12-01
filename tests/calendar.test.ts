// The month calendar on the shot tracker: the days land under the right weekday.
import { describe, expect, it } from "vitest";
import { monthDays, monthOf, shiftMonth } from "@/lib/shots";

describe("the makes calendar", () => {
  it("starts each month under its weekday and has every day once", () => {
    expect(monthDays("2026-11")).toMatchObject({ blanks: 0 }); // November 1, 2026 is a Sunday
    expect(monthDays("2026-11").days).toHaveLength(30);
    expect(monthDays("2026-12").blanks).toBe(2); // December 1, 2026 is a Tuesday
    expect(monthDays("2026-12").days.at(-1)).toBe("2026-12-31");
    expect(monthDays("2028-02").days).toHaveLength(29); // leap year
    expect(monthDays("2027-02").days[0]).toBe("2027-02-01");
  });
  it("steps a month at a time across a new year", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(monthOf("2026-11-30")).toBe("2026-11");
  });
});
