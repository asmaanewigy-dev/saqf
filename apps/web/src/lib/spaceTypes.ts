import type { SpaceType } from "@saqf/engine";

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
}

export const SPACE_TYPES: Record<SpaceType, SpaceTypeInfo> = {
  reception: { name: "ريسبشن", hint: "أرضيات، دهانات، إنارة", defaultName: "الريسبشن", defaults: { L: 5, W: 4, doors: 1, windows: 2 }, glyph: "M8 24h12v-6H8z M26 12h10v12H26z" },
  bedroom: { name: "غرفة نوم", hint: "أرضيات، دهانات، وزرة", defaultName: "غرفة نوم", defaults: { L: 3.6, W: 3.2, doors: 1, windows: 1 }, glyph: "M8 10h16v14H8z M8 14h16" },
  bath: { name: "حمام", hint: "عزل، تكسية، صحي", defaultName: "حمام", defaults: { L: 2.2, W: 1.6, doors: 1, windows: 1 }, glyph: "M7 8h10v10H7z M26 18h8v8h-8z" },
  kitchen: { name: "مطبخ", hint: "تكسية، سباكة، برايز", defaultName: "المطبخ", defaults: { L: 3.2, W: 2.6, doors: 1, windows: 1 }, glyph: "M4 10h12v20" },
  corridor: { name: "طرقة", hint: "أرضيات، دهانات", defaultName: "الطرقة", defaults: { L: 4, W: 1.2, doors: 0, windows: 0 }, glyph: "M6 17h32" },
  balcony: { name: "بلكونة", hint: "أرضيات، إنارة", defaultName: "البلكونة", defaults: { L: 3, W: 1.2, doors: 1, windows: 0 }, glyph: "M6 24h32 M12 24v-6 M20 24v-6 M28 24v-6" },
};

export const SPACE_TYPE_ORDER: SpaceType[] = ["reception", "bedroom", "bath", "kitchen", "corridor", "balcony"];
