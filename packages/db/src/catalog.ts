import { and, asc, desc, eq, lte } from "drizzle-orm";
import {
  DEFAULT_VALID_DAYS,
  DEMO_CATALOG,
  DEMO_SUPPLIERS,
  TIERS,
  type Catalog,
  type CatalogItem,
  type ItemKey,
  type ProductOption,
  type Supplier,
} from "@saqf/engine";
import type { Db } from "./client";
import { catalogItems, prices, products, suppliers } from "./schema";

/** تاريخ النهارده بصيغة YYYY-MM-DD */
export const today = () => new Date().toISOString().slice(0, 10);

/**
 * يقرا الكتالوج من قاعدة البيانات بنفس الشكل اللي المحرك مستنيه.
 * سعر كل منتج = آخر سعر تاريخه قبل أو يوم `on`.
 */
export async function loadCatalog(
  db: Db,
  on: string = today(),
): Promise<{ catalog: Catalog; suppliers: Record<string, Supplier> }> {
  const supplierRows = await db.select().from(suppliers);
  const itemRows = await db
    .select()
    .from(catalogItems)
    .orderBy(asc(catalogItems.sortOrder), asc(catalogItems.key));
  // آخر سعر لكل منتج لحد التاريخ المطلوب
  const priceRows = await db
    .selectDistinctOn([prices.productId], {
      productId: prices.productId,
      price: prices.price,
      validFrom: prices.validFrom,
      validDays: prices.validDays,
    })
    .from(prices)
    .where(lte(prices.validFrom, on))
    .orderBy(prices.productId, desc(prices.validFrom));
  const productRows = await db.select().from(products);

  const codeOf = new Map(supplierRows.map((s) => [s.id, s.code]));
  const priceOf = new Map(priceRows.map((p) => [p.productId, p]));

  const catalog = {} as Catalog;
  for (const item of itemRows) {
    const options: ProductOption[] = [];
    for (const tier of TIERS) {
      const product = productRows.find(
        (p) => p.itemKey === item.key && p.tier === tier,
      );
      const price = product && priceOf.get(product.id);
      if (!product || !price)
        throw new Error(
          `الكتالوج ناقص: البند ${item.key} مالوش منتج بسعر في مستوى ${tier} يوم ${on}`,
        );
      options.push({
        tier,
        name: product.name,
        sup: codeOf.get(product.supplierId)!,
        price: price.price,
        date: price.validFrom,
        validDays: price.validDays,
        ...(product.available ? {} : { available: false }),
        ...(product.swatchColor && product.swatchSize
          ? { swatch: { color: product.swatchColor, size: product.swatchSize } }
          : {}),
      });
    }
    const entry: CatalogItem = {
      name: item.name,
      unit: item.unit,
      labor: item.labor,
      group: item.groupName,
      options,
    };
    if (item.waste) entry.waste = item.waste;
    if (item.packSize !== null) entry.pack = item.packSize;
    if (item.packName !== null) entry.packName = item.packName;
    catalog[item.key as ItemKey] = entry;
  }

  return {
    catalog,
    suppliers: Object.fromEntries(
      supplierRows.map((s) => [s.code, { name: s.name, area: s.area }]),
    ),
  };
}

/**
 * يملا الكتالوج بالبيانات التجريبية (نفس اللي في المحرك).
 * آمن لو اتشغل أكتر من مرة: اللي موجود مش بيتكرر.
 */
export async function seedCatalog(
  db: Db,
  catalog: Catalog = DEMO_CATALOG,
  supplierList: Record<string, Supplier> = DEMO_SUPPLIERS,
) {
  await db.transaction(async (tx) => {
    await tx
      .insert(suppliers)
      .values(
        Object.entries(supplierList).map(([code, s]) => ({
          code,
          name: s.name,
          area: s.area,
        })),
      )
      .onConflictDoNothing({ target: suppliers.code });
    const supplierId = new Map(
      (
        await tx
          .select({ id: suppliers.id, code: suppliers.code })
          .from(suppliers)
      ).map((s) => [s.code, s.id]),
    );

    const entries = Object.entries(catalog) as [ItemKey, CatalogItem][];
    await tx
      .insert(catalogItems)
      .values(
        entries.map(([key, it], i) => ({
          key,
          name: it.name,
          unit: it.unit,
          labor: it.labor,
          waste: it.waste ?? 0,
          packSize: it.pack ?? null,
          packName: it.packName ?? null,
          groupName: it.group,
          sortOrder: i,
        })),
      )
      .onConflictDoNothing({ target: catalogItems.key });

    for (const [key, it] of entries) {
      for (const o of it.options) {
        const sup = supplierId.get(o.sup);
        if (!sup) throw new Error(`المورد ${o.sup} مش موجود`);
        await tx
          .insert(products)
          .values({
            itemKey: key,
            tier: o.tier,
            name: o.name,
            supplierId: sup,
            swatchColor: o.swatch?.color ?? null,
            swatchSize: o.swatch?.size ?? null,
          })
          .onConflictDoNothing({ target: [products.itemKey, products.tier] });
        const [product] = await tx
          .select({ id: products.id })
          .from(products)
          .where(and(eq(products.itemKey, key), eq(products.tier, o.tier)));
        await tx
          .insert(prices)
          .values({
            productId: product!.id,
            price: o.price,
            validFrom: o.date,
            validDays: o.validDays ?? DEFAULT_VALID_DAYS,
            source: "seed",
          })
          .onConflictDoNothing({
            target: [prices.productId, prices.validFrom],
          });
      }
    }
  });
}
