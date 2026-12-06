import { describe, expect, it } from "vitest";
import { demoProject, demoSpaces } from "./demo";
import { supplierRequests } from "./quotes";
import { totals } from "./totals";

describe("supplier requests", () => {
  const spaces = demoSpaces();
  const project = demoProject();
  const reqs = supplierRequests(spaces, project);
  const t = totals(spaces, project);

  it("splits the flat by supplier with the same estimate as the totals", () => {
    expect(Object.keys(reqs).sort()).toEqual(Object.keys(t.bySup).sort());
    for (const [sup, r] of Object.entries(reqs)) expect(r.est).toBeCloseTo(t.bySup[sup]!.material, 6);
  });

  it("merges the same product across spaces into one line", () => {
    const paint = reqs.s4!.lines.filter((l) => l.key === "wallPaint");
    expect(paint.length).toBe(1);
    const rooms = spaces.filter((s) => s.type !== "bath" && s.type !== "balcony").length;
    expect(rooms).toBeGreaterThan(1);
    for (const r of Object.values(reqs)) {
      const ids = r.lines.map((l) => `${l.key}:${l.tier}`);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("only sends items and quantities (no prices, no user data)", () => {
    const line = reqs.s1!.lines.find((l) => l.key === "floorTile")!;
    expect(Object.keys(line).sort()).toEqual(["item", "key", "packName", "packs", "product", "quantity", "tier", "unit"]);
    expect(line.packName).toBe("كرتونة");
    expect(line.packs).toBeGreaterThan(0);
    // كمية الشراء = عدد الكراتين × مساحة الكرتونة
    expect(line.quantity).toBeCloseTo(line.packs! * 1.44, 6);
  });

  it("is empty for an empty flat", () => {
    expect(supplierRequests([], project)).toEqual({});
  });
});
