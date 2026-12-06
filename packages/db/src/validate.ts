import {
  DEMO_CATALOG,
  TIERS,
  EXTRAS,
  STOREY_MAX,
  STOREY_MIN,
  type BuildingStatus,
  type Extra,
  type Project,
  type ProjectKind,
  type Space,
  type SpaceType,
  type Tier,
} from "@saqf/engine";

/*
 * التأكد من البيانات اللي جاية من المتصفح قبل ما تتحفظ.
 * أي حاجة غريبة بترجع رسالة واضحة بالعربي بدل ما توصل لقاعدة البيانات.
 * الحدود نفسها اللي في الواجهة.
 */

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const LIMITS = {
  name: 40,
  floor: 30,
  height: { min: 2.4, max: 4.5 },
  budget: { min: 0, max: 100_000_000 },
  /** الواجهة والسطح في الفلل ممكن يبقوا أكبر من أوضة */
  size: { min: 1, max: 30 },
  openings: { min: 0, max: 20 },
  storey: { min: STOREY_MIN, max: STOREY_MAX },
  spaces: 50,
} as const;

const SPACE_TYPES: readonly SpaceType[] = [
  "reception",
  "bedroom",
  "bath",
  "kitchen",
  "corridor",
  "balcony",
  "stairs",
  "facade",
  "roof",
  "shop",
  "office",
  "storefront",
];
const KINDS: readonly ProjectKind[] = ["flat", "villa", "commercial"];
const STATUSES: readonly BuildingStatus[] = ["brick", "plastered"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (v: unknown): v is string =>
  typeof v === "string" && UUID.test(v);

class Invalid extends Error {}
const bad = (msg: string): never => {
  throw new Invalid(msg);
};

const obj = (v: unknown, what: string) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : bad(`${what} مش مظبوط`);
const text = (v: unknown, what: string, max: number, required = true) => {
  if (typeof v !== "string") return bad(`${what} لازم يكون نص`);
  const t = v.trim();
  if (required && !t) return bad(`${what} فاضي`);
  if (t.length > max) return bad(`${what} أطول من ${max} حرف`);
  return t;
};
const num = (
  v: unknown,
  what: string,
  { min, max }: { min: number; max: number },
  integer = false,
) => {
  if (typeof v !== "number" || !Number.isFinite(v))
    return bad(`${what} لازم يكون رقم`);
  if (integer && !Number.isInteger(v)) return bad(`${what} لازم يكون رقم صحيح`);
  if (v < min || v > max) return bad(`${what} لازم يكون بين ${min} و ${max}`);
  return v;
};
const bool = (v: unknown, what: string) =>
  typeof v === "boolean" ? v : bad(`${what} لازم يكون true أو false`);
const oneOf = <T extends string>(
  v: unknown,
  list: readonly T[],
  what: string,
) => (list.includes(v as T) ? (v as T) : bad(`${what} مش من القيم المسموحة`));

const run = <T>(fn: () => T): Result<T> => {
  try {
    return { ok: true, value: fn() };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
};

// ---------- المشروع ----------

const PROJECT_FIELDS = {
  name: (v: unknown) => text(v, "اسم الشقة", LIMITS.name),
  floor: (v: unknown) => text(v, "الدور", LIMITS.floor, false),
  height: (v: unknown) => num(v, "ارتفاع السقف", LIMITS.height),
  status: (v: unknown) => oneOf(v, STATUSES, "حالة الشقة"),
  level: (v: unknown) => oneOf(v, TIERS, "مستوى التشطيب"),
  budget: (v: unknown) => num(v, "الميزانية", LIMITS.budget, true),
  reserve: (v: unknown) => bool(v, "الاحتياطي"),
  kind: (v: unknown) => oneOf(v, KINDS, "نوع المشروع"),
  extras: (v: unknown): Extra[] => {
    if (!Array.isArray(v)) return bad("البنود الإضافية لازم تكون لستة");
    return [...new Set(v.map((x) => oneOf(x, EXTRAS, "البند الإضافي")))];
  },
} satisfies { [K in keyof Project]-?: (v: unknown) => NonNullable<Project[K]> };

const projectFrom = (v: unknown, partial: boolean): Partial<Project> => {
  const o = obj(v, "بيانات الشقة");
  const out: Partial<Project> = {};
  for (const key of Object.keys(PROJECT_FIELDS) as (keyof Project)[]) {
    if (!(key in o)) {
      // النوع اختياري: الشقق القديمة مالهاش نوع
      if (partial) continue;
      if (key === "kind") {
        out.kind = "flat";
        continue;
      }
      if (key === "extras") {
        out.extras = [];
        continue;
      }
      bad(`بيانات الشقة ناقصة: ${key}`);
    }
    (out as Record<string, unknown>)[key] = PROJECT_FIELDS[key](o[key]);
  }
  return out;
};

/** إعدادات شقة كاملة */
export const parseProject = (v: unknown): Result<Project> =>
  run(() => projectFrom(v, false) as Project);

/** تعديل جزء من إعدادات الشقة */
export const parseProjectPatch = (v: unknown): Result<Partial<Project>> =>
  run(() => {
    const patch = projectFrom(v, true);
    if (!Object.keys(patch).length) bad("مفيش حاجة تتعدّل");
    return patch;
  });

// ---------- الأحياز ----------

const sel = (v: unknown): Partial<Record<string, Tier>> => {
  const o = obj(v ?? {}, "اختيارات الخامات");
  const out: Partial<Record<string, Tier>> = {};
  for (const [key, tier] of Object.entries(o)) {
    if (!(key in DEMO_CATALOG)) bad(`البند ${key} مش موجود`);
    out[key] = oneOf(tier, TIERS, `مستوى ${key}`);
  }
  return out;
};

const SPACE_FIELDS = {
  type: (v: unknown) => oneOf(v, SPACE_TYPES, "نوع الحيز"),
  name: (v: unknown) => text(v, "اسم الحيز", LIMITS.name),
  L: (v: unknown) => num(v, "الطول", LIMITS.size),
  W: (v: unknown) => num(v, "العرض", LIMITS.size),
  doors: (v: unknown) => num(v, "عدد الأبواب", LIMITS.openings, true),
  windows: (v: unknown) => num(v, "عدد الشبابيك", LIMITS.openings, true),
  sel,
  keep: (v: unknown) => bool(v, "الحماية"),
  storey: (v: unknown) => num(v, "الدور", LIMITS.storey, true),
} satisfies { [K in Exclude<keyof Space, "id">]-?: (v: unknown) => NonNullable<Space[K]> };

type SpaceFields = Omit<Space, "id">;

const spaceFrom = (v: unknown, partial: boolean): Partial<Space> => {
  const o = obj(v, "بيانات الحيز");
  const out: Partial<Space> = {};
  for (const key of Object.keys(SPACE_FIELDS) as (keyof SpaceFields)[]) {
    if (!(key in o)) {
      if (partial || key === "sel" || key === "keep" || key === "storey") continue;
      bad(`بيانات الحيز ناقصة: ${key}`);
    }
    (out as Record<string, unknown>)[key] = SPACE_FIELDS[key](o[key]);
  }
  if (!partial) {
    out.sel ??= {};
    out.keep ??= false;
    out.storey ??= 0;
    if (!isUuid(o.id)) bad("كود الحيز مش مظبوط");
    out.id = (o.id as string).toLowerCase();
  }
  return out;
};

/** حيز كامل (لازم يكون ليه id من نوع UUID بيعمله المتصفح) */
export const parseSpace = (v: unknown): Result<Space> =>
  run(() => spaceFrom(v, false) as Space);

/** تعديل جزء من حيز */
export const parseSpacePatch = (v: unknown): Result<Partial<SpaceFields>> =>
  run(() => {
    const patch = spaceFrom(v, true);
    if (!Object.keys(patch).length) bad("مفيش حاجة تتعدّل");
    return patch;
  });

/** الشقة كلها: الإعدادات والأحياز */
export const parseFlat = (
  v: unknown,
): Result<{ project: Project; spaces: Space[] }> =>
  run(() => {
    const o = obj(v, "بيانات الشقة");
    const project = projectFrom(o.project, false) as Project;
    if (!Array.isArray(o.spaces)) return bad("الأحياز لازم تكون لستة");
    if (o.spaces.length > LIMITS.spaces) bad(`أقصى عدد أحياز ${LIMITS.spaces}`);
    const spaces = o.spaces.map((s) => spaceFrom(s, false) as Space);
    if (new Set(spaces.map((s) => s.id)).size !== spaces.length)
      bad("فيه حيزين بنفس الكود");
    return { project, spaces };
  });
