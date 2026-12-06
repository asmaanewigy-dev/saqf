import { NextResponse } from "next/server";
import {
  AuthError,
  parseIdentifier,
  toLatinDigits,
  verifyLoginCode,
} from "@saqf/db";
import { getDb } from "@/server/db";
import { fail, noDb, readJson, sameOrigin } from "@/server/http";
import { SESSION_COOKIE, sessionCookie } from "@/server/session";

/** الخطوة 2: المستخدم كتب الكود، لو صح نفتحله جلسة */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "طلب مش مسموح.");
  const db = getDb();
  if (!db) return noDb();

  const body = await readJson(req);
  const id =
    typeof body.identifier === "string"
      ? parseIdentifier(body.identifier)
      : null;
  const code =
    typeof body.code === "string"
      ? toLatinDigits(body.code).replace(/\s/g, "")
      : "";
  if (!id) return fail(400, "الإيميل أو الرقم مش مظبوط.");
  if (!/^\d{6}$/.test(code)) return fail(400, "الكود 6 أرقام.");

  try {
    const { user, isNew, token, expiresAt } = await verifyLoginCode(
      db,
      id,
      code,
    );
    const res = NextResponse.json({
      user: { id: user.id, email: user.email, phone: user.phone },
      isNew,
    });
    res.cookies.set(SESSION_COOKIE, token, sessionCookie(expiresAt));
    return res;
  } catch (e) {
    if (e instanceof AuthError)
      return fail(e.code === "invalid_code" ? 400 : 429, e.message);
    throw e;
  }
}
