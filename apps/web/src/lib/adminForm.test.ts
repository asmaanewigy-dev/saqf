import { describe, expect, it } from "vitest";
import { changed, daysSince, numText, percentToWaste, readNumber, wasteToPercent } from "./adminForm";

describe("admin form helpers", () => {
  it("reads Arabic and Latin numbers", () => {
    expect(readNumber("1,250")).toBe(1250);
    expect(readNumber("١٢٥٠")).toBe(1250);
    expect(readNumber("١٢٫٥")).toBe(12.5);
    expect(readNumber(" 7.25 ")).toBe(7.25);
    expect(readNumber("")).toBeNull();
    expect(readNumber("abc")).toBeNaN();
    expect(readNumber("-5")).toBeNaN();
  });
  it("round-trips waste percent", () => {
    expect(wasteToPercent(0.1)).toBe(10);
    expect(wasteToPercent(0.075)).toBe(7.5);
    expect(percentToWaste(7.5)).toBe(0.075);
    expect(percentToWaste(10)).toBe(0.1);
  });
  it("keeps only changed fields", () => {
    expect(changed({ a: 1, b: "x", c: null }, { a: 1, b: "y", c: null })).toEqual({ b: "y" });
    expect(changed({ a: 1 }, { a: 1 })).toEqual({});
  });
  it("counts days since a date", () => {
    expect(daysSince("2026-12-01", new Date(2026, 11, 6, 15))).toBe(5);
    expect(daysSince("2026-12-06", new Date(2026, 11, 6))).toBe(0);
  });
  it("formats empty numbers", () => {
    expect(numText(null)).toBe("");
    expect(numText(3)).toBe("3");
  });
});
