// Featured badges: up to three ids, and nothing that is not an id.
import { describe, expect, it } from "vitest";
import { cleanFeatured, parseFeatured, toggleFeatured } from "@/lib/featured";

describe("featured badges", () => {
  it("puts a badge on, takes it off, and stops at three", () => {
    let list: string[] = [];
    for (const id of ["makes-1k", "streak-7", "charity-stripe"]) list = toggleFeatured(list, id);
    expect(list).toEqual(["makes-1k", "streak-7", "charity-stripe"]);
    expect(toggleFeatured(list, "finisher")).toEqual(list); // full
    expect(toggleFeatured(list, "streak-7")).toEqual(["makes-1k", "charity-stripe"]);
  });
  it("turns away anything that is not a short list of ids", () => {
    expect(cleanFeatured(["a-b", "a-b", "<script>", 4, "ok-1", "ok-2", "ok-3"])).toEqual(["a-b", "ok-1", "ok-2"]);
    expect(parseFeatured("not json")).toEqual([]);
    expect(parseFeatured(JSON.stringify({ a: 1 }))).toEqual([]);
  });
});
