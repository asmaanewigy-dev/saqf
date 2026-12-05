import { describe, expect, it } from "vitest";
import { formatDecimal, formatInt } from "./format";

describe("format", () => {
  it("formats whole numbers with thousands separators", () => {
    expect(formatInt(261961.4)).toBe("261,961");
    expect(formatInt(0)).toBe("0");
  });

  it("formats decimals with two places", () => {
    expect(formatDecimal(4)).toBe("4.00");
    expect(formatDecimal(29.254)).toBe("29.25");
  });
});
