import { demoProject, demoSpaces, type Project, type Quotes, type Space } from "@saqf/engine";

/** كل بيانات الشقة اللي المستخدم شغال عليها */
export interface Flat {
  project: Project;
  spaces: Space[];
  quotes: Quotes;
}

/** مفتاح الحفظ على الجهاز. لو شكل البيانات اتغير، نزوّد الرقم. */
export const STORAGE_KEY = "saqf-flat-v1";

export const demoFlat = (): Flat => ({ project: demoProject(), spaces: demoSpaces(), quotes: {} });

/** شقة جديدة فاضية */
export const newFlat = (): Flat => ({
  project: { name: "شقتي", floor: "", height: 3, status: "brick", level: "mid", budget: 250000, reserve: true },
  spaces: [],
  quotes: {},
});

/** يقرا الشقة المحفوظة. لو مفيش، أو البيانات بايظة، يرجّع null. */
export function loadFlat(storage: Pick<Storage, "getItem"> | undefined): Flat | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Flat>;
    if (!data.project || !Array.isArray(data.spaces)) return null;
    return { project: data.project, spaces: data.spaces, quotes: data.quotes ?? {} };
  } catch {
    return null;
  }
}

/** يحفظ الشقة. لو الحفظ مش متاح (وضع التصفح الخفي مثلاً) بيتجاهل بهدوء. */
export function saveFlat(storage: Pick<Storage, "setItem"> | undefined, flat: Flat) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(flat));
  } catch {
    // الحفظ اختياري: التطبيق يشتغل من غيره
  }
}
