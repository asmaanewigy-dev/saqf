import { DEMO_CATALOG, type Catalog, type ProductOption } from "./catalog";
import type { ItemKey } from "./items";
import { spaceLines } from "./totals";
import type { Project, Space, Tier } from "./types";

type ProjectSettings = Pick<Project, "height" | "status" | "level" | "extras">;

/*
 * عمر الأسعار (تاسك #25).
 * كل سعر ليه تاريخ ومدة صلاحية. لو المدة عدّت، التقدير ممكن يكون اتغير في السوق،
 * فبننبّه المستخدم إن الرقم محتاج يتأكد.
 */

/** مدة صلاحية السعر لو المورد ما حددش */
export const DEFAULT_VALID_DAYS = 30;
/** قبل ما الصلاحية تخلص بكام يوم نقول "قرّب يخلص" */
export const EXPIRING_SOON_DAYS = 5;

export type PriceStatus = "fresh" | "soon" | "stale";

const DAY = 86_400_000;
const toUtc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
};

/** تاريخ النهارده بتوقيت الجهاز (YYYY-MM-DD) */
export function todayIso(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

/** عمر السعر بالأيام */
export const priceAge = (opt: Pick<ProductOption, "date">, today: string) =>
  Math.max(0, Math.round((toUtc(today) - toUtc(opt.date)) / DAY));

/** آخر يوم السعر صالح فيه (YYYY-MM-DD) */
export function validUntil(opt: Pick<ProductOption, "date" | "validDays">): string {
  const d = new Date(toUtc(opt.date) + (opt.validDays ?? DEFAULT_VALID_DAYS) * DAY);
  return d.toISOString().slice(0, 10);
}

/** السعر لسه صالح، ولا قرّب يخلص، ولا عدّى مدته */
export function priceStatus(opt: Pick<ProductOption, "date" | "validDays">, today: string): PriceStatus {
  const left = (opt.validDays ?? DEFAULT_VALID_DAYS) - priceAge(opt, today);
  if (left < 0) return "stale";
  return left <= EXPIRING_SOON_DAYS ? "soon" : "fresh";
}

/** منتج سعره قديم ومستخدم في الشقة */
export interface StalePrice {
  key: ItemKey;
  tier: Tier;
  /** اسم البند */
  item: string;
  opt: ProductOption;
  /** عمره بالأيام */
  age: number;
  /** الأحياز اللي بتستخدمه */
  spaces: string[];
  /** قد إيه من التقدير مبني على السعر ده (خامات بس) */
  material: number;
}

/**
 * المنتجات اللي أسعارها عدّت مدة صلاحيتها في الشقة دي، الأكبر تأثيرًا على التقدير الأول.
 * المنتج اللي مستخدم في كذا حيز بيطلع مرة واحدة.
 */
export function stalePrices(
  spaces: Space[],
  project: ProjectSettings,
  today: string,
  catalog: Catalog = DEMO_CATALOG,
): StalePrice[] {
  const found = new Map<string, StalePrice>();
  for (const space of spaces)
    for (const line of spaceLines(space, project, catalog)) {
      if (priceStatus(line.opt, today) !== "stale") continue;
      const id = `${line.key}:${line.opt.tier}`;
      const cur = found.get(id);
      if (cur) {
        if (!cur.spaces.includes(space.name)) cur.spaces.push(space.name);
        cur.material += line.material;
      } else
        found.set(id, {
          key: line.key,
          tier: line.opt.tier,
          item: line.cat.name,
          opt: line.opt,
          age: priceAge(line.opt, today),
          spaces: [space.name],
          material: line.material,
        });
    }
  return [...found.values()].sort((a, b) => b.material - a.material);
}

/** المنتج متوفر عند المورد؟ */
export const isAvailable = (opt: Pick<ProductOption, "available">) => opt.available !== false;

/** منتجات مختارة في الشقة بس مش متوفرة دلوقتي عند المورد */
export function unavailableChoices(
  spaces: Space[],
  project: ProjectSettings,
  catalog: Catalog = DEMO_CATALOG,
): { key: ItemKey; tier: Tier; item: string; opt: ProductOption; spaces: string[]; spaceIds: string[] }[] {
  const found = new Map<string, { key: ItemKey; tier: Tier; item: string; opt: ProductOption; spaces: string[]; spaceIds: string[] }>();
  for (const space of spaces)
    for (const line of spaceLines(space, project, catalog)) {
      if (isAvailable(line.opt)) continue;
      const id = `${line.key}:${line.opt.tier}`;
      const cur = found.get(id);
      if (cur) {
        if (!cur.spaceIds.includes(space.id)) {
          cur.spaceIds.push(space.id);
          cur.spaces.push(space.name);
        }
      } else
        found.set(id, {
          key: line.key,
          tier: line.opt.tier,
          item: line.cat.name,
          opt: line.opt,
          spaces: [space.name],
          spaceIds: [space.id],
        });
    }
  return [...found.values()];
}
