import { describe, expect, it } from "vitest";
import { DEMO_CATALOG_DATA, isCatalogData } from "./catalog";

describe("catalog data", () => {
  it("accepts the demo catalog", () => {
    expect(isCatalogData(DEMO_CATALOG_DATA)).toBe(true);
    expect(isCatalogData(JSON.parse(JSON.stringify(DEMO_CATALOG_DATA)))).toBe(true);
  });
  it("rejects broken data", () => {
    expect(isCatalogData(null)).toBe(false);
    expect(isCatalogData({ catalog: {}, suppliers: {} })).toBe(false);
    expect(isCatalogData({ catalog: DEMO_CATALOG_DATA.catalog })).toBe(false);
  });
});
