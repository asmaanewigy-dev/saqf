import { describe, expect, it } from "vitest";
import { DEMO_CATALOG, type Catalog } from "./catalog";
import { demoProject, demoSpaces } from "./demo";
import { DEFAULT_VALID_DAYS, isAvailable, priceAge, priceStatus, stalePrices, todayIso, unavailableChoices, validUntil } from "./freshness";

describe("price freshness", () => {
  it("formats today in local time", () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
  it("counts the age in days", () => {
    expect(priceAge({ date: "2026-11-03" }, "2026-12-06")).toBe(33);
    expect(priceAge({ date: "2026-12-06" }, "2026-12-06")).toBe(0);
    // سعر بتاريخ بعد النهارده (ساعة الجهاز متأخرة) مش بيبقى سالب
    expect(priceAge({ date: "2026-12-10" }, "2026-12-06")).toBe(0);
    // عبر نهاية سنة كبيسة وتغيير التوقيت الصيفي
    expect(priceAge({ date: "2028-02-28" }, "2028-03-01")).toBe(2);
  });
  it("knows the last valid day", () => {
    expect(validUntil({ date: "2026-11-03" })).toBe("2026-12-03");
    expect(validUntil({ date: "2026-12-20", validDays: 15 })).toBe("2027-01-04");
  });
  it("classifies prices", () => {
    const opt = { date: "2026-11-01", validDays: DEFAULT_VALID_DAYS };
    expect(priceStatus(opt, "2026-11-20")).toBe("fresh");
    expect(priceStatus(opt, "2026-11-26")).toBe("soon");
    expect(priceStatus(opt, "2026-12-01")).toBe("soon"); // آخر يوم لسه صالح
    expect(priceStatus(opt, "2026-12-02")).toBe("stale");
    expect(priceStatus({ date: "2026-11-01", validDays: 60 }, "2026-12-02")).toBe("fresh");
  });

  it("lists stale prices used in the flat, biggest first, once per product", () => {
    const spaces = demoSpaces();
    const project = demoProject();
    expect(stalePrices(spaces, project, "2026-11-10")).toEqual([]);

    const list = stalePrices(spaces, project, "2026-12-06");
    expect(list.length).toBeGreaterThan(0);
    const ids = list.map((x) => `${x.key}:${x.tier}`);
    expect(new Set(ids).size).toBe(ids.length);
    for (let i = 1; i < list.length; i++) expect(list[i - 1]!.material).toBeGreaterThanOrEqual(list[i]!.material);
    const paint = list.find((x) => x.key === "wallPaint")!;
    expect(paint.age).toBe(39);
    expect(paint.spaces.length).toBeGreaterThan(1);
  });

  it("an updated price is no longer stale", () => {
    const fresh: Catalog = structuredClone(DEMO_CATALOG);
    for (const item of Object.values(fresh)) for (const o of item.options) o.date = "2026-12-05";
    expect(stalePrices(demoSpaces(), demoProject(), "2026-12-06", fresh)).toEqual([]);
  });
});

describe("availability", () => {
  it("lists chosen products that are out of stock, and savings skip them", async () => {
    const { savings } = await import("./savings");
    const cat: Catalog = structuredClone(DEMO_CATALOG);
    const spaces = demoSpaces();
    const project = demoProject();
    expect(unavailableChoices(spaces, project, cat)).toEqual([]);

    // المنتج المتوسط بتاع الدهان (مختار في المستوى الافتراضي) خلص عند المورد
    cat.wallPaint.options.find((o) => o.tier === project.level)!.available = false;
    const list = unavailableChoices(spaces, project, cat);
    expect(list.map((x) => x.key)).toEqual(["wallPaint"]);
    expect(list[0]!.spaces.length).toBeGreaterThan(1);
    expect(list[0]!.spaceIds.length).toBe(list[0]!.spaces.length);

    // الاقتصادي مش متوفر: مفيش اقتراح بيه
    const eco: Catalog = structuredClone(DEMO_CATALOG);
    eco.wallPaint.options.find((o) => o.tier === "eco")!.available = false;
    const all = (c: Catalog) => savings(spaces, project, { catalog: c, limit: 100 });
    expect(all(DEMO_CATALOG).some((x) => x.key === "wallPaint" && x.to === "eco")).toBe(true);
    expect(all(eco).some((x) => x.key === "wallPaint" && x.to === "eco")).toBe(false);
    expect(isAvailable({})).toBe(true);
  });
});
