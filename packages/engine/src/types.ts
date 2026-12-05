/** مستوى التشطيب */
export type Tier = "eco" | "mid" | "lux";

export const TIERS: readonly Tier[] = ["eco", "mid", "lux"];

export const TIER_NAME: Record<Tier, string> = {
  eco: "اقتصادي",
  mid: "متوسط",
  lux: "فاخر",
};

/** أنواع الأحياز المدعومة حاليًا */
export type SpaceType = "reception" | "bedroom" | "bath" | "kitchen" | "corridor" | "balcony";

/** حالة الشقة قبل التشطيب */
export type BuildingStatus = "brick" | "plastered";

/** حيز (غرفة) داخل المشروع. الأبعاد بالمتر، من الحيطة للحيطة. */
export interface Space {
  id: string;
  type: SpaceType;
  name: string;
  /** الطول بالمتر */
  L: number;
  /** العرض بالمتر */
  W: number;
  doors: number;
  windows: number;
  /** اختيار المستوى لكل بند، لو اتغير عن الافتراضي */
  sel: Partial<Record<string, Tier>>;
  /** حيز محمي: البدائل الأرخص مش بتتقترح فيه */
  keep: boolean;
}

/** إعدادات المشروع */
export interface Project {
  name: string;
  floor: string;
  /** ارتفاع السقف بالمتر */
  height: number;
  status: BuildingStatus;
  level: Tier;
  /** سقف الميزانية بالجنيه */
  budget: number;
  /** احتياطي 5٪ للمفاجآت */
  reserve: boolean;
}
