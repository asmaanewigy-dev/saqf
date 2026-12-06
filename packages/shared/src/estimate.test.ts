import { describe, expect, it } from "vitest";
import { estimateNotes, flatMeta } from "./estimate";

describe("estimate text", () => {
  it("describes the flat", () => {
    expect(flatMeta({ status: "brick", height: 3 })).toBe("طوب أحمر · ارتفاع 3 م");
    expect(flatMeta({ status: "plastered", height: 3.2, kind: "villa" })).toBe("فيلا · محارة جاهزة · ارتفاع الدور 3.2 م");
  });
  it("lists only the extras that are left out", () => {
    expect(estimateNotes().join("\n")).toContain("غير شامل: الأبواب والشبابيك، التكييفات، المطبخ الخشب، الإشراف الهندسي");
    const withAc = estimateNotes(["ac"]);
    expect(withAc.join("\n")).toContain("التكييف: جهاز 1.5 حصان");
    expect(withAc.join("\n")).not.toContain("غير شامل: الأبواب والشبابيك، التكييفات");
  });
});
