import { describe, expect, it } from "vitest";
import { demoFlat } from "@/state/flat";
import { canStepHeight, changeLevel, HEIGHT, stepHeight } from "./settings";

describe("settings", () => {
  it("steps height by 5 cm without float noise", () => {
    expect(stepHeight(3, 1)).toBe(3.05);
    expect(stepHeight(3, -1)).toBe(2.95);
    expect(stepHeight(2.85, 1)).toBe(2.9);
  });
  it("clamps height", () => {
    expect(stepHeight(HEIGHT.min, -1)).toBe(HEIGHT.min);
    expect(stepHeight(HEIGHT.max, 1)).toBe(HEIGHT.max);
    expect(canStepHeight(HEIGHT.max, 1)).toBe(false);
    expect(canStepHeight(HEIGHT.max, -1)).toBe(true);
  });
  it("changing level resets every manual choice", () => {
    const flat = demoFlat();
    flat.spaces[0]!.sel = { floor: "eco" };
    const next = changeLevel(flat, "lux");
    expect(next.project.level).toBe("lux");
    expect(next.spaces.every((sp) => Object.keys(sp.sel).length === 0)).toBe(
      true,
    );
    expect(flat.spaces[0]!.sel).toEqual({ floor: "eco" });
  });
});
