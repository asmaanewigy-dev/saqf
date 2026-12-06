import { asc, desc, eq, lte, sql } from "drizzle-orm";
import { TIERS, type Tier, type Unit } from "@saqf/engine";
import { today } from "./catalog";
import type { Db } from "./client";
import { catalogItems, prices, products, suppliers } from "./schema";
import { parseIdentifier } from "./identifier";
import { isUuid, type Result } from "./validate";

/*
 * لوحة إدارة الكتالوج (تاسك #24): الموردين والبنود والمنتجات والأسعار.
 * تغيير السعر مش بيمسح القديم: بيضيف سعر جديد بتاريخ النهارده، فالتاريخ كله بيفضل محفوظ.
 */

export const UNITS: readonly Unit[] = ["م²", "م ط", "نقطة", "عدد", "طقم"];

export interface AdminSupplier {
  id: string;
  code: string;
  name: string;
  area: string;
  phone: string | null;
  /** حساب المورد اللي بيدخل بيه يحدّث أسعاره (إيميل أو موبايل) */
  login: string | null;
  /** عدد المنتجات اللي جاية منه */
  productCount: number;
}

export interface AdminProduct {
  id: string;
  tier: Tier;
  name: string;
  supplierId: string;
  /** السعر الحالي وتاريخه (null لو لسه مفيش سعر) */
  price: number | null;
  priceDate: string | null;
  validDays: number | null;
  available: boolean;
}

export interface AdminItem {
  key: string;
  name: string;
  unit: Unit;
  labor: number;
  waste: number;
  packSize: number | null;
  packName: string | null;
  groupName: string;
  products: AdminProduct[];
}

/** كل الكتالوج زي ما لوحة الإدارة محتاجاه */
export async function adminCatalog(db: Db, on: string = today()) {
  const supplierRows = await db.select().from(suppliers).orderBy(asc(suppliers.code));
  const itemRows = await db
    .select()
    .from(catalogItems)
    .orderBy(asc(catalogItems.sortOrder), asc(catalogItems.key));
  const productRows = await db.select().from(products);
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
  const priceOf = new Map(priceRows.map((p) => [p.productId, p]));

  const items: AdminItem[] = itemRows.map((it) => ({
    key: it.key,
    name: it.name,
    unit: it.unit,
    labor: it.labor,
    waste: it.waste,
    packSize: it.packSize,
    packName: it.packName,
    groupName: it.groupName,
    products: productRows
      .filter((p) => p.itemKey === it.key)
      .sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier))
      .map((p) => {
        const price = priceOf.get(p.id);
        return {
          id: p.id,
          tier: p.tier,
          name: p.name,
          supplierId: p.supplierId,
          price: price?.price ?? null,
          priceDate: price?.validFrom ?? null,
          validDays: price?.validDays ?? null,
          available: p.available,
        };
      }),
  }));
  const supplierList: AdminSupplier[] = supplierRows.map((sp) => ({
    id: sp.id,
    code: sp.code,
    name: sp.name,
    area: sp.area,
    phone: sp.phone,
    login: sp.login,
    productCount: productRows.filter((p) => p.supplierId === sp.id).length,
  }));
  return { suppliers: supplierList, items };
}

// ---------- التأكد من البيانات ----------

class Invalid extends Error {}
const bad = (m: string): never => {
  throw new Invalid(m);
};
const run = <T>(fn: () => T): Result<T> => {
  try {
    return { ok: true, value: fn() };
  } catch (e) {
    if (e instanceof Invalid) return { ok: false, error: e.message };
    throw e;
  }
};
const obj = (v: unknown) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : bad("البيانات مش مظبوطة");
const text = (v: unknown, what: string, max: number, required = true) => {
  if (v === null && !required) return null;
  if (typeof v !== "string") return bad(`${what} لازم يكون نص`);
  const t = v.trim();
  if (!t) return required ? bad(`${what} فاضي`) : null;
  return t.length > max ? bad(`${what} أطول من ${max} حرف`) : t;
};
const num = (
  v: unknown,
  what: string,
  min: number,
  max: number,
  minExclusive = false,
) => {
  if (typeof v !== "number" || !Number.isFinite(v))
    return bad(`${what} لازم يكون رقم`);
  if (minExclusive ? v <= min : v < min)
    return bad(
      `${what} لازم يكون ${minExclusive ? "أكبر من" : "على الأقل"} ${min}`,
    );
  return v > max ? bad(`${what} لازم يكون ${max} أو أقل`) : v;
};
/** بيقرا الحقول اللي موجودة بس؛ لازم حقل واحد على الأقل */
const pick = <T extends Record<string, unknown>>(
  o: Record<string, unknown>,
  fields: { [K in keyof T]: (v: unknown) => T[K] },
) => {
  const out: Partial<T> = {};
  for (const k of Object.keys(fields) as (keyof T)[])
    if (k in o) out[k] = fields[k](o[k as string]);
  if (!Object.keys(out).length) bad("مفيش حاجة تتعدّل");
  return out;
};

