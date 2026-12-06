import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { deleteSession } from "@saqf/db";
import { getDb } from "@/server/db";
import { fail, sameOrigin } from "@/server/http";
import { SESSION_COOKIE } from "@/server/session";

/** تسجيل خروج: نمسح الجلسة من القاعدة ومن المتصفح */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "طلب مش مسموح.");
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const db = getDb();
  if (db && token) await deleteSession(db, token);
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
