import { and, asc, desc, eq, lte, or } from "drizzle-orm";
import { TIERS, type Tier, type Unit } from "@saqf/engine";
import { updateProduct, type SupplierProductInput } from "./admin";
import { today } from "./catalog";
import type { Db } from "./client";
import { catalogItems, prices, products, suppliers } from "./schema";
import { isUuid } from "./validate";

/*
 * صفحة المورد (تاسك #26): المورد بيدخل بحسابه ويحدّث أسعار منتجاته وتوفرها بنفسه.
 * المدير بيربط الحساب بالمورد من لوحة الإدارة (خانة "حساب المورد").
 */

export interface SupplierProduct {
  id: string;
  itemKey: string;
  itemName: string;
  unit: Unit;
  tier: Tier;
  name: string;
  price: number | null;
  priceDate: string | null;
  validDays: number | null;
  available: boolean;
}

/** المورد المربوط بالحساب ده (أو null لو الحساب مش حساب مورد) */
export async function supplierForUser(
  db: Db,
  user: { email: string | null; phone: string | null },
) {
  const ids = [user.email, user.phone].filter((x): x is string => !!x);
  if (!ids.length) return null;
  const [row] = await db
    .select({
      id: suppliers.id,
      code: suppliers.code,
      name: suppliers.name,
      area: suppliers.area,
    })
    .from(suppliers)
    .where(or(...ids.map((x) => eq(suppliers.login, x))))
    .limit(1);
  return row ?? null;
}

/** منتجات المورد بأسعارها الحالية، بترتيب البنود في المقايسة */
export async function supplierProducts(
  db: Db,
  supplierId: string,
  on: string = today(),
): Promise<SupplierProduct[]> {
  const rows = await db
    .select({
      id: products.id,
      itemKey: products.itemKey,
      itemName: catalogItems.name,
      unit: catalogItems.unit,
      tier: products.tier,
      name: products.name,
      available: products.available,
      sortOrder: catalogItems.sortOrder,
    })
    .from(products)
    .innerJoin(catalogItems, eq(catalogItems.key, products.itemKey))
    .where(eq(products.supplierId, supplierId))
    .orderBy(asc(catalogItems.sortOrder), asc(catalogItems.key));
  const priceRows = rows.length
    ? await db
        .selectDistinctOn([prices.productId], {
          productId: prices.productId,
          price: prices.price,
          validFrom: prices.validFrom,
          validDays: prices.validDays,
        })
        .from(prices)
        .innerJoin(products, eq(products.id, prices.productId))
        .where(
          and(eq(products.supplierId, supplierId), lte(prices.validFrom, on)),
        )
        .orderBy(prices.productId, desc(prices.validFrom))
    : [];
  const priceOf = new Map(priceRows.map((p) => [p.productId, p]));
  return rows
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        a.itemKey.localeCompare(b.itemKey) ||
        TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier),
    )
    .map(({ sortOrder: _s, ...p }) => {
      const pr = priceOf.get(p.id);
      return {
        ...p,
        price: pr?.price ?? null,
        priceDate: pr?.validFrom ?? null,
        validDays: pr?.validDays ?? null,
      };
    });
}

/**
 * المورد بيعدّل منتج من منتجاته. بيرجّع null لو المنتج مش بتاعه.
 * السعر بيتسجّل بتاريخ النهارده ومكتوب إن المورد هو اللي حطه.
 */
export async function updateSupplierProduct(
  db: Db,
  supplierId: string,
  productId: string,
  patch: Partial<SupplierProductInput>,
  on: string = today(),
) {
  if (!isUuid(productId)) return null;
  const [own] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, productId), eq(products.supplierId, supplierId)));
  if (!own) return null;
  return updateProduct(db, productId, patch, on, "supplier");
}
