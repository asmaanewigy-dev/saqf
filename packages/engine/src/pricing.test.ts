import { describe, expect, it } from "vitest";
import { DEMO_CATALOG } from "./catalog";
import type { Item } from "./items";
import { ceilSafe, optionFor, priceItem } from "./pricing";

const noSel = { sel: {} };

describe("optionFor", () => {
  it("uses the project's default level when nothing was chosen", () => {
    expect(optionFor(noSel, "floorTile", "mid").name).toBe("بورسلين 60×120 لامع");
  });

  it("uses the room's own choice over the default level", () => {
    expect(optionFor({ sel: { floorTile: "lux" } }, "floorTile", "eco").tier).toBe("lux");
  });
});

describe("priceItem", () => {
  it("adds waste and rounds up to whole cartons for tiles", () => {
    // أرضيات 14 م² متوسط: 14 × 1.1 = 15.4 ← 11 كرتونة × 1.44 = 15.84 م²
    const item: Item = { key: "floorTile", net: 14, basis: "" };
    const p = priceItem(noSel, item, "mid");
    expect(p.packs).toBe(11);
    expect(p.purchase).toBeCloseTo(15.84);
    expect(p.material).toBeCloseTo(15.84 * 620);
    expect(p.labor).toBeCloseTo(14 * 120); // المصنعية على الصافي مش على الشراء
    expect(p.total).toBeCloseTo(p.material + p.labor);
  });

  it("adds waste without cartons for skirting", () => {
    // وزرة 14.1 م ط، هالك 5٪
    const p = priceItem(noSel, { key: "skirting", net: 14.1, basis: "" }, "eco");
    expect(p.packs).toBeNull();
    expect(p.purchase).toBeCloseTo(14.805);
    expect(p.material).toBeCloseTo(14.805 * 55);
  });

  it("prices paint on the net area with no waste", () => {
    const p = priceItem(noSel, { key: "wallPaint", net: 41.31, basis: "" }, "mid");
    expect(p.purchase).toBeCloseTo(41.31);
    expect(p.total).toBeCloseTo(41.31 * (135 + 45));
  });

  it("buys whole units for points and fixtures", () => {
    const p = priceItem(noSel, { key: "toilet", net: 1, basis: "" }, "lux");
    expect(p.purchase).toBe(1);
    expect(p.total).toBe(16000 + 400);
  });

  it("prices a different tier for comparison without changing the choice", () => {
    const item: Item = { key: "floorTile", net: 14, basis: "" };
    const chosen = { sel: { floorTile: "lux" as const } };
    expect(priceItem(chosen, item, "mid").opt.tier).toBe("lux");
    expect(priceItem(chosen, item, "mid", { tier: "eco" }).opt.tier).toBe("eco");
  });

  it("does not buy an extra carton because of floating point noise", () => {
    // 12.96 م² = 9 كراتين بالظبط؛ من غير هالك نختبر التقريب لوحده
    const catalog = { ...DEMO_CATALOG, floorTile: { ...DEMO_CATALOG.floorTile, waste: 0 } };
    const p = priceItem(noSel, { key: "floorTile", net: 0.1 * 129.6, basis: "" }, "eco", { catalog });
    expect(p.packs).toBe(9);
  });
});

describe("ceilSafe", () => {
  it("ignores tiny floating point errors", () => {
    expect(ceilSafe(9.000000000002)).toBe(9);
    expect(ceilSafe(9.01)).toBe(10);
  });
});

describe("DEMO_CATALOG", () => {
  it("has one product per tier for every item", () => {
    for (const item of Object.values(DEMO_CATALOG)) {
      expect(item.options.map((o) => o.tier)).toEqual(["eco", "mid", "lux"]);
    }
  });
});
