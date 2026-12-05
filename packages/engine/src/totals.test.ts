import { describe, expect, it } from "vitest";
import { spaceLines, spaceTotal, totals, usableBudget, type Quotes } from "./totals";
import type { Project, Space } from "./types";

const project: Project = {
  name: "شقة",
  floor: "",
  height: 3,
  status: "plastered",
  level: "eco",
  budget: 250000,
  reserve: true,
};

const balcony: Space = { id: "b", type: "balcony", name: "البلكونة", L: 3, W: 1.2, doors: 1, windows: 0, sel: {}, keep: false };
const bedroom: Space = { id: "r", type: "bedroom", name: "غرفة", L: 4, W: 3.5, doors: 1, windows: 1, sel: {}, keep: false };

describe("spaceLines / spaceTotal", () => {
  it("prices a balcony by hand", () => {
    // بلكونة 3.6 م² اقتصادي:
    // أرضيات: 3.6 × 1.1 = 3.96 ← 3 كراتين = 4.32 م² × 380 = 1641.6، مصنعية 3.6 × 120 = 432
    // كهرباء: 2 نقطة × 380 = 760، مصنعية 2 × 150 = 300
    const lines = spaceLines(balcony, project);
    expect(lines.map((l) => l.key)).toEqual(["floorTile", "elecPoint"]);
    expect(spaceTotal(balcony, project)).toBeCloseTo(1641.6 + 432 + 760 + 300);
  });

  it("uses the project's finishing level", () => {
    expect(spaceTotal(balcony, { ...project, level: "lux" })).toBeGreaterThan(spaceTotal(balcony, project));
  });
});

describe("totals", () => {
  it("sums materials and labour and adds 2% transport on materials", () => {
    const t = totals([balcony, bedroom], project);
    const lines = [...spaceLines(balcony, project), ...spaceLines(bedroom, project)];
    const material = lines.reduce((s, l) => s + l.material, 0);
    const labor = lines.reduce((s, l) => s + l.labor, 0);
    expect(t.material).toBeCloseTo(material);
    expect(t.labor).toBeCloseTo(labor);
    expect(t.transport).toBeCloseTo(material * 0.02);
    expect(t.quoteAdj).toBe(0);
    expect(t.total).toBeCloseTo(material * 1.02 + labor);
  });

  it("groups materials by supplier", () => {
    // البلكونة: أرضيات من s1 وكهرباء من s3
    const t = totals([balcony], project);
    expect(Object.keys(t.bySup).sort()).toEqual(["s1", "s3"]);
    expect(t.bySup.s1).toEqual({ items: 1, material: expect.closeTo(1641.6) });
    expect(t.bySup.s3).toEqual({ items: 1, material: 760 });
  });

  it("applies the difference of confirmed quotes only", () => {
    const quotes: Quotes = {
      s1: { status: "ok", est: 1641.6, offer: 1500, days: 7 },
      s3: { status: "wait" },
      s9: { status: "ok", est: 100, offer: 50, days: 3 }, // مورد مش في المقايسة
    };
    const base = totals([balcony], project);
    const t = totals([balcony], project, quotes);
    expect(t.quoteAdj).toBeCloseTo(1500 - 1641.6);
    expect(t.total).toBeCloseTo(base.total + t.quoteAdj);
  });

  it("is zero for an empty flat", () => {
    expect(totals([], project).total).toBe(0);
  });
});

describe("usableBudget", () => {
  it("keeps 5% aside when the reserve is on", () => {
    expect(usableBudget({ budget: 250000, reserve: true })).toBeCloseTo(237500);
    expect(usableBudget({ budget: 250000, reserve: false })).toBe(250000);
  });
});
