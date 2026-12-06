import { expect, it } from "vitest";
import { isAdmin, parseAdmins } from "../src/admins";

it("reads admins from a comma separated list in any format", () => {
  const admins = parseAdmins(" Owner@Example.com , ٠١٠١٢٣٤٥٦٧٨،nonsense,, ");
  expect([...admins]).toEqual(["owner@example.com", "+201012345678"]);
  expect(isAdmin({ email: "owner@example.com", phone: null }, admins)).toBe(
    true,
  );
  expect(isAdmin({ email: null, phone: "+201012345678" }, admins)).toBe(true);
  expect(isAdmin({ email: "other@example.com", phone: null }, admins)).toBe(
    false,
  );
  expect(isAdmin(null, admins)).toBe(false);
  expect(parseAdmins(undefined).size).toBe(0);
});
