import { describe, expect, it } from "vitest";
import { activeTab } from "./tabs";

describe("activeTab", () => {
  it("highlights the right tab for each screen", () => {
    expect(activeTab("/flat")).toBe("/flat");
    expect(activeTab("/flat/space/a1")).toBe("/flat");
    expect(activeTab("/flat/add")).toBe("/flat");
    expect(activeTab("/flat/budget")).toBe("/flat/budget");
    expect(activeTab("/flat/estimate")).toBe("/flat/estimate");
    expect(activeTab("/flat/settings")).toBe("/flat/settings");
  });
});
