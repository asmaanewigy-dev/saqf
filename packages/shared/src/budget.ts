/** حدود سقف الميزانية وخطوة الزرارين (زي البروتوتايب) */
export const BUDGET_MIN = 50_000;
export const BUDGET_MAX = 2_000_000;
export const BUDGET_STEP = 10_000;
/** القيم السريعة تحت الرقم */
export const BUDGET_QUICK = [200_000, 250_000, 300_000, 400_000] as const;

/** يزوّد أو يقلّل السقف خطوة، من غير ما يعدّي الحدود */
export function stepBudget(budget: number, dir: 1 | -1) {
  return Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, budget + dir * BUDGET_STEP));
}

/** هل ينفع نزوّد/نقلّل كمان؟ */
export const canStepBudget = (budget: number, dir: 1 | -1) => stepBudget(budget, dir) !== budget;

/** "250 ألف" */
export const quickLabel = (v: number) => `${v / 1000} ألف`;
