import { describe, expect, it } from "vitest";
import { feedbackBody, feedbackError } from "./feedback";

describe("feedback form", () => {
  it("needs a short message at least", () => {
    expect(feedbackError(" تمام ")).toBeNull();
    expect(feedbackError(" ok ")).not.toBeNull();
    expect(feedbackError("  ")).toBe("اكتب رأيك في كلمتين على الأقل");
    expect(feedbackError("x".repeat(1001))).toContain("أطول");
  });
  it("builds the request body", () => {
    expect(feedbackBody({ rating: 4, message: " حلو ", contact: " ", page: "/flat", source: "web" })).toEqual({
      source: "web",
      rating: 4,
      message: "حلو",
      contact: null,
      page: "/flat",
    });
  });
});
