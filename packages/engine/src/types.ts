/** مستوى التشطيب */
export type Tier = "eco" | "mid" | "lux";

export const TIERS: readonly Tier[] = ["eco", "mid", "lux"];

export const TIER_NAME: Record<Tier, string> = {
  eco: "اقتصادي",
  mid: "متوسط",
  lux: "فاخر",
};

/** أنواع الأحياز المدعومة حاليًا (السلم والواجهة والسطح للفلل، تاسك #31) */
export type SpaceType =
  | "reception"
  | "bedroom"
  | "bath"
  | "kitchen"
  | "corridor"
  | "balcony"
  | "stairs"
  | "facade"
  | "roof"
  | "shop"
  | "office"
  | "storefront";

/** أحياز من بره المبنى: مش تبع دور معين، ومش داخلة في مساحة الأرضيات */
export const OUTDOOR_TYPES: readonly SpaceType[] = ["facade", "roof", "storefront"];

/** نوع المشروع: شقة، أو فيلا/بيت بأكتر من دور، أو محل/مكتب (تشطيب تجاري، تاسك #32) */
export type ProjectKind = "flat" | "villa" | "commercial";

/**
 * بنود إضافية بتتحسب بس لو المستخدم اختارها (تاسك #33)،
 * عشان مش كل الناس عايزة تكييف في كل أوضة أو مطبخ جديد.
 */
export type Extra = "openings" | "ac" | "kitchen";

export const EXTRAS: readonly Extra[] = ["openings", "ac", "kitchen"];

export const EXTRA_NAME: Record<Extra, string> = {
  openings: "الأبواب والشبابيك",
  ac: "التكييفات",
  kitchen: "المطبخ الخشب",
};

/** الأدوار المسموحة: من البدروم (−1) لحد الدور الرابع */
export const STOREY_MIN = -1;
export const STOREY_MAX = 4;

const STOREY_NAMES: Record<number, string> = {
  [-1]: "البدروم",
  0: "الدور الأرضي",
  1: "الدور الأول",
  2: "الدور التاني",
  3: "الدور التالت",
  4: "الدور الرابع",
};

/** اسم الدور: 0 ← "الدور الأرضي" */
export const storeyName = (n: number) => STOREY_NAMES[n] ?? `الدور ${n}`;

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
  /** الدور في الفيلا (0 = الأرضي). في الشقة مالوش لازمة */
  storey?: number;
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
  /** شقة ولا فيلا (لو مش موجود: شقة) */
  kind?: ProjectKind;
  /** بنود إضافية المستخدم اختار يحسبها (لو مش موجود: ولا حاجة) */
  extras?: Extra[];
}
