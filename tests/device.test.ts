// Athlete profiles: each one has a permanent id and its own records.
import { describe, expect, it } from "vitest";
import { cleanName, cleanNumber, FIRST_ID, keyFor, MAX_PROFILES, parseRegistry } from "@/lib/device";

describe("where each athlete's records are kept", () => {
  it("the first athlete uses the record names the app always used, so nothing has to move", () => {
    expect(keyFor("btc-mastery-v1", FIRST_ID)).toBe("btc-mastery-v1");
    expect(keyFor("btc-shots-v1", FIRST_ID)).toBe("btc-shots-v1");
  });
  it("every other athlete has their own, and no two share one", () => {
    const a = keyFor("btc-shots-v1", "abc123xyz0");
    const b = keyFor("btc-shots-v1", "def456uvw1");
    expect(a).toBe("btc-p-abc123xyz0:btc-shots-v1");
    expect(new Set([a, b, keyFor("btc-shots-v1", FIRST_ID)]).size).toBe(3);
  });
});

describe("the list of athletes on a device", () => {
  it("a new device has one athlete", () => {
    const r = parseRegistry(null);
    expect(r.active).toBe(FIRST_ID);
    expect(r.profiles.map((p) => p.id)).toEqual([FIRST_ID]);
  });
  it("keeps a clean saved list as it is", () => {
    const saved = { v: 1, active: "abc123xyz0", profiles: [{ id: FIRST_ID, name: "Zain", number: "10", createdAt: 0 }, { id: "abc123xyz0", name: "Mia", number: "3", createdAt: 5 }] };
    expect(parseRegistry(JSON.stringify(saved))).toEqual(saved);
  });
  it("throws away what does not look right and never loses the first athlete", () => {
    const r = parseRegistry(JSON.stringify({ v: 1, active: "nobody", profiles: [{ id: "abc123xyz0", name: "<script>x</script>", number: "9999" }, { id: "abc123xyz0", name: "twin" }, { id: "BAD ID", name: "x" }, "junk"] }));
    expect(r.profiles.map((p) => p.id)).toEqual([FIRST_ID, "abc123xyz0"]);
    expect(r.active).toBe(FIRST_ID); // the saved choice was not a real athlete
    expect(r.profiles[1]).toMatchObject({ name: "scriptx/script", number: "99" });
    for (const bad of ["nope", "[]", JSON.stringify({ v: 2, profiles: [] })]) expect(parseRegistry(bad).profiles).toHaveLength(1);
  });
  it("stops at the limit", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ id: `athlete${String(i).padStart(3, "0")}`, name: `P${i}`, number: "" }));
    expect(parseRegistry(JSON.stringify({ v: 1, active: FIRST_ID, profiles: many })).profiles.length).toBeLessThanOrEqual(MAX_PROFILES);
  });
});

describe("nicknames and numbers", () => {
  it("keeps a nickname short and plain", () => {
    expect(cleanName("  L   Fuego  ")).toBe("L Fuego");
    expect(cleanName("<img src=x onerror=alert(1)>")).toBe("img src=x onerror=al");
    expect(cleanName("x".repeat(80))).toHaveLength(20);
    expect(cleanName(42)).toBe("");
  });
  it("a jersey number is one or two digits", () => {
    expect(cleanNumber("10")).toBe("10");
    expect(cleanNumber("#23!")).toBe("23");
    expect(cleanNumber("12345")).toBe("12");
    expect(cleanNumber(7)).toBe("7");
    expect(cleanNumber(null)).toBe("");
  });
});
