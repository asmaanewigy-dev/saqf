import { DEMO_CATALOG, type Catalog } from "./catalog";
import { itemsFor, type ItemKey } from "./items";
import { priceItem } from "./pricing";
import { TIERS, type Project, type Space, type Tier } from "./types";

/** بديل أرخص لبند في حيز: نزول مستوى تشطيب واحد */
export interface Saving {
  spaceId: string;
  spaceName: string;
  key: ItemKey;
  /** المستوى الحالي */
  fromTier: Tier;
  /** المستوى المقترح */
  to: Tier;
  /** اسم المنتج الحالي */
  from: string;
  /** اسم المنتج المقترح */
  toName: string;
  /** التوفير بالجنيه (خامات + مصنعية) */
  save: number;
}

/** عدد البدائل اللي بتتعرض افتراضيًا */
export const DEFAULT_SAVINGS_LIMIT = 5;

type ProjectSettings = Pick<Project, "height" | "status" | "level" | "extras">;

/**
 * يقترح أكبر توفير ممكن: لكل بند في حيز مش محمي، يقارن المنتج الحالي
 * بالمنتج في المستوى الأقل بدرجة واحدة، ويرتّب حسب التوفير من الأكبر للأصغر.
 * البنود اللي على المستوى الاقتصادي بالفعل مش بتطلع.
 */
export function savings(
  spaces: Space[],
  project: ProjectSettings,
  options: { limit?: number; catalog?: Catalog } = {},
): Saving[] {
  const catalog = options.catalog ?? DEMO_CATALOG;
  const limit = options.limit ?? DEFAULT_SAVINGS_LIMIT;
  const out: Saving[] = [];
  for (const space of spaces) {
    if (space.keep) continue;
    for (const item of itemsFor(space, project)) {
      const current = priceItem(space, item, project.level, { catalog });
      const index = TIERS.indexOf(current.opt.tier);
      const lower = TIERS[index - 1];
      if (!lower) continue;
      const cheaper = priceItem(space, item, project.level, { tier: lower, catalog });
      // منقترحش منتج مش متوفر عند المورد
      if (cheaper.opt.available === false) continue;
      out.push({
        spaceId: space.id,
        spaceName: space.name,
        key: item.key,
        fromTier: current.opt.tier,
        to: lower,
        from: current.opt.name,
        toName: cheaper.opt.name,
        save: current.total - cheaper.total,
      });
    }
  }
  return out.sort((a, b) => b.save - a.save).slice(0, limit);
}

/** يطبّق بديل: يرجّع نسخة جديدة من الأحياز فيها اختيار المستوى الأقل للبند */
export function applySaving(spaces: Space[], saving: Pick<Saving, "spaceId" | "key" | "to">): Space[] {
  return spaces.map((space) =>
    space.id === saving.spaceId ? { ...space, sel: { ...space.sel, [saving.key]: saving.to } } : space,
  );
}
