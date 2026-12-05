import { describe, expect, it } from "vitest";
import {
  applySaving, DEMO_CATALOG, demoProject, demoSpaces, itemsFor, optionFor, priceItem, savings, spaceTotal, totals,
  TIERS, type Catalog, type Project, type Space, type SpaceType,
} from "../src";

const TYPES: SpaceType[] = ["reception", "bedroom", "bath", "kitchen", "corridor", "balcony"];
const project = (over: Partial<Project> = {}): Project => ({ ...demoProject(), ...over });
const space = (over: Partial<Space>): Space => ({
  id: "x", type: "bedroom", name: "حيز", L: 4, W: 3, doors: 1, windows: 1, sel: {}, keep: false, ...over,
});

describe("edge cases", () => {
  // نفس حدود الإدخال في الـ prototype: الأبعاد من 1 لـ 12 م، الفتحات من 0 لـ 3، الارتفاع من 2.4 لـ 4.5 م
  const sizes = [1, 2.35, 12];
  const heights = [2.4, 4.5];

  it("never produces NaN, Infinity or negative amounts within the app's input limits", () => {
    for (const type of TYPES)
      for (const L of sizes)
        for (const W of sizes)
          for (const openings of [0, 3])
            for (const height of heights)
              for (const level of TIERS) {
                const sp = space({ type, L, W, doors: openings, windows: openings });
                const p = project({ height, level });
                for (const item of itemsFor(sp, p)) {
                  const priced = priceItem(sp, item, level);
                  for (const v of [priced.net, priced.purchase, priced.material, priced.labor, priced.total]) {
                    expect(Number.isFinite(v)).toBe(true);
                    expect(v).toBeGreaterThan(0);
                  }
                  expect(priced.purchase).toBeGreaterThanOrEqual(priced.net - 1e-9); // الشراء عمره ما يقل عن الصافي
                }
              }
  });

  it("costs more for a bigger room of the same type", () => {
    const p = project();
    for (const type of TYPES) {
      expect(spaceTotal(space({ type, L: 5, W: 4 }), p)).toBeGreaterThan(spaceTotal(space({ type, L: 3, W: 2 }), p));
    }
  });

  it("costs more at a higher finishing level", () => {
    for (const type of TYPES) {
      const sp = space({ type });
      const [eco, mid, lux] = TIERS.map((level) => spaceTotal(sp, project({ level })));
      expect(mid).toBeGreaterThan(eco!);
      expect(lux).toBeGreaterThan(mid!);
    }
  });

  it("buys whole cartons: the purchased area is always a multiple of the carton size", () => {
    for (const L of [1, 1.7, 3.33, 6.5, 12]) {
      const item = { key: "floorTile" as const, net: L * 2.9, basis: "" };
      const p = priceItem({ sel: {} }, item, "mid");
      expect(p.packs! * 1.44).toBeCloseTo(p.purchase, 9);
      expect(p.purchase).toBeGreaterThanOrEqual(item.net * 1.1 - 1e-9);
      expect(p.purchase - item.net * 1.1).toBeLessThan(1.44); // مش بيزود أكتر من كرتونة
    }
  });

  it("throws a clear error when the catalog has no product for a tier", () => {
    const broken: Catalog = { ...DEMO_CATALOG, toilet: { ...DEMO_CATALOG.toilet, options: [] } };
    expect(() => optionFor({ sel: {} }, "toilet", "mid", broken)).toThrow("toilet");
  });

  it("returns no savings when the limit is zero", () => {
    expect(savings(demoSpaces(), demoProject(), { limit: 0 })).toEqual([]);
  });

  it("leaves rooms unchanged when applying a saving to a room that no longer exists", () => {
    const spaces = demoSpaces();
    expect(applySaving(spaces, { spaceId: "deleted", key: "floorTile", to: "eco" })).toEqual(spaces);
  });

  it("does not change the total for quotes that are still waiting", () => {
    const spaces = demoSpaces();
    const p = demoProject();
    expect(totals(spaces, p, { s1: { status: "wait" }, s2: { status: "wait" } }).total).toBeCloseTo(totals(spaces, p).total);
  });

  it("handles a flat with only a balcony (no plaster, no supplier s5)", () => {
    const t = totals([space({ type: "balcony", L: 3, W: 1.2, windows: 0 })], project());
    expect(Object.keys(t.bySup).sort()).toEqual(["s1", "s3"]);
  });
});
