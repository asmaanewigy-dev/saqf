import { STORAGE_KEY, loadFlat, type Flat } from "@saqf/shared/flat";

/** أي مخزن async بنفس شكل AsyncStorage (عشان نختبره من غير الموبايل) */
export interface AsyncStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** يقرا الشقة المحفوظة على الموبايل (نفس شكل الموقع). لو مفيش أو بايظة: null */
export async function readFlat(store: AsyncStore): Promise<Flat | null> {
  try {
    const raw = await store.getItem(STORAGE_KEY);
    return loadFlat({ getItem: () => raw });
  } catch {
    return null;
  }
}

/** يحفظ الشقة. لو الحفظ فشل بيتجاهل بهدوء: التطبيق يشتغل من غيره */
export async function writeFlat(store: AsyncStore, flat: Flat | null) {
  try {
    if (flat) await store.setItem(STORAGE_KEY, JSON.stringify(flat));
    else await store.removeItem(STORAGE_KEY);
  } catch {
    // مش مهم
  }
}

/** يقرا JSON محفوظ، ويرجّعه بس لو شكله سليم */
export async function readJson<T>(store: AsyncStore, key: string, valid: (v: unknown) => v is T): Promise<T | null> {
  try {
    const raw = await store.getItem(key);
    const v: unknown = raw ? JSON.parse(raw) : null;
    return valid(v) ? v : null;
  } catch {
    return null;
  }
}
