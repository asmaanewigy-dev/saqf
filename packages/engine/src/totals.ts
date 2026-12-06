import { DEMO_CATALOG, type Catalog } from "./catalog";
import { itemsFor } from "./items";
import { priceItem, type PricedItem } from "./pricing";
import type { Project, Space } from "./types";

/** نقل وتحميل ومخلفات: نسبة من تكلفة الخامات */
export const TRANSPORT_RATE = 0.02;
/** احتياطي المفاجآت: نسبة من الميزانية */
export const RESERVE_RATE = 0.05;

/** عرض سعر من مورد */
export type Quote =
  | { status: "wait" }
  | {
      status: "ok";
      /** تقدير سقف لخامات المورد وقت الطلب */
      est: number;
      /** سعر العرض المؤكد من المورد */
      offer: number;
      /** صلاحية العرض بالأيام */
      days: number;
    };

/** عروض الأسعار حسب مفتاح المورد */
export type Quotes = Record<string, Quote>;

/** إجمالي خامات مورد واحد */
export interface SupplierTotal {
  /** عدد البنود اللي جاية من المورد ده */
  items: number;
  material: number;
}

export interface Totals {
  material: number;
  labor: number;
  /** نقل وتحميل ومخلفات */
  transport: number;
  /** فرق العروض المؤكدة عن التقدير (سالب = توفير) */
  quoteAdj: number;
  bySup: Record<string, SupplierTotal>;
  total: number;
}

type ProjectSettings = Pick<Project, "height" | "status" | "level" | "extras">;

/** بنود الحيز متسعّرة */
export function spaceLines(space: Space, project: ProjectSettings, catalog: Catalog = DEMO_CATALOG): PricedItem[] {
  return itemsFor(space, project).map((item) => priceItem(space, item, project.level, { catalog }));
}

/** إجمالي تكلفة الحيز (خامات + مصنعية) */
export function spaceTotal(space: Space, project: ProjectSettings, catalog: Catalog = DEMO_CATALOG): number {
  return spaceLines(space, project, catalog).reduce((sum, line) => sum + line.total, 0);
}

/**
 * إجمالي المشروع: الخامات والمصنعية لكل الأحياز، والنقل 2٪ من الخامات،
 * وفرق عروض الموردين المؤكدة عن تقدير سقف.
 */
export function totals(
  spaces: Space[],
  project: ProjectSettings,
  quotes: Quotes = {},
  catalog: Catalog = DEMO_CATALOG,
): Totals {
  let material = 0;
  let labor = 0;
  const bySup: Record<string, SupplierTotal> = {};
  for (const space of spaces) {
    for (const line of spaceLines(space, project, catalog)) {
      material += line.material;
      labor += line.labor;
      const sup = (bySup[line.opt.sup] ??= { items: 0, material: 0 });
      sup.items++;
      sup.material += line.material;
    }
  }

  let quoteAdj = 0;
  for (const [sup, quote] of Object.entries(quotes)) {
    const current = bySup[sup];
    if (quote.status === "ok" && current) quoteAdj += quote.offer - current.material;
  }

  const transport = material * TRANSPORT_RATE;
  return { material, labor, transport, quoteAdj, bySup, total: material + labor + transport + quoteAdj };
}

/** المبلغ المتاح للتشطيب: الميزانية، ناقص الاحتياطي لو مفعّل */
export function usableBudget(project: Pick<Project, "budget" | "reserve">): number {
  return project.budget * (project.reserve ? 1 - RESERVE_RATE : 1);
}
