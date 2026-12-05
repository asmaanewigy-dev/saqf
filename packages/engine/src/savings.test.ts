import { describe, expect, it } from "vitest";
import { applySaving, savings } from "./savings";
import { spaceLines, totals } from "./totals";
import type { Project, Space } from "./types";

const project: Project = { name: "شقة", floor: "", height: 3, status: "brick", level: "mid", budget: 250000, reserve: true };

const room = (over: Partial<Space>): Space => ({
  id: "r", type: "bedroom", name: "غرفة", L: 4, W: 3.5, doors: 1, windows: 1, sel: {}, keep: false, ...over,
});

const reception = room({ id: "a", type: "reception", name: "الريسبشن", L: 6.5, W: 4.5, windows: 2 });
const bath = room({ id: "b", type: "bath", name: "الحمام", L: 2.4, W: 1.8, keep: true });
const bedroom = room({ id: "c", name: "غرفة النوم" });

describe("savings", () => {
  it("suggests one tier lower, biggest saving first", () => {
    const list = savings([reception, bedroom], project);
    expect(list).toHaveLength(5);
    for (const s of list) {
      expect(s.fromTier).toBe("mid");
      expect(s.to).toBe("eco");
      expect(s.save).toBeGreaterThan(0);
    }
    for (let i = 1; i < list.length; i++) expect(list[i - 1]!.save).toBeGreaterThanOrEqual(list[i]!.save);
  });

  it("calculates the saving as the difference in total cost", () => {
    const [top] = savings([reception], project, { limit: 1 });
    const before = spaceLines(reception, project).find((l) => l.key === top!.key)!.total;
    const after = spaceLines(applySaving([reception], top!)[0]!, project).find((l) => l.key === top!.key)!.total;
    expect(top!.save).toBeCloseTo(before - after);
  });

  it("never touches protected rooms", () => {
    const list = savings([reception, bath, bedroom], project, { limit: 100 });
    expect(list.some((s) => s.spaceId === bath.id)).toBe(false);
  });

  it("returns nothing when everything is already economy", () => {
    expect(savings([reception, bedroom], { ...project, level: "eco" })).toEqual([]);
  });

  it("returns nothing when every room is protected", () => {
    expect(savings([{ ...reception, keep: true }], project)).toEqual([]);
  });

  it("steps down from luxury to mid, not straight to economy", () => {
    const list = savings([bedroom], { ...project, level: "lux" }, { limit: 100 });
    expect(list.every((s) => s.fromTier === "lux" && s.to === "mid")).toBe(true);
  });

  it("respects a room's own choice", () => {
    const chosen = room({ id: "c", sel: { floorTile: "lux" } });
    const floor = savings([chosen], project, { limit: 100 }).find((s) => s.key === "floorTile");
    expect(floor?.fromTier).toBe("lux");
    expect(floor?.to).toBe("mid");
  });
});

describe("applySaving", () => {
  it("lowers the project total by the saving without mutating the input", () => {
    const spaces = [reception, bedroom];
    const [top] = savings(spaces, project, { limit: 1 });
    const next = applySaving(spaces, top!);
    expect(totals(spaces, project).total - totals(next, project).total).toBeCloseTo(top!.save * 1.02, 0);
    expect(spaces[0]!.sel).toEqual({}); // الأصل ما اتغيرش
    expect(next.find((s) => s.id === top!.spaceId)!.sel[top!.key]).toBe(top!.to);
  });
});
