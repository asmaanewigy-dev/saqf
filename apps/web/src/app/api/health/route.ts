import { NextResponse } from "next/server";
import { ping } from "@saqf/db";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

/** للمراقبة بعد النشر: الموقع شغال؟ وقاعدة البيانات متوصلة؟ */
export async function GET() {
  const db = getDb();
  if (!db) return NextResponse.json({ ok: true, db: "none" });
  try {
    await ping(db);
    return NextResponse.json({ ok: true, db: "up" });
  } catch {
    return NextResponse.json({ ok: false, db: "down" }, { status: 503 });
  }
}
