import { describe, expect, it } from "vitest";
import { apiUrl } from "./api";

describe("api url", () => {
  it("joins the site address and the path", () => {
    expect(apiUrl("/api/catalog", "https://saqf.app/")).toBe("https://saqf.app/api/catalog");
    expect(apiUrl("/api/catalog", " http://10.0.0.5:3000 ")).toBe("http://10.0.0.5:3000/api/catalog");
  });
  it("has no address when it is not set or not a web address", () => {
    expect(apiUrl("/api/catalog", undefined)).toBeNull();
    expect(apiUrl("/api/catalog", "")).toBeNull();
    expect(apiUrl("/api/catalog", "saqf.app")).toBeNull();
  });
});
