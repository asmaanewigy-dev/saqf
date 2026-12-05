import { describe, expect, it } from "vitest";
import { BUDGET_MAX, BUDGET_MIN, canStepBudget, quickLabel, stepBudget } from "./budget";

describe("budget", () => {
  it("steps by 10,000", () => {
    expect(stepBudget(250_000, 1)).toBe(260_000);
    expect(stepBudget(250_000, -1)).toBe(240_000);
  });
  it("clamps to the limits", () => {
    expect(stepBudget(BUDGET_MIN, -1)).toBe(BUDGET_MIN);
    expect(stepBudget(55_000, -1)).toBe(BUDGET_MIN);
    expect(stepBudget(BUDGET_MAX, 1)).toBe(BUDGET_MAX);
    expect(canStepBudget(BUDGET_MIN, -1)).toBe(false);
    expect(canStepBudget(BUDGET_MIN, 1)).toBe(true);
  });
  it("labels quick values", () => {
    expect(quickLabel(250_000)).toBe("250 ألف");
  });
});
