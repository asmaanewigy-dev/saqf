import { OUTDOOR_TYPES, STOREY_MAX, STOREY_MIN, storeyName, type ProjectKind, type Space, type SpaceType } from "@saqf/engine";

export interface SpaceTypeInfo {
  name: string;
  /** البنود الأساسية اللي بتتحسب للنوع ده */
  hint: string;
  /** الاسم الافتراضي للحيز */
  defaultName: string;
  /** مقاسات افتراضية معقولة للنوع */
  defaults: { L: number; W: number; doors: number; windows: number };
  /** رسمة صغيرة جوه أيقونة النوع (SVG path على مساحة 44 × 34) */
  glyph: string;
  /** أسامي الخانات لو مختلفة عن الطول والعرض والأبواب والشبابيك (السلم والواجهة) */
  labels?: Partial<Record<"L" | "W" | "doors" | "windows", string>>;
  /** حدود مختلفة عن الأوض (الواجهة والسطح أكبر) */
  limits?: Partial<Record<"L" | "W" | "doors" | "windows", { min: number; max: number; step?: number }>>;
  /** للفلل بس */
  villa?: boolean;
}

export const SPACE_TYPES: Record<SpaceType, SpaceTypeInfo> = {
  reception: { name: "ريسبشن", hint: "أرضيات، دهانات، إنارة", defaultName: "الريسبشن", defaults: { L: 5, W: 4, doors: 1, windows: 2 }, glyph: "M8 24h12v-6H8z M26 12h10v12H26z" },
  bedroom: { name: "غرفة نوم", hint: "أرضيات، دهانات، وزرة", defaultName: "غرفة نوم", defaults: { L: 3.6, W: 3.2, doors: 1, windows: 1 }, glyph: "M8 10h16v14H8z M8 14h16" },
  bath: { name: "حمام", hint: "عزل، تكسية، صحي", defaultName: "حمام", defaults: { L: 2.2, W: 1.6, doors: 1, windows: 1 }, glyph: "M7 8h10v10H7z M26 18h8v8h-8z" },
  kitchen: { name: "مطبخ", hint: "تكسية، سباكة، برايز", defaultName: "المطبخ", defaults: { L: 3.2, W: 2.6, doors: 1, windows: 1 }, glyph: "M4 10h12v20" },
  corridor: { name: "طرقة", hint: "أرضيات، دهانات", defaultName: "الطرقة", defaults: { L: 4, W: 1.2, doors: 0, windows: 0 }, glyph: "M6 17h32" },
  stairs: {
    name: "سلم",
    hint: "رخام، درابزين، دهانات",
    defaultName: "السلم",
    defaults: { L: 1.2, W: 5, doors: 0, windows: 1 },
    glyph: "M6 28h8v-6h8v-6h8v-6h8",
    labels: { L: "عرض الدرجة", W: "طول بيت السلم" },
    limits: { L: { min: 1, max: 2 }, W: { min: 2, max: 8 }, doors: { min: 0, max: 0 } },
    villa: true,
  },
  facade: {
    name: "واجهة",
    hint: "دهان أو حجر، محارة خارجية",
    defaultName: "الواجهة",
    defaults: { L: 12, W: 7, doors: 1, windows: 6 },
    glyph: "M8 28V8h28v20 M13 13h5v5h-5z M26 13h5v5h-5z M19 28v-7h6v7",
    labels: { L: "عرض الواجهة", W: "ارتفاع الواجهة" },
    limits: { L: { min: 2, max: 30, step: 0.5 }, W: { min: 3, max: 20, step: 0.5 }, doors: { min: 0, max: 5 }, windows: { min: 0, max: 20 } },
    villa: true,
  },
  roof: {
    name: "سطح",
    hint: "عزل، بلاط، سور",
    defaultName: "السطح",
    defaults: { L: 12, W: 10, doors: 1, windows: 0 },
    glyph: "M6 24h32 M6 24v-6 M38 24v-6 M6 28h32",
    limits: { L: { min: 2, max: 30, step: 0.5 }, W: { min: 2, max: 30, step: 0.5 }, windows: { min: 0, max: 0 } },
    villa: true,
  },
  balcony: { name: "بلكونة", hint: "أرضيات، إنارة", defaultName: "البلكونة", defaults: { L: 3, W: 1.2, doors: 1, windows: 0 }, glyph: "M6 24h32 M12 24v-6 M20 24v-6 M28 24v-6" },
};

export const SPACE_TYPE_ORDER: SpaceType[] = ["reception", "bedroom", "bath", "kitchen", "corridor", "balcony", "stairs", "facade", "roof"];

/** الأنواع اللي تتضاف حسب نوع المشروع: السلم والواجهة والسطح للفلل بس */
export const typesFor = (kind: ProjectKind = "flat") =>
  SPACE_TYPE_ORDER.filter((t) => kind === "villa" || !SPACE_TYPES[t].villa);

/** أسامي الأدوار القصيرة للاختيار */
const STOREY_SHORT: Record<number, string> = { [-1]: "بدروم", 0: "أرضي", 1: "أول", 2: "تاني", 3: "تالت", 4: "رابع" };

export const STOREY_OPTIONS = Array.from({ length: STOREY_MAX - STOREY_MIN + 1 }, (_, i) => {
  const n = STOREY_MIN + i;
  return [String(n), STOREY_SHORT[n] ?? String(n)] as const;
});

/** الحيز ده ليه دور؟ (في الفيلا، وجوه المبنى) */
export const hasStorey = (kind: ProjectKind | undefined, type: SpaceType) => kind === "villa" && !OUTDOOR_TYPES.includes(type);

export interface SpaceGroup<S> {
  key: string;
  /** عنوان المجموعة (في الشقة: null، كل الأحياز مع بعض) */
  title: string | null;
  spaces: S[];
}

/**
 * الأحياز متقسمة بالأدوار في الفيلا (من البدروم لفوق)، والواجهات والسطح في الآخر.
 * في الشقة: مجموعة واحدة بنفس الترتيب.
 */
export function groupSpaces<S extends Pick<Space, "type" | "storey">>(spaces: S[], kind: ProjectKind | undefined): SpaceGroup<S>[] {
  if (kind !== "villa") return [{ key: "all", title: null, spaces }];
  const groups = new Map<string, SpaceGroup<S>>();
  const storeys = [...new Set(spaces.filter((sp) => !OUTDOOR_TYPES.includes(sp.type)).map((sp) => sp.storey ?? 0))].sort((a, b) => a - b);
  for (const n of storeys) groups.set(String(n), { key: String(n), title: storeyName(n), spaces: [] });
  for (const sp of spaces) {
    if (OUTDOOR_TYPES.includes(sp.type)) continue;
    groups.get(String(sp.storey ?? 0))!.spaces.push(sp);
  }
  const outside = spaces.filter((sp) => OUTDOOR_TYPES.includes(sp.type));
  const out = [...groups.values()];
  if (outside.length) out.push({ key: "outside", title: "الواجهات والسطح", spaces: outside });
  return out;
}

/** اسم الدور جنب الحيز (في الفيلا بس) */
export const spaceWhere = (sp: Pick<Space, "type" | "storey">, kind: ProjectKind | undefined) =>
  hasStorey(kind, sp.type) ? storeyName(sp.storey ?? 0) : null;