export type SupplierInput = {
  name: string;
  area: string;
  phone: string | null;
  login: string | null;
};
const SUPPLIER_FIELDS = {
  name: (v: unknown) => text(v, "اسم المورد", 80)!,
  area: (v: unknown) => text(v, "المنطقة", 40)!,
  phone: (v: unknown) => text(v, "التليفون", 20, false),
  login: (v: unknown) => {
    const t = text(v, "حساب المورد", 120, false);
    if (t === null) return null;
    return (
      parseIdentifier(t)?.value ??
      bad("حساب المورد لازم يكون إيميل أو رقم موبايل مصري")
    );
  },
};
export const parseSupplier = (
  v: unknown,
  partial = false,
): Result<Partial<SupplierInput>> =>
  run(() => {
    const o = obj(v);
    const out = pick<SupplierInput>(o, SUPPLIER_FIELDS);
    if (!partial && (!out.name || !out.area)) bad("لازم اسم المورد والمنطقة");
    return out;
  });

export type ItemInput = {
  name: string;
  unit: Unit;
  labor: number;
  waste: number;
  packSize: number | null;
  packName: string | null;
  groupName: string;
};
export const parseItemPatch = (v: unknown): Result<Partial<ItemInput>> =>
  run(() => {
    const out = pick<ItemInput>(obj(v), {
      name: (x) => text(x, "اسم البند", 60)!,
      unit: (x) =>
        UNITS.includes(x as Unit)
          ? (x as Unit)
          : bad("الوحدة مش من الوحدات المسموحة"),
      labor: (x) => num(x, "المصنعية", 0, 1_000_000),
      waste: (x) => num(x, "الهالك", 0, 0.5),
      packSize: (x) =>
        x === null ? null : num(x, "الكمية في وحدة البيع", 0, 10_000, true),
      packName: (x) => text(x, "اسم وحدة البيع", 20, false),
      groupName: (x) => text(x, "المجموعة", 40)!,
    });
    return out;
  });

export type ProductInput = {
  name: string;
  supplierId: string;
  price: number;
  validDays: number;
  available: boolean;
};
/** اللي المورد نفسه يقدر يغيّره في منتجاته */
export type SupplierProductInput = Pick<
  ProductInput,
  "price" | "validDays" | "available"
>;
const PRICE_FIELDS = {
  price: (x: unknown) => num(x, "السعر", 0, 10_000_000, true),
  validDays: (x: unknown) => {
    const d = num(x, "مدة الصلاحية", 1, 365);
    return Number.isInteger(d)
      ? d
      : bad("مدة الصلاحية لازم تكون عدد أيام صحيح");
  },
  available: (x: unknown) =>
    typeof x === "boolean" ? x : bad("التوفر لازم يكون true أو false"),
};
export const parseProductPatch = (v: unknown): Result<Partial<ProductInput>> =>
  run(() =>
    pick<ProductInput>(obj(v), {
      name: (x) => text(x, "اسم المنتج", 80)!,
      supplierId: (x) => (isUuid(x) ? x.toLowerCase() : bad("المورد مش مظبوط")),
      ...PRICE_FIELDS,
    }),
  );
/** تعديل المورد لمنتج من منتجاته: السعر ومدة الصلاحية والتوفر بس */
export const parseSupplierProductPatch = (
  v: unknown,
): Result<Partial<SupplierProductInput>> =>
  run(() => {
    const o = obj(v);
    const extra = Object.keys(o).filter((k) => !(k in PRICE_FIELDS));
    if (extra.length) bad("المورد يقدر يغيّر السعر ومدة الصلاحية والتوفر بس");
    return pick<SupplierProductInput>(o, PRICE_FIELDS);
  });

// ---------- التعديلات ----------

