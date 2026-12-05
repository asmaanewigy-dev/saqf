import { describe, expect, it } from "vitest";
import { TIERS, TIER_NAME } from "./index";

describe("types", () => {
  it("has a name for every tier", () => {
    expect(TIERS).toHaveLength(3);
    for (const t of TIERS) expect(TIER_NAME[t]).toBeTruthy();
  });
});
