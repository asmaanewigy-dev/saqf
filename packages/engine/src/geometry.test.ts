import { describe, expect, it } from "vitest";
import { geometry, OPENINGS } from "./geometry";
import type { Space } from "./types";

const space = (over: Partial<Space>): Space => ({
  id: "x",
  type: "bedroom",
  name: "حيز",
  L: 4,
  W: 3,
  doors: 1,
  windows: 1,
  sel: {},
  keep: false,
  ...over,
});

describe("geometry", () => {
  it("calculates the reception of the demo flat like the prototype", () => {
    // ريسبشن 6.5 × 4.5، باب واحد، شباكين، ارتفاع 3 م
    const g = geometry(space({ type: "reception", L: 6.5, W: 4.5, doors: 1, windows: 2 }), 3);
    expect(g.H).toBe(3);
    expect(g.A).toBeCloseTo(29.25);
    expect(g.P).toBeCloseTo(22);
    expect(g.doorA).toBeCloseTo(1.89);
    expect(g.winA).toBeCloseTo(3.6);
    expect(g.wallsNet).toBeCloseTo(60.51); // 22 × 3 − 1.89 − 3.6
  });

  it("uses the small 60×60 window for bathrooms", () => {
    // حمام 2.4 × 1.8، باب وشباك
    const g = geometry(space({ type: "bath", L: 2.4, W: 1.8, doors: 1, windows: 1 }), 3);
    expect(g.A).toBeCloseTo(4.32);
    expect(g.P).toBeCloseTo(8.4);
    expect(g.winA).toBeCloseTo(0.36);
    expect(g.wallsNet).toBeCloseTo(22.95); // 8.4 × 3 − 1.89 − 0.36
  });

  it("deducts nothing when there are no doors or windows", () => {
    // طرقة 4 × 1.2 من غير فتحات
    const g = geometry(space({ type: "corridor", L: 4, W: 1.2, doors: 0, windows: 0 }), 3);
    expect(g.doorA).toBe(0);
    expect(g.winA).toBe(0);
    expect(g.wallsNet).toBeCloseTo(31.2); // 10.4 × 3
  });

  it("never returns negative net wall area", () => {
    // حيز صغير جدًا بفتحات أكتر من حوائطه
    const g = geometry(space({ L: 1, W: 1, doors: 3, windows: 3 }), 2.4);
    expect(g.wallsNet).toBe(0);
  });

  it("scales net walls with ceiling height", () => {
    const s = space({ L: 4, W: 3, doors: 1, windows: 1 });
    const low = geometry(s, 2.8);
    const high = geometry(s, 3.2);
    expect(high.wallsNet - low.wallsNet).toBeCloseTo(14 * 0.4); // المحيط × فرق الارتفاع
  });

  it("documents the opening sizes used in deductions", () => {
    expect(OPENINGS.door.width * OPENINGS.door.height).toBeCloseTo(1.89);
    expect(OPENINGS.window.width * OPENINGS.window.height).toBeCloseTo(1.8);
    expect(OPENINGS.bathWindow.width * OPENINGS.bathWindow.height).toBeCloseTo(0.36);
  });
});
