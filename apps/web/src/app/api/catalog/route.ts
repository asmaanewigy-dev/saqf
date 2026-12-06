import { NextResponse } from "next/server";
import { loadCatalog } from "@saqf/db";
import { getDb } from "@/server/db";
import { fail } from "@/server/http";

export const dynamic = "force-dynamic";

/** الكتالوج بأسعار النهارده (للكل، من غير دخول) */
export async function GET() {
  const db = getDb();
  if (!db) return fail(503, "الكتالوج من السيرفر مش متاح.");
  try {
    const data = await loadCatalog(db);
    return NextResponse.json(data, { headers: { "cache-control": "public, max-age=60" } });
  } catch {
    // الكتالوج ناقص (مثلاً قاعدة بيانات جديدة لسه ما اتملتش)
    return fail(503, "الكتالوج على السيرفر لسه ناقص.");
  }
}
