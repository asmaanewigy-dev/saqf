import type { ItemKey } from "./items";
import type { Tier } from "./types";

/** مورد خامات */
export interface Supplier {
  name: string;
  /** المنطقة في الإسكندرية */
  area: string;
}

/** منتج واحد لبند، بمستوى تشطيب معين */
export interface ProductOption {
  tier: Tier;
  name: string;
  /** مفتاح المورد في الموردين */
  sup: string;
  /** سعر الوحدة بالجنيه (خامات بس، من غير مصنعية) */
  price: number;
  /** تاريخ السعر (YYYY-MM-DD) */
  date: string;
  /** السعر صالح لكام يوم من تاريخه (لو مش موجود: DEFAULT_VALID_DAYS) */
  validDays?: number;
  /** false لو المورد قال إن المنتج مش متوفر دلوقتي (لو مش موجود: متوفر) */
  available?: boolean;
  /** شكل البلاط في الواجهة: لون الخلفية ومقاس المربعات */
  swatch?: { color: string; size: string };
}

/** وحدات بتتشتري بعدد صحيح بس */
export type CountUnit = "نقطة" | "عدد" | "طقم";
export type Unit = "م²" | "م ط" | CountUnit;

/** بند في الكتالوج: وحدته ومصنعيته وهالكه ومنتجاته الثلاثة */
export interface CatalogItem {
  name: string;
  unit: Unit;
  /** سعر المصنعية للوحدة بالجنيه، على الكمية الصافية */
  labor: number;
  /** نسبة الهالك (0.1 = 10٪) */
  waste?: number;
  /** الكمية في وحدة البيع، مثلاً 1.44 م² في الكرتونة */
  pack?: number;
  /** اسم وحدة البيع، مثلاً كرتونة */
  packName?: string;
  /** مجموعة البند في المقايسة */
  group: string;
  /** منتج لكل مستوى: اقتصادي، متوسط، فاخر */
  options: ProductOption[];
}

export type Catalog = Record<ItemKey, CatalogItem>;

/*
 * بيانات تجريبية منقولة من الـ prototype.
 * كل الأسعار وأسماء الموردين افتراضية للتوضيح، وهتتنقل لقاعدة البيانات في تاسك #20.
 */

export const DEMO_SUPPLIERS: Record<string, Supplier> = {
  s1: { name: "معرض السلام للسيراميك", area: "سموحة" },
  s2: { name: "الأمانة للأدوات الصحية", area: "محرم بك" },
  s3: { name: "كهرباء النور", area: "العطارين" },
  s4: { name: "دهانات الثغر", area: "سيدي بشر" },
  s5: { name: "مؤسسة البنّا لمواد البناء", area: "المنشية" },
};

