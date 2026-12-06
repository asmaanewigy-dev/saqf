import { NextResponse } from "next/server";
import { adminCatalog, UNITS } from "@saqf/db";
import { withAdmin } from "@/server/admin";

/** كل الكتالوج للوحة الإدارة */
export function GET(req: Request) {
  return withAdmin(req, async (db) => NextResponse.json({ ...(await adminCatalog(db)), units: UNITS }));
}
