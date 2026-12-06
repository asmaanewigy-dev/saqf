import type { Tier } from "@saqf/engine";
import type { Flat } from "@/state/flat";

/** ارتفاع السقف: من 2.40 لـ 4.50 م بخطوة 5 سم (زي البروتوتايب) */
export const HEIGHT = { min: 2.4, max: 4.5, step: 0.05 } as const;

/** الاسم اللي بنرجعله لو المستخدم مسح اسم الشقة */
export const DEFAULT_FLAT_NAME = "شقتي";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** يزوّد أو يقلّل الارتفاع خطوة، من غير ما يعدّي الحدود */
export function stepHeight(height: number, dir: 1 | -1) {
  return Math.min(
    HEIGHT.max,
    Math.max(HEIGHT.min, round2(height + dir * HEIGHT.step)),
  );
}

export const canStepHeight = (height: number, dir: 1 | -1) =>
  stepHeight(height, dir) !== height;

/**
 * تغيير مستوى التشطيب الافتراضي: كل البنود بترجع للمنتج الافتراضي في المستوى الجديد،
 * يعني اختيارات المستخدم اليدوية (sel) بتتمسح.
 */
export function changeLevel(flat: Flat, level: Tier): Flat {
  return {
    ...flat,
    project: { ...flat.project, level },
    spaces: flat.spaces.map((sp) => ({ ...sp, sel: {} })),
  };
}
