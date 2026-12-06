import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { demoProject, demoSpaces } from "@saqf/engine";
import {
  parseFlat,
  parseProject,
  parseProjectPatch,
  parseSpace,
  parseSpacePatch,
} from "../src/validate";

const withUuids = () => demoSpaces().map((s) => ({ ...s, id: randomUUID() }));
const err = (r: { ok: boolean; error?: string }) => (r.ok ? null : r.error);

describe("validation", () => {
  it("accepts the demo flat as is", () => {
    const input = { project: demoProject(), spaces: withUuids() };
    expect(parseFlat(input)).toEqual({ ok: true, value: input });
  });

  it("trims names and lower-cases ids", () => {
    const id = randomUUID().toUpperCase();
    const r = parseSpace({ ...demoSpaces()[0], id, name: "  الريسبشن  " });
    expect(r).toMatchObject({
      ok: true,
      value: { id: id.toLowerCase(), name: "الريسبشن" },
    });
  });

  it("fills sel and keep when missing", () => {
    const { sel: _s, keep: _k, ...rest } = demoSpaces()[0]!;
    expect(parseSpace({ ...rest, id: randomUUID() })).toMatchObject({
      ok: true,
      value: { sel: {}, keep: false },
    });
  });

  it.each([
    [{ height: 10 }, "ارتفاع السقف لازم يكون بين 2.4 و 4.5"],
    [{ height: "3" }, "ارتفاع السقف لازم يكون رقم"],
    [{ budget: 1.5 }, "الميزانية لازم يكون رقم صحيح"],
    [{ budget: -1 }, "الميزانية لازم يكون بين 0 و 100000000"],
    [{ status: "ruins" }, "حالة الشقة مش من القيم المسموحة"],
    [{ level: "gold" }, "مستوى التشطيب مش من القيم المسموحة"],
    [{ name: "   " }, "اسم الشقة فاضي"],
    [{ name: "x".repeat(41) }, "اسم الشقة أطول من 40 حرف"],
    [{ reserve: "yes" }, "الاحتياطي لازم يكون true أو false"],
  ])("rejects project %j", (change, message) => {
    expect(err(parseProject({ ...demoProject(), ...change }))).toBe(message);
  });

  it("rejects a project with missing fields", () => {
    const { budget: _b, ...rest } = demoProject();
    expect(err(parseProject(rest))).toBe("بيانات الشقة ناقصة: budget");
    expect(err(parseProject(null))).toBe("بيانات الشقة مش مظبوط");
  });

  it.each([
    [{ L: 0.5 }, "الطول لازم يكون بين 1 و 12"],
    [{ W: Number.NaN }, "العرض لازم يكون رقم"],
    [{ doors: 1.5 }, "عدد الأبواب لازم يكون رقم صحيح"],
    [{ windows: 4 }, "عدد الشبابيك لازم يكون بين 0 و 3"],
    [{ type: "garage" }, "نوع الحيز مش من القيم المسموحة"],
    [{ sel: { floorTile: "gold" } }, "مستوى floorTile مش من القيم المسموحة"],
    [{ sel: { jacuzzi: "lux" } }, "البند jacuzzi مش موجود"],
    [{ sel: [] }, "اختيارات الخامات مش مظبوط"],
    [{ id: "a1" }, "كود الحيز مش مظبوط"],
  ])("rejects space %j", (change, message) => {
    expect(
      err(parseSpace({ ...demoSpaces()[0], id: randomUUID(), ...change })),
    ).toBe(message);
  });

  it("rejects duplicate space ids and too many spaces", () => {
    const [a] = withUuids();
    expect(err(parseFlat({ project: demoProject(), spaces: [a, a] }))).toBe(
      "فيه حيزين بنفس الكود",
    );
    const many = Array.from({ length: 51 }, () => ({ ...a, id: randomUUID() }));
    expect(err(parseFlat({ project: demoProject(), spaces: many }))).toBe(
      "أقصى عدد أحياز 50",
    );
    expect(err(parseFlat({ project: demoProject(), spaces: "x" }))).toBe(
      "الأحياز لازم تكون لستة",
    );
  });

  it("patches accept only the given fields, and need at least one", () => {
    expect(parseProjectPatch({ budget: 300000 })).toEqual({
      ok: true,
      value: { budget: 300000 },
    });
    expect(parseSpacePatch({ keep: true, sel: { floorTile: "eco" } })).toEqual({
      ok: true,
      value: { keep: true, sel: { floorTile: "eco" } },
    });
    expect(err(parseProjectPatch({}))).toBe("مفيش حاجة تتعدّل");
    expect(err(parseSpacePatch({ unknown: 1 }))).toBe("مفيش حاجة تتعدّل");
    expect(err(parseSpacePatch({ L: 20 }))).toBe("الطول لازم يكون بين 1 و 12");
  });
});
