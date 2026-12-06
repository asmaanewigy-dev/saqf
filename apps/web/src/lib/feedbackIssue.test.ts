import { describe, expect, it } from "vitest";
import { issueText, ratingName } from "./feedbackIssue";

describe("feedback to task", () => {
  it("names ratings", () => {
    expect(ratingName(5)).toBe("مفيد جدًا");
    expect(ratingName(null)).toBeNull();
  });
  it("turns feedback into a ready task text", () => {
    const t = issueText({ message: "الهالك مش واضح\nيعني إيه؟", rating: 3, source: "mobile", page: "/estimate", createdAt: "2026-12-06T10:00:00.000Z" });
    expect(t.split("\n")[0]).toBe("الهالك مش واضح");
    expect(t).toContain("> الهالك مش واضح\n> يعني إيه؟");
    expect(t).toContain("(التطبيق · صفحة /estimate · التقييم: مقبول · 2026-12-06)");
  });
});
