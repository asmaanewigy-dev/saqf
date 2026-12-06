import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoProject, demoSpaces, savings } from "@saqf/engine";
import {
  adminCatalog,
  createSupplier,
  loadCatalog,
  LoginTaken,
  parseSupplier,
  parseSupplierProductPatch,
  priceHistory,
  seedCatalog,
  supplierForUser,
  supplierProducts,
  updateSupplier,
  updateSupplierProduct,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe("supplier validation", () => {
  it("normalizes the supplier login", () => {
    expect(parseSupplier({ login: "٠١٠٠٠٠٠٠٠٠١" }, true)).toEqual({
      ok: true,
      value: { login: "+201000000001" },
    });
    expect(parseSupplier({ login: " Shop@Mail.com " }, true)).toEqual({
      ok: true,
      value: { login: "shop@mail.com" },
    });
    expect(parseSupplier({ login: "" }, true)).toEqual({
      ok: true,
      value: { login: null },
    });
    expect(err(parseSupplier({ login: "123" }, true))).toBe(
      "حساب المورد لازم يكون إيميل أو رقم موبايل مصري",
    );
  });

  it("lets a supplier change price, validity and availability only", () => {
    expect(
      parseSupplierProductPatch({ price: 99, validDays: 14, available: false }),
    ).toEqual({
      ok: true,
      value: { price: 99, validDays: 14, available: false },
    });
    expect(err(parseSupplierProductPatch({ name: "x" }))).toBe(
      "المورد يقدر يغيّر السعر ومدة الصلاحية والتوفر بس",
    );
    expect(err(parseSupplierProductPatch({ available: "no" }))).toBe(
      "التوفر لازم يكون true أو false",
    );
    expect(err(parseSupplierProductPatch({}))).toBe("مفيش حاجة تتعدّل");
  });
});

describe.skipIf(!TEST_URL)("supplier accounts", () => {
  let db: Db;
  let close: () => Promise<void>;
  beforeAll(async () => {
    ({ db, close } = await freshDb());
    await seedCatalog(db);
  });
  afterAll(() => close());

  const s1 = async () =>
    (await adminCatalog(db, "2026-12-01")).suppliers.find(
      (s) => s.code === "s1",
    )!;

  it("links an account to one supplier only", async () => {
    const sup = await s1();
    await updateSupplier(db, sup.id, { login: "+201000000001" });
    expect(
      await supplierForUser(db, { email: null, phone: "+201000000001" }),
    ).toMatchObject({ code: "s1" });
    expect(
      await supplierForUser(db, { email: "x@y.com", phone: null }),
    ).toBeNull();
    expect(await supplierForUser(db, { email: null, phone: null })).toBeNull();

    // نفس الحساب لمورد تاني: مرفوض
    await expect(
      createSupplier(db, {
        name: "تاني",
        area: "المنشية",
        phone: null,
        login: "+201000000001",
      }),
    ).rejects.toBeInstanceOf(LoginTaken);
    const other = (await adminCatalog(db, "2026-12-01")).suppliers.find(
      (s) => s.code === "s2",
    )!;
    await expect(
      updateSupplier(db, other.id, { login: "+201000000001" }),
    ).rejects.toBeInstanceOf(LoginTaken);
  });

  it("lists only the supplier's products with current prices", async () => {
    const sup = await s1();
    const list = await supplierProducts(db, sup.id, "2026-12-01");
    expect(list.length).toBe(sup.productCount);
    expect(list.every((p) => p.price !== null && p.available)).toBe(true);
    expect(list[0]).toMatchObject({ itemKey: "floorTile", tier: "eco" });
    expect(list[1]).toMatchObject({ itemKey: "floorTile", tier: "mid" });
  });

  it("updates its own products and marks the price as the supplier's", async () => {
    const sup = await s1();
    const [floorEco] = await supplierProducts(db, sup.id, "2026-12-01");
    expect(
      await updateSupplierProduct(
        db,
        sup.id,
        floorEco!.id,
        { price: 400, available: false },
        "2026-12-06",
      ),
    ).toBe(floorEco!.id);
    expect((await priceHistory(db, floorEco!.id))[0]).toEqual({
      price: 400,
      validFrom: "2026-12-06",
      validDays: 30,
      source: "supplier",
    });

    // المستخدمين بيشوفوا السعر الجديد، والمنتج مش متوفر، والتوفير مش بيقترحه
    const { catalog } = await loadCatalog(db, "2026-12-06");
    expect(catalog.floorTile.options[0]).toMatchObject({
      price: 400,
      available: false,
    });
    expect(catalog.floorTile.options[1]!.available).toBeUndefined();
    const project = { ...demoProject(), level: "mid" as const };
    expect(
      savings(demoSpaces(), project, { catalog, limit: 100 }).some(
        (s) => s.key === "floorTile" && s.to === "eco",
      ),
    ).toBe(false);
  });

  it("cannot touch another supplier's products", async () => {
    const sup = await s1();
    const { items } = await adminCatalog(db, "2026-12-01");
    const paint = items.find((i) => i.key === "wallPaint")!.products[0]!;
    expect(
      await updateSupplierProduct(db, sup.id, paint.id, { price: 1 }),
    ).toBeNull();
    expect(
      await updateSupplierProduct(db, sup.id, "not-a-uuid", { price: 1 }),
    ).toBeNull();
    expect((await priceHistory(db, paint.id)).length).toBe(1);
  });
});