/** الحساب ده مربوط بمورد تاني */
export class LoginTaken extends Error {
  constructor() {
    super("الحساب ده مربوط بمورد تاني");
    this.name = "LoginTaken";
  }
}
/** خطأ "القيمة موجودة قبل كده" من PostgreSQL (unique) */
const isUniqueViolation = (e: unknown) => {
  for (let x = e as { code?: string; cause?: unknown } | undefined; x; x = x.cause as typeof x)
    if (x.code === "23505") return true;
  return false;
};
const loginGuard = async <T>(fn: () => Promise<T>) => {
  try {
    return await fn();
  } catch (e) {
    if (isUniqueViolation(e)) throw new LoginTaken();
    throw e;
  }
};

/** مورد جديد. الكود بيتعمل لوحده (s6, s7, ...) */
export async function createSupplier(
  db: Db,
  input: Omit<SupplierInput, "login"> & { login?: string | null },
) {
  return loginGuard(() => db.transaction(async (tx) => {
    // قفل بسيط عشان موردين اتضافوا في نفس اللحظة مياخدوش نفس الكود
    await tx.execute(sql`lock table ${suppliers} in share row exclusive mode`);
    const codes = await tx.select({ code: suppliers.code }).from(suppliers);
    const next =
      Math.max(0, ...codes.map((c) => Number(c.code.replace(/^s/, "")) || 0)) +
      1;
    const [row] = await tx
      .insert(suppliers)
      .values({
        code: `s${next}`,
        name: input.name,
        area: input.area,
        phone: input.phone,
        login: input.login ?? null,
      })
      .returning();
    return row!;
  }));
}

export async function updateSupplier(
  db: Db,
  id: string,
  patch: Partial<SupplierInput>,
) {
  if (!isUuid(id)) return null;
  const [row] = await loginGuard(() =>
    db.update(suppliers).set(patch).where(eq(suppliers.id, id)).returning(),
  );
  return row ?? null;
}

export async function updateItem(
  db: Db,
  key: string,
  patch: Partial<ItemInput>,
) {
  const [row] = await db
    .update(catalogItems)
    .set(patch)
    .where(eq(catalogItems.key, key))
    .returning();
  return row ?? null;
}

/** المورد مش موجود */
export class UnknownSupplier extends Error {
  constructor() {
    super("المورد ده مش موجود");
    this.name = "UnknownSupplier";
  }
}

/**
 * تعديل منتج: اسمه أو مورده أو سعره.
 * السعر الجديد بيتسجل بتاريخ `on` (النهارده)، والقديم بيفضل في التاريخ.
 */
export async function updateProduct(
  db: Db,
  id: string,
  patch: Partial<ProductInput>,
  on: string = today(),
  source: "admin" | "supplier" = "admin",
) {
  if (!isUuid(id)) return null;
  return db.transaction(async (tx) => {
    const [product] = await tx
      .select()
      .from(products)
      .where(eq(products.id, id));
    if (!product) return null;
    if (patch.supplierId) {
      const [sup] = await tx
        .select({ id: suppliers.id })
        .from(suppliers)
        .where(eq(suppliers.id, patch.supplierId));
      if (!sup) throw new UnknownSupplier();
    }
    const fields = {
      ...(patch.name && { name: patch.name }),
      ...(patch.supplierId && { supplierId: patch.supplierId }),
      ...(patch.available !== undefined && { available: patch.available }),
    };
    if (Object.keys(fields).length)
      await tx.update(products).set(fields).where(eq(products.id, id));
    if (patch.price !== undefined || patch.validDays !== undefined) {
      // لو مفيش سعر جديد، بنعيد آخر سعر بمدة صلاحية جديدة
      const [last] = await tx
        .select()
        .from(prices)
        .where(eq(prices.productId, id))
        .orderBy(desc(prices.validFrom))
        .limit(1);
      const price = patch.price ?? last?.price;
      if (price === undefined) return null;
      const validDays = patch.validDays ?? last?.validDays ?? 30;
      await tx
        .insert(prices)
        .values({ productId: id, price, validFrom: on, validDays, source })
        .onConflictDoUpdate({
          target: [prices.productId, prices.validFrom],
          set: { price, validDays, source },
        });
    }
    return id;
  });
}

/** تاريخ أسعار منتج، الأحدث الأول */
export async function priceHistory(db: Db, productId: string) {
  if (!isUuid(productId)) return [];
  return db
    .select({
      price: prices.price,
      validFrom: prices.validFrom,
      validDays: prices.validDays,
      source: prices.source,
    })
    .from(prices)
    .where(eq(prices.productId, productId))
    .orderBy(desc(prices.validFrom));
}
