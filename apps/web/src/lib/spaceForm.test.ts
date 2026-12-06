import { describe, expect, it } from "vitest";
import { canStep, changeType, fieldLabel, nameError, newSpaceForm, newSpaceId, stepField, toSpace } from "./spaceForm";
import { groupSpaces, typesFor } from "./spaceTypes";

describe("space form", () => {
  it("starts as a bedroom with sensible defaults", () => {
    expect(newSpaceForm()).toEqual({ type: "bedroom", name: "غرفة نوم", L: 3.6, W: 3.2, doors: 1, windows: 1 });
  });

  it("switches name and sizes with the type when the name was not edited", () => {
    const f = changeType(newSpaceForm(), "bath");
    expect(f).toMatchObject({ type: "bath", name: "حمام", L: 2.2, W: 1.6 });
  });

  it("keeps a name the user typed when switching type", () => {
    const f = changeType({ ...newSpaceForm(), name: "أوضة ماما" }, "reception");
    expect(f.name).toBe("أوضة ماما");
    expect(f.type).toBe("reception");
  });

  it("steps lengths by 10 cm without floating point noise", () => {
    let f = newSpaceForm();
    for (let i = 0; i < 3; i++) f = stepField(f, "L", 1);
    expect(f.L).toBe(3.9);
  });

  it("keeps values within limits", () => {
    let f = { ...newSpaceForm(), L: 11.95, doors: 3, windows: 0, W: 1 };
    f = stepField(f, "L", 1);
    expect(f.L).toBe(12);
    expect(stepField(f, "doors", 1).doors).toBe(3);
    expect(stepField(f, "windows", -1).windows).toBe(0);
    expect(stepField(f, "W", -1).W).toBe(1);
    expect(canStep(f, "L", 1)).toBe(false);
    expect(canStep(f, "doors", 1)).toBe(false);
    expect(canStep(f, "windows", -1)).toBe(false);
    expect(canStep(f, "windows", 1)).toBe(true);
  });

  it("requires a name", () => {
    expect(nameError({ ...newSpaceForm(), name: "   " })).toBe("اكتب اسم للحيز");
    expect(nameError(newSpaceForm())).toBeNull();
  });

  it("builds a space with a trimmed name and no choices yet", () => {
    expect(toSpace({ ...newSpaceForm(), name: "  غرفة الضيوف " }, "id1")).toEqual({
      id: "id1", type: "bedroom", name: "غرفة الضيوف", L: 3.6, W: 3.2, doors: 1, windows: 1, sel: {}, keep: false, storey: 0,
    });
    expect(toSpace({ ...newSpaceForm("stairs"), storey: 1 }, "id2").storey).toBe(1);
  });

  it("uses each type's own limits and labels (#31)", () => {
    expect(fieldLabel("facade", "W")).toBe("ارتفاع الواجهة");
    expect(fieldLabel("bedroom", "W")).toBe("العرض");
    // الواجهة بتزيد نص متر، وأقصاها 30 م
    const f = newSpaceForm("facade");
    expect(stepField(f, "L", 1).L).toBe(12.5);
    expect(canStep({ ...f, L: 30 }, "L", 1)).toBe(false);
    expect(canStep(newSpaceForm("stairs"), "doors", 1)).toBe(false);
    expect(canStep({ ...newSpaceForm("bedroom"), L: 12 }, "L", 1)).toBe(false);
  });

  it("only villas get stairs, facades and roofs, grouped by floor", () => {
    expect(typesFor("flat")).not.toContain("stairs");
    expect(typesFor("villa")).toEqual(expect.arrayContaining(["stairs", "facade", "roof"]));
    expect(typesFor("villa")).not.toContain("shop");
    // المحل: صالة ومكتب وواجهة زجاج، ومعاهم الحمام والبوفيه والطرقة، من غير أوض نوم
    expect(typesFor("commercial")).toEqual(["shop", "office", "bath", "kitchen", "corridor", "storefront"]);
    expect(typesFor("flat")).not.toContain("storefront");
    const groups = groupSpaces(
      [
        { id: "a", type: "roof", storey: 0 },
        { id: "b", type: "bedroom", storey: 1 },
        { id: "c", type: "reception", storey: 0 },
        { id: "d", type: "facade", storey: 0 },
      ] as const,
      "villa",
    );
    expect(groups.map((g) => [g.title, g.spaces.map((x) => x.id)])).toEqual([
      ["الدور الأرضي", ["c"]],
      ["الدور الأول", ["b"]],
      ["الواجهات والسطح", ["a", "d"]],
    ]);
    expect(groupSpaces([{ type: "bedroom", storey: 2 }], "flat")[0]!.title).toBeNull();
  });

  it("makes unique ids", () => {
    expect(newSpaceId()).not.toBe(newSpaceId());
  });
});
