import type { Space, SpaceType } from "@saqf/engine";
import { SPACE_TYPES } from "./spaceTypes";

/** بيانات فورم الحيز (إضافة أو تعديل أبعاد) */
export type SpaceForm = Pick<Space, "type" | "name" | "L" | "W" | "doors" | "windows">;

export type NumericField = "L" | "W" | "doors" | "windows";

/** حدود الإدخال: الأبعاد من 1 لـ 12 م بخطوة 10 سم، والفتحات من 0 لـ 3 */
export const LIMITS: Record<NumericField, { min: number; max: number; step: number }> = {
  L: { min: 1, max: 12, step: 0.1 },
  W: { min: 1, max: 12, step: 0.1 },
  doors: { min: 0, max: 3, step: 1 },
  windows: { min: 0, max: 3, step: 1 },
};

export const newSpaceForm = (type: SpaceType = "bedroom"): SpaceForm => ({
  type,
  name: SPACE_TYPES[type].defaultName,
  ...SPACE_TYPES[type].defaults,
});

/**
 * تغيير نوع الحيز: بياخد المقاسات الافتراضية للنوع الجديد،
 * وبيغيّر الاسم بس لو المستخدم ما كتبش اسم بنفسه.
 */
export function changeType(form: SpaceForm, type: SpaceType): SpaceForm {
  const untouched = form.name.trim() === "" || form.name === SPACE_TYPES[form.type].defaultName;
  return {
    ...form,
    ...SPACE_TYPES[type].defaults,
    type,
    name: untouched ? SPACE_TYPES[type].defaultName : form.name,
  };
}

/** زوّد أو قلّل رقم في حدوده، ومن غير كسور عشرية غريبة */
export function stepField(form: SpaceForm, field: NumericField, direction: 1 | -1): SpaceForm {
  const { min, max, step } = LIMITS[field];
  const next = Math.round((form[field] + direction * step) * 100) / 100;
  return { ...form, [field]: Math.min(max, Math.max(min, next)) };
}

export const canStep = (form: SpaceForm, field: NumericField, direction: 1 | -1) =>
  direction === 1 ? form[field] < LIMITS[field].max : form[field] > LIMITS[field].min;

/** رسالة الخطأ لو الاسم فاضي، أو null */
export const nameError = (form: SpaceForm) => (form.name.trim() ? null : "اكتب اسم للحيز");

/** يحوّل الفورم لحيز جديد */
export const toSpace = (form: SpaceForm, id: string): Space => ({
  id,
  type: form.type,
  name: form.name.trim(),
  L: form.L,
  W: form.W,
  doors: form.doors,
  windows: form.windows,
  sel: {},
  keep: false,
});

/** id جديد للحيز */
export const newSpaceId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
