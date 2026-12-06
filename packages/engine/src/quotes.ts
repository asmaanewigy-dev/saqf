import { DEMO_CATALOG, type Catalog, type Unit } from "./catalog";
import type { ItemKey } from "./items";
import { spaceLines } from "./totals";
import type { Project, Space, Tier } from "./types";

/*
 * طلب عرض السعر (تاسك #27): كل مورد بيوصله بنوده وكمياته بس.
 * مفيش اسم المستخدم، ولا ميزانيته، ولا بنود موردين تانيين، ولا تقدير سقف للسعر.
 */

type ProjectSettings = Pick<Project, "height" | "status" | "level" | "extras">;

/** بند في طلب عرض سعر */
export interface QuoteLine {
  key: ItemKey;
  tier: Tier;
  /** اسم البند (أرضيات، دهان...) */
  item: string;
  /** اسم المنتج المطلوب */
  product: string;
  unit: Unit;
  /** كمية الشراء (بعد الهالك والتقريب) */
  quantity: number;
  /** عدد وحدات البيع (كراتين) لو البند بيتباع كده */
  packs: number | null;
  packName: string | null;
}

/** طلب مورد واحد: بنوده، وتقدير سقف لخاماته (للمستخدم بس، مش بيتبعت للمورد) */
export interface SupplierRequest {
  lines: QuoteLine[];
  est: number;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * بنود كل مورد في الشقة، مجمّعة على مستوى الشقة كلها:
 * نفس المنتج في كذا حيز بيبقى سطر واحد بمجموع الكميات.
 */
export function supplierRequests(
  spaces: Space[],
  project: ProjectSettings,
  catalog: Catalog = DEMO_CATALOG,
): Record<string, SupplierRequest> {
  const out: Record<string, SupplierRequest> = {};
  for (const space of spaces)
    for (const l of spaceLines(space, project, catalog)) {
      const req = (out[l.opt.sup] ??= { lines: [], est: 0 });
      req.est += l.material;
      const cur = req.lines.find((x) => x.key === l.key && x.tier === l.opt.tier);
      if (cur) {
        cur.quantity = round(cur.quantity + l.purchase);
        if (cur.packs !== null && l.packs !== null) cur.packs += l.packs;
      } else
        req.lines.push({
          key: l.key,
          tier: l.opt.tier,
          item: l.cat.name,
          product: l.opt.name,
          unit: l.cat.unit,
          quantity: round(l.purchase),
          packs: l.packs,
          packName: l.cat.packName ?? null,
        });
    }
  return out;
}
