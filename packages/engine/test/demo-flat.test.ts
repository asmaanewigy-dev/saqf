import { describe, expect, it } from "vitest";
import { applySaving, demoProject, demoSpaces, savings, spaceTotal, totals, usableBudget } from "../src";
import { prototypeSeed } from "./prototype";

/*
 * أرقام الشقة التجريبية (شقة سموحة) متثبتة هنا.
 * لو رقم منهم اتغير، يبقى فيه حسبة اتغيرت: اتأكدي إن ده مقصود قبل ما تحدّثي الرقم.
 */

const project = demoProject();
const spaces = demoSpaces();
const round = (x: number) => Math.round(x);

describe("demo flat", () => {
  it("is the same flat as the prototype's demo", () => {
    const S = prototypeSeed();
    // الدور ونوع المشروع اتضافوا بعد الـ prototype (تاسك #31)
    expect(spaces).toEqual(S.spaces.map((sp) => ({ ...sp, storey: 0 })));
    const { started: _started, ...rest } = { started: false, ...S.project };
    expect(project).toEqual({ ...rest, kind: "flat", extras: [] });
  });

  it("returns a fresh copy every time", () => {
    const a = demoSpaces();
    a[0]!.sel.floorTile = "eco";
    expect(demoSpaces()[0]!.sel).toEqual({});
  });

  it("costs 261,961 EGP in total", () => {
    const t = totals(spaces, project);
    expect(round(t.material)).toBe(195_976);
    expect(round(t.labor)).toBe(62_065);
    expect(round(t.transport)).toBe(3_920);
    expect(round(t.total)).toBe(261_961);
  });

  it("costs this much per room", () => {
    expect(Object.fromEntries(spaces.map((s) => [s.name, round(spaceTotal(s, project))]))).toEqual({
      "الريسبشن": 70_203,
      "غرفة النوم الرئيسية": 39_801,
      "غرفة الأطفال": 34_228,
      "الحمام": 52_610,
      "المطبخ": 35_055,
      "الطرقة": 21_615,
      "البلكونة": 4_530,
    });
  });

  it("is 24,461 EGP over a 250,000 budget with the 5% reserve", () => {
    expect(usableBudget(project)).toBe(237_500);
    expect(round(totals(spaces, project).total - usableBudget(project))).toBe(24_461);
  });

  it("suggests cheaper floors first and never the protected bath or kitchen", () => {
    const list = savings(spaces, project);
    expect(list.map((s) => [s.spaceName, s.key, round(s.save)])).toEqual([
      ["الريسبشن", "floorTile", 7_949],
      ["غرفة النوم الرئيسية", "floorTile", 3_802],
      ["غرفة الأطفال", "floorTile", 3_110],
      ["الريسبشن", "wallPaint", 3_026],
      ["الريسبشن", "plaster", 2_244],
    ]);
  });

  it("gets under the ceiling by applying the suggested savings one by one", () => {
    let current = spaces;
    let steps = 0;
    while (totals(current, project).total > usableBudget(project)) {
      const [top] = savings(current, project, { limit: 1 });
      if (!top) break;
      current = applySaving(current, top);
      steps++;
    }
    expect(totals(current, project).total).toBeLessThanOrEqual(usableBudget(project));
    expect(steps).toBeGreaterThan(0);
  });
});
