import { DEMO_CATALOG, type Catalog, type CatalogItem, type ProductOption } from "./catalog";
import type { Item, ItemKey } from "./items";
import { TIERS, type Space, type Tier } from "./types";

/** بند متسعّر: الكميات والمنتج والتكلفة */
export interface PricedItem extends Item {
  cat: CatalogItem;
  opt: ProductOption;
  /** كمية الشراء بعد الهالك والتقريب لوحدة البيع */
  purchase: number;
  /** عدد وحدات البيع (كراتين)، لو البند بيتباع بالكرتونة */
  packs: number | null;
  /** تكلفة الخامات = كمية الشراء × سعر الوحدة */
  material: number;
  /** تكلفة المصنعية = الكمية الصافية × سعر المصنعية */
  labor: number;
  total: number;
}

const COUNT_UNITS = new Set(["نقطة", "عدد", "طقم"]);

/**
 * تقريب لأعلى مع تجاهل أخطاء الكسور العشرية،
 * عشان 9.000000000002 تبقى 9 مش 10.
 */
export const ceilSafe = (x: number) => Math.ceil(Math.round(x * 1e6) / 1e6);

/** المنتج المختار للبند: اختيار المستخدم في الحيز، أو منتج مستوى التشطيب الافتراضي */
export function optionFor(
  space: Pick<Space, "sel">,
  key: ItemKey,
  level: Tier,
  catalog: Catalog = DEMO_CATALOG,
): ProductOption {
  const options = catalog[key].options;
  const chosen = space.sel[key];
  const opt =
    (chosen && options.find((o) => o.tier === chosen)) ??
    options.find((o) => o.tier === level) ??
    options[TIERS.indexOf(level)];
  if (!opt) throw new Error(`مفيش منتج للبند ${key} بالمستوى ${level}`);
  return opt;
}

/**
 * يسعّر بند: الكمية الصافية ← + الهالك ← التقريب لوحدة البيع ← خامات + مصنعية.
 * لو اتبعت tier، بيسعّر بالمستوى ده بدل اختيار المستخدم (للمقارنة بين البدائل).
 */
export function priceItem(
  space: Pick<Space, "sel">,
  item: Item,
  level: Tier,
  options: { tier?: Tier; catalog?: Catalog } = {},
): PricedItem {
  const catalog = options.catalog ?? DEMO_CATALOG;
  const cat = catalog[item.key];
  const opt = options.tier
    ? optionFor({ sel: { [item.key]: options.tier } }, item.key, options.tier, catalog)
    : optionFor(space, item.key, level, catalog);

  let purchase = item.net;
  let packs: number | null = null;
  if (cat.waste) purchase *= 1 + cat.waste;
  if (cat.pack) {
    packs = ceilSafe(purchase / cat.pack);
    purchase = packs * cat.pack;
  }
  if (COUNT_UNITS.has(cat.unit)) purchase = ceilSafe(purchase);

  const material = purchase * opt.price;
  const labor = item.net * cat.labor;
  return { ...item, cat, opt, purchase, packs, material, labor, total: material + labor };
}
