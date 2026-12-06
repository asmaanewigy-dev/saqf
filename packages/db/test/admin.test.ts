import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_CATALOG, demoProject, demoSpaces, totals } from "@saqf/engine";
import {
  adminCatalog,
  createSupplier,
  loadCatalog,
  parseItemPatch,
  parseProductPatch,
  parseSupplier,
  priceHistory,
  seedCatalog,
  UnknownSupplier,
  updateItem,
  updateProduct,
  updateSupplier,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe("admin validation", () => {
  it("checks suppliers", () => {
    expect(parseSupplier({ name: " مورد ", area: "سموحة", phone: "" })).toEqual(
      {
        ok: true,
        value: { name: "مورد", area: "سموحة", phone: null },
      },
    );
    expect(err(parseSupplier({ name: "مورد" }))).toBe(
      "لازم اسم المورد والمنطقة",
    );
    expect(parseSupplier({ phone: "0123" }, true)).toEqual({
      ok: true,
      value: { phone: "0123" },
    });
  });

  it("checks items", () => {
    expect(parseItemPatch({ waste: 0.12, packSize: null, unit: "م²" })).toEqual(
      {
        ok: true,
        value: { waste: 0.12, packSize: null, unit: "م²" },
      },
    );
    expect(err(parseItemPatch({ waste: 0.9 }))).toBe(
      "الهالك لازم يكون 0.5 أو أقل",
    );
    expect(err(parseItemPatch({ unit: "كيلو" }))).toBe(
      "الوحدة مش من الوحدات المسموحة",
    );
    expect(err(parseItemPatch({ packSize: 0 }))).toBe(
      "الكمية في وحدة البيع لازم يكون أكبر من 0",
    );
    expect(err(parseItemPatch({ labor: -5 }))).toBe(
      "المصنعية لازم يكون على الأقل 0",
    );
    expect(err(parseItemPatch({}))).toBe("مفيش حاجة تتعدّل");
  });

  it("checks products", () => {
    expect(err(parseProductPatch({ price: 0 }))).toBe(
      "السعر لازم يكون أكبر من 0",
    );
    expect(err(parseProductPatch({ supplierId: "s1" }))).toBe(
      "المورد مش مظبوط",
    );
    expect(err(parseProductPatch({ validDays: 2.5 }))).toBe(
      "مدة الصلاحية لازم تكون عدد أيام صحيح",
    );
    expect(parseProductPatch({ price: 650 })).toEqual({
      ok: true,
      value: { price: 650 },
    });
  });
});

describe.skipIf(!TEST_URL)("admin catalog", () => {
  let db: Db;
  let close: () => Promise<void>;
  beforeAll(async () => {
    ({ db, close } = await freshDb());
    await seedCatalog(db);
  });
  afterAll(() => close());

  it("shows every item with its three products and current prices", async () => {
    const { items, suppliers } = await adminCatalog(db, "2026-12-01");
    expect(items.map((i) => i.key)).toEqual(Object.keys(DEMO_CATALOG));
    const floor = items.find((i) => i.key === "floorTile")!;
    expect(floor.products.map((p) => [p.tier, p.price])).toEqual([
      ["eco", 380],
      ["mid", 620],
      ["lux", 1250],
    ]);
    expect(floor.waste).toBe(0.1);
    expect(
      suppliers.find((s) => s.code === "s1")!.productCount,
    ).toBeGreaterThan(0);
  });

  it("a new price is added on its day and the old one is kept", async () => {
    const { items } = await adminCatalog(db, "2026-12-01");
    const mid = items
      .find((i) => i.key === "floorTile")!
      .products.find((p) => p.tier === "mid")!;
    await updateProduct(db, mid.id, { price: 700 }, "2026-12-10");
    // نفس اليوم: بيتعدّل مش بيتكرر
    await updateProduct(
      db,
      mid.id,
      { price: 690, validDays: 14 },
      "2026-12-10",
    );

    expect(await priceHistory(db, mid.id)).toEqual([
      { price: 690, validFrom: "2026-12-10", validDays: 14, source: "admin" },
      { price: 620, validFrom: "2026-11-03", validDays: 30, source: "seed" },
    ]);
    // المستخدمين بيشوفوا السعر الجديد من يومه، والحساب بيتغير
    const before = await loadCatalog(db, "2026-12-09");
    const after = await loadCatalog(db, "2026-12-10");
    expect(after.catalog.floorTile.options[1]!.price).toBe(690);
    expect(
      totals(demoSpaces(), demoProject(), {}, after.catalog).total,
    ).toBeGreaterThan(
      totals(demoSpaces(), demoProject(), {}, before.catalog).total,
    );
  });

  it("only extends validity when no new price is given", async () => {
    const { items } = await adminCatalog(db, "2026-12-01");
    const eco = items.find((i) => i.key === "plaster")!.products[0]!;
    await updateProduct(db, eco.id, { validDays: 60 }, "2026-12-11");
    expect((await priceHistory(db, eco.id))[0]).toEqual({
      price: 95,
      validFrom: "2026-12-11",
      validDays: 60,
      source: "admin",
    });
  });

  it("adds and edits suppliers, and moves a product to another supplier", async () => {
    const s = await createSupplier(db, {
      name: "مورد جديد",
      area: "العجمي",
      phone: null,
    });
    expect(s.code).toBe("s6");
    expect(
      (await createSupplier(db, { name: "تاني", area: "المنشية", phone: null }))
        .code,
    ).toBe("s7");
    const edited = await updateSupplier(db, s.id, { phone: "01000000000" });
    expect(edited?.phone).toBe("01000000000");

    const { items } = await adminCatalog(db, "2026-12-01");
    const p = items.find((i) => i.key === "wallPaint")!.products[0]!;
    await updateProduct(db, p.id, { supplierId: s.id, name: "دهان جديد" });
    const { catalog, suppliers } = await loadCatalog(db, "2026-12-01");
    expect(catalog.wallPaint.options[0]).toMatchObject({
      sup: "s6",
      name: "دهان جديد",
    });
    expect(suppliers.s6).toEqual({ name: "مورد جديد", area: "العجمي" });

    await expect(
      updateProduct(db, p.id, {
        supplierId: "00000000-0000-4000-8000-000000000000",
      }),
    ).rejects.toBeInstanceOf(UnknownSupplier);
  });

  it("edits item settings that change quantities", async () => {
    const before = await loadCatalog(db, "2026-12-01");
    await updateItem(db, "floorTile", {
      waste: 0.15,
      packSize: 1.2,
      packName: "كرتونة",
    });
    const after = await loadCatalog(db, "2026-12-01");
    expect(after.catalog.floorTile).toMatchObject({ waste: 0.15, pack: 1.2 });
    expect(
      totals(demoSpaces(), demoProject(), {}, after.catalog).total,
    ).not.toBe(totals(demoSpaces(), demoProject(), {}, before.catalog).total);
    // شيل وحدة البيع خالص
    await updateItem(db, "floorTile", { packSize: null, packName: null });
    const none = await loadCatalog(db, "2026-12-01");
    expect(none.catalog.floorTile.pack).toBeUndefined();
  });

  it("returns null for things that do not exist", async () => {
    expect(await updateItem(db, "jacuzzi", { name: "x" })).toBeNull();
    expect(await updateSupplier(db, "nope", { name: "x" })).toBeNull();
    expect(
      await updateProduct(db, "00000000-0000-4000-8000-000000000000", {
        name: "x",
      }),
    ).toBeNull();
  });
});
