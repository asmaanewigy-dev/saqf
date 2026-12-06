import {
  demoProject,
  demoSpaces,
  demoShop,
  demoVilla,
  type ProjectKind,
  type Project,
  type Quotes,
  type Space,
} from "@saqf/engine";
import { isUuid, uuid } from "@/lib/id";

/** كل بيانات الشقة اللي المستخدم شغال عليها */
export interface Flat {
  project: Project;
  spaces: Space[];
  quotes: Quotes;
  /** كود الشقة على السيرفر، لو اتحفظت على حساب */
  serverId?: string;
  /** فيه تغييرات لسه ما اتحفظتش على السيرفر */
  dirty?: boolean;
}

/** مفتاح الحفظ على الجهاز. لو شكل البيانات اتغير، نزوّد الرقم. */
export const STORAGE_KEY = "saqf-flat-v1";

/** الأحياز بأكواد UUID (اللي السيرفر بيقبلها) */
const withUuids = (spaces: Space[]) =>
  spaces.map((s) => (isUuid(s.id) ? s : { ...s, id: uuid() }));

export const demoFlat = (kind: ProjectKind = "flat"): Flat => {
  const demo = kind === "villa" ? demoVilla() : kind === "commercial" ? demoShop() : { project: demoProject(), spaces: demoSpaces() };
  return { project: demo.project, spaces: withUuids(demo.spaces), quotes: {}, dirty: true };
};

/** شقة جديدة فاضية */
export const newFlat = (): Flat => ({
  project: {
    name: "شقتي",
    floor: "",
    height: 3,
    status: "brick",
    level: "mid",
    budget: 250000,
    reserve: true,
    kind: "flat",
    extras: [],
  },
  spaces: [],
  quotes: {},
});

/** يقرا الشقة المحفوظة. لو مفيش، أو البيانات بايظة، يرجّع null. */
export function loadFlat(
  storage: Pick<Storage, "getItem"> | undefined,
): Flat | null {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Flat>;
    if (!data.project || !Array.isArray(data.spaces)) return null;
    // النسخ القديمة كان فيها أكواد أحياز زي a1، بنحوّلها لـ UUID
    const spaces = withUuids(data.spaces);
    const changed = spaces.some((s, i) => s !== data.spaces![i]);
    return {
      project: data.project,
      spaces,
      quotes: data.quotes ?? {},
      ...(data.serverId && { serverId: data.serverId }),
      ...((data.dirty || changed) && { dirty: true }),
    };
  } catch {
    return null;
  }
}

/** يحفظ الشقة. لو الحفظ مش متاح (وضع التصفح الخفي مثلاً) بيتجاهل بهدوء. */
export function saveFlat(
  storage: Pick<Storage, "setItem"> | undefined,
  flat: Flat,
) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(flat));
  } catch {
    // الحفظ اختياري: التطبيق يشتغل من غيره
  }
}

/** يمسح الشقة من الجهاز (وقت الخروج من الحساب) */
export function clearFlat(storage: Pick<Storage, "removeItem"> | undefined) {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // مش مهم
  }
}