export const DEMO_CATALOG: Catalog = {
  plaster: {
    name: "محارة حوائط وأسقف",
    unit: "م²",
    labor: 90,
    group: "محارة ودهانات",
    options: [
      { tier: "eco", name: "محارة أسمنتية تقليدية", sup: "s5", price: 95, date: "2026-11-01" },
      { tier: "mid", name: "محارة ببؤج وأوتار", sup: "s5", price: 120, date: "2026-11-01" },
      { tier: "lux", name: "محارة بؤج وأوتار + شبك فايبر", sup: "s5", price: 150, date: "2026-11-01" },
    ],
  },
  floorTile: {
    name: "أرضيات",
    unit: "م²",
    labor: 120,
    waste: 0.1,
    pack: 1.44,
    packName: "كرتونة",
    group: "أرضيات وتكسيات",
    options: [
      { tier: "eco", name: "بورسلين 60×60 مطفي", sup: "s1", price: 380, date: "2026-11-03", swatch: { color: "#E4E1DA", size: "20px 20px" } },
      { tier: "mid", name: "بورسلين 60×120 لامع", sup: "s1", price: 620, date: "2026-11-03", swatch: { color: "#DADFE7", size: "20px 40px" } },
      { tier: "lux", name: "بورسلين مستورد 120×120", sup: "s1", price: 1250, date: "2026-11-03", swatch: { color: "#EEF0F2", size: "40px 40px" } },
    ],
  },
  bathFloor: {
    name: "أرضيات مانعة للانزلاق",
    unit: "م²",
    labor: 130,
    waste: 0.12,
    pack: 1.44,
    packName: "كرتونة",
    group: "أرضيات وتكسيات",
    options: [
      { tier: "eco", name: "سيراميك 40×40 مانع انزلاق", sup: "s1", price: 220, date: "2026-11-03", swatch: { color: "#D9DCD8", size: "13px 13px" } },
      { tier: "mid", name: "بورسلين مطفي 60×60", sup: "s1", price: 420, date: "2026-11-03", swatch: { color: "#CFD5DE", size: "20px 20px" } },
      { tier: "lux", name: "بورسلين حجري 60×120", sup: "s1", price: 900, date: "2026-11-03", swatch: { color: "#C9C6BF", size: "20px 40px" } },
    ],
  },
  skirting: {
    name: "وزرة",
    unit: "م ط",
    labor: 25,
    waste: 0.05,
    group: "أرضيات وتكسيات",
    options: [
      { tier: "eco", name: "وزرة سيراميك 8 سم", sup: "s1", price: 55, date: "2026-11-03" },
      { tier: "mid", name: "وزرة بورسلين 10 سم", sup: "s1", price: 95, date: "2026-11-03" },
      { tier: "lux", name: "وزرة رخام 10 سم", sup: "s1", price: 210, date: "2026-11-03" },
    ],
  },
  wallTile: {
    name: "تكسية حوائط",
    unit: "م²",
    labor: 150,
    waste: 0.12,
    pack: 1.44,
    packName: "كرتونة",
    group: "أرضيات وتكسيات",
    options: [
      { tier: "eco", name: "سيراميك حوائط 30×60", sup: "s1", price: 290, date: "2026-11-03", swatch: { color: "#E4E1DA", size: "10px 20px" } },
      { tier: "mid", name: "بورسلين حوائط 30×90", sup: "s1", price: 480, date: "2026-11-03", swatch: { color: "#DADFE7", size: "13px 30px" } },
      { tier: "lux", name: "بورسلين رخامي 60×120", sup: "s1", price: 980, date: "2026-11-03", swatch: { color: "#EEF0F2", size: "26px 52px" } },
    ],
  },
  wallPaint: {
    name: "دهان حوائط",
    unit: "م²",
    labor: 45,
    group: "محارة ودهانات",
    options: [
      { tier: "eco", name: "معجون + بلاستيك وشّين", sup: "s4", price: 85, date: "2026-10-28" },
      { tier: "mid", name: "معجون 3 سكاكين + بلاستيك مطفي", sup: "s4", price: 135, date: "2026-10-28" },
      { tier: "lux", name: "معجون + دهان ديكوري", sup: "s4", price: 260, date: "2026-10-28" },
    ],
  },
  ceiling: {
    name: "الأسقف",
    unit: "م²",
    labor: 40,
    group: "محارة ودهانات",
    options: [
      { tier: "eco", name: "دهان سقف بلاستيك", sup: "s4", price: 70, date: "2026-10-28" },
      { tier: "mid", name: "دهان + كرانيش جبس", sup: "s4", price: 140, date: "2026-10-28" },
      { tier: "lux", name: "سقف معلق جبس بورد", sup: "s5", price: 480, date: "2026-11-01" },
    ],
  },
  elecPoint: {
    name: "نقاط كهرباء",
    unit: "نقطة",
    labor: 150,
    group: "كهرباء",
    options: [
      { tier: "eco", name: "تأسيس + مفاتيح محلية", sup: "s3", price: 380, date: "2026-11-05" },
      { tier: "mid", name: "تأسيس + مفاتيح متوسطة", sup: "s3", price: 560, date: "2026-11-05" },
      { tier: "lux", name: "تأسيس + مفاتيح مستوردة", sup: "s3", price: 950, date: "2026-11-05" },
    ],
  },
  waterproof: {
    name: "عزل مائي",
    unit: "م²",
    labor: 60,
    group: "سباكة وصحي",
    options: [
      { tier: "eco", name: "عزل أسمنتي وجهين", sup: "s5", price: 160, date: "2026-11-01" },
      { tier: "mid", name: "عزل أسمنتي + شريط زوايا", sup: "s5", price: 210, date: "2026-11-01" },
      { tier: "lux", name: "عزل بولي يوريثان", sup: "s5", price: 340, date: "2026-11-01" },
    ],
  },
  plumbPoint: {
    name: "نقاط سباكة",
    unit: "نقطة",
    labor: 250,
    group: "سباكة وصحي",
    options: [
      { tier: "eco", name: "مواسير PPR محلي", sup: "s2", price: 650, date: "2026-11-04" },
      { tier: "mid", name: "مواسير PPR مستورد", sup: "s2", price: 900, date: "2026-11-04" },
      { tier: "lux", name: "PPR + محابس مستوردة", sup: "s2", price: 1400, date: "2026-11-04" },
    ],
  },
  toilet: {
    name: "قاعدة حمام",
    unit: "عدد",
    labor: 400,
    group: "سباكة وصحي",
    options: [
      { tier: "eco", name: "قاعدة أرضية عادية", sup: "s2", price: 3200, date: "2026-11-04" },
      { tier: "mid", name: "قاعدة أرضية سوفت كلوز", sup: "s2", price: 6800, date: "2026-11-04" },
      { tier: "lux", name: "قاعدة معلقة + صندوق دفن", sup: "s2", price: 16000, date: "2026-11-04" },
    ],
  },
  basin: {
    name: "حوض وخلاط",
    unit: "طقم",
    labor: 300,
    group: "سباكة وصحي",
    options: [
      { tier: "eco", name: "حوض بقاعدة + خلاط", sup: "s2", price: 2800, date: "2026-11-04" },
      { tier: "mid", name: "حوض بوحدة خشب + خلاط", sup: "s2", price: 7500, date: "2026-11-04" },
      { tier: "lux", name: "حوض رخام + خلاط حائط", sup: "s2", price: 18000, date: "2026-11-04" },
    ],
  },
  shower: {
    name: "منطقة الدش",
    unit: "طقم",
    labor: 350,
    group: "سباكة وصحي",
    options: [
      { tier: "eco", name: "خلاط دش خارجي", sup: "s2", price: 1900, date: "2026-11-04" },
      { tier: "mid", name: "خلاط دفن + دش مطري", sup: "s2", price: 5200, date: "2026-11-04" },
      { tier: "lux", name: "كابينة زجاج + خلاط دفن", sup: "s2", price: 21000, date: "2026-11-04" },
    ],
  },
  stairTread: {
    name: "رخام سلالم",
    unit: "م ط",
    labor: 220,
    waste: 0.05,
    group: "سلالم",
    options: [
      { tier: "eco", name: "رخام تريستا", sup: "s5", price: 520, date: "2026-11-06" },
      { tier: "mid", name: "رخام جلالة", sup: "s5", price: 850, date: "2026-11-06" },
      { tier: "lux", name: "جرانيت أسود أسواني", sup: "s5", price: 1450, date: "2026-11-06" },
    ],
  },
  handrail: {
    name: "درابزين",
    unit: "م ط",
    labor: 300,
    group: "سلالم",
    options: [
      { tier: "eco", name: "حديد مشغول ودهان", sup: "s5", price: 950, date: "2026-11-01" },
      { tier: "mid", name: "ستانلس ستيل", sup: "s5", price: 1700, date: "2026-11-01" },
      { tier: "lux", name: "زجاج سيكوريت + ستانلس", sup: "s5", price: 3400, date: "2026-11-01" },
    ],
  },
  facadeFinish: {
    name: "تشطيب واجهات",
    unit: "م²",
    labor: 110,
    waste: 0.05,
    group: "واجهات وأسطح",
    options: [
      { tier: "eco", name: "دهان واجهات أكريليك", sup: "s4", price: 90, date: "2026-10-28" },
      { tier: "mid", name: "رشة جرافيات + دهان", sup: "s4", price: 170, date: "2026-10-28" },
      { tier: "lux", name: "تكسية حجر هاشمي", sup: "s5", price: 680, date: "2026-11-06" },
    ],
  },
  roofInsulation: {
    name: "عزل أسطح",
    unit: "م²",
    labor: 65,
    waste: 0.1,
    group: "واجهات وأسطح",
    options: [
      { tier: "eco", name: "عزل مائي رولات بيتومين", sup: "s5", price: 150, date: "2026-11-01" },
      { tier: "mid", name: "عزل مائي + حراري فوم", sup: "s5", price: 280, date: "2026-11-01" },
      { tier: "lux", name: "عزل مائي + حراري + طبقة حماية", sup: "s5", price: 440, date: "2026-11-01" },
    ],
  },
  roofTile: {
    name: "بلاط أسطح",
    unit: "م²",
    labor: 85,
    waste: 0.05,
    group: "واجهات وأسطح",
    options: [
      { tier: "eco", name: "بلاط أسمنتي 40×40", sup: "s5", price: 125, date: "2026-11-01" },
      { tier: "mid", name: "إنترلوك", sup: "s5", price: 220, date: "2026-11-01" },
      { tier: "lux", name: "بورسلين خارجي مانع للانزلاق", sup: "s1", price: 470, date: "2026-11-02" },
    ],
  },
  suspendedCeiling: {
    name: "أسقف معلقة",
    unit: "م²",
    labor: 120,
    waste: 0.08,
    group: "تشطيب تجاري",
    options: [
      { tier: "eco", name: "بلاطات معدنية 60×60", sup: "s5", price: 260, date: "2026-11-01" },
      { tier: "mid", name: "جبس بورد + معجون ودهان", sup: "s5", price: 380, date: "2026-11-01" },
      { tier: "lux", name: "جبس بورد مقاوم للحريق + أكوستيك", sup: "s5", price: 620, date: "2026-11-01" },
    ],
  },
  commercialLight: {
    name: "إنارة تجارية",
    unit: "عدد",
    labor: 120,
    group: "تشطيب تجاري",
    options: [
      { tier: "eco", name: "بانل LED 60×60", sup: "s3", price: 650, date: "2026-11-05" },
      { tier: "mid", name: "سبوت LED مدفون + درايفر", sup: "s3", price: 1100, date: "2026-11-05" },
      { tier: "lux", name: "تراك لايت مستورد", sup: "s3", price: 2400, date: "2026-11-05" },
    ],
  },
  glassFacade: {
    name: "واجهة زجاج",
    unit: "م²",
    labor: 350,
    waste: 0.03,
    group: "تشطيب تجاري",
    options: [
      { tier: "eco", name: "زجاج 8 مم على قطاع ألوميتال", sup: "s5", price: 1800, date: "2026-11-01" },
      { tier: "mid", name: "سيكوريت 10 مم سيستم", sup: "s5", price: 2900, date: "2026-11-01" },
      { tier: "lux", name: "زجاج دبل سيكوريت عازل", sup: "s5", price: 4600, date: "2026-11-01" },
    ],
  },
  glassDoor: {
    name: "باب زجاج",
    unit: "طقم",
    labor: 1200,
    group: "تشطيب تجاري",
    options: [
      { tier: "eco", name: "باب سيكوريت 10 مم بمفصلات", sup: "s5", price: 9000, date: "2026-11-01" },
      { tier: "mid", name: "باب سيكوريت + مفصلة أرضية", sup: "s5", price: 15000, date: "2026-11-01" },
      { tier: "lux", name: "باب سحاب أوتوماتيك", sup: "s5", price: 65000, date: "2026-11-01" },
    ],
  },
  shutter: {
    name: "باب صاج (رولينج)",
    unit: "م²",
    labor: 250,
    group: "تشطيب تجاري",
    options: [
      { tier: "eco", name: "صاج مجلفن يدوي", sup: "s5", price: 1100, date: "2026-11-01" },
      { tier: "mid", name: "صاج مجلفن بموتور", sup: "s5", price: 1700, date: "2026-11-01" },
      { tier: "lux", name: "ألومنيوم معزول بموتور وريموت", sup: "s5", price: 2900, date: "2026-11-01" },
    ],
  },
  interiorDoor: {
    name: "أبواب داخلية",
    unit: "عدد",
    labor: 600,
    group: "أبواب وشبابيك",
    options: [
      { tier: "eco", name: "باب MDF بالحلق والكالون", sup: "s5", price: 3800, date: "2026-11-01" },
      { tier: "mid", name: "باب خشب حشو بالحلق والأكسسوار", sup: "s5", price: 6500, date: "2026-11-01" },
      { tier: "lux", name: "باب خشب زان مصمت + أكسسوار مستورد", sup: "s5", price: 12500, date: "2026-11-01" },
    ],
  },
  aluWindow: {
    name: "شبابيك ألوميتال",
    unit: "م²",
    labor: 250,
    group: "أبواب وشبابيك",
    options: [
      { tier: "eco", name: "ألوميتال قطاع عادي + زجاج 4 مم", sup: "s5", price: 2200, date: "2026-11-01" },
      { tier: "mid", name: "قطاع جامبو + زجاج 6 مم + سلك", sup: "s5", price: 3400, date: "2026-11-01" },
      { tier: "lux", name: "قطاع مستورد + زجاج دبل عازل", sup: "s5", price: 6200, date: "2026-11-01" },
    ],
  },
  acUnit: {
    name: "تكييف",
    unit: "عدد",
    labor: 1800,
    group: "تكييف",
    options: [
      { tier: "eco", name: "سبليت 1.5 حصان بارد", sup: "s3", price: 26000, date: "2026-11-05" },
      { tier: "mid", name: "سبليت 1.5 حصان بارد/ساخن إنفرتر", sup: "s3", price: 36000, date: "2026-11-05" },
      { tier: "lux", name: "سبليت 1.5 حصان إنفرتر + فلتر بلازما", sup: "s3", price: 48000, date: "2026-11-05" },
    ],
  },
  kitchenCabinet: {
    name: "مطبخ خشب",
    unit: "م ط",
    labor: 900,
    group: "مطبخ",
    options: [
      { tier: "eco", name: "MDF + رخامة جرانيت محلي", sup: "s5", price: 6500, date: "2026-11-01" },
      { tier: "mid", name: "HPL + رخامة جرانيت", sup: "s5", price: 11000, date: "2026-11-01" },
      { tier: "lux", name: "أكريليك + رخامة كوارتز", sup: "s5", price: 19000, date: "2026-11-01" },
    ],
  },
};
