import { describe, expect, it } from "vitest";
import {
  maskIdentifier,
  parseIdentifier,
  toLatinDigits,
} from "../src/identifier";

describe("parseIdentifier", () => {
  it.each([
    ["01012345678", "+201012345678"],
    ["0111 234 5678", "+201112345678"],
    ["+20 122-345-6789", "+201223456789"],
    ["00201512345678", "+201512345678"],
    ["201012345678", "+201012345678"],
    ["1012345678", "+201012345678"],
    ["٠١٠١٢٣٤٥٦٧٨", "+201012345678"],
    ["۰۱۰۱۲۳۴۵۶۷۸", "+201012345678"],
  ])("reads the Egyptian mobile %s", (input, value) => {
    expect(parseIdentifier(input)).toEqual({ kind: "phone", value });
  });

  it.each([
    "0101234567",
    "010123456789",
    "01312345678",
    "0221234567",
    "abc",
    "",
    "+1 202 555 0100",
  ])("rejects %s", (input) => {
    expect(parseIdentifier(input)).toBeNull();
  });

  it("reads emails in lower case", () => {
    expect(parseIdentifier("  Asmaa@Example.COM ")).toEqual({
      kind: "email",
      value: "asmaa@example.com",
    });
  });

  it.each([
    "a@b",
    "a@@b.com",
    "a b@c.com",
    "@x.com",
    `${"a".repeat(250)}@x.com`,
  ])("rejects the email %s", (input) => {
    expect(parseIdentifier(input)).toBeNull();
  });
});

describe("maskIdentifier", () => {
  it("hides most of the email and phone", () => {
    expect(maskIdentifier({ kind: "email", value: "asmaa@example.com" })).toBe(
      "a•••@example.com",
    );
    expect(maskIdentifier({ kind: "phone", value: "+201012345678" })).toBe(
      "010•••••678",
    );
  });
});

it("toLatinDigits", () => {
  expect(toLatinDigits("كود ١٢٣٤٥٦")).toBe("كود 123456");
});
