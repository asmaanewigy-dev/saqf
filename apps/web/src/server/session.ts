import "server-only";
import { cookies } from "next/headers";
import { getSessionUser } from "@saqf/db";
import { getDb } from "./db";

export const SESSION_COOKIE = "saqf_session";

/** إعدادات كوكي الجلسة: مش بتتقري من JavaScript، ومش بتتبعت لمواقع تانية */
export const sessionCookie = (expires: Date) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  expires,
});

/** المستخدم اللي داخل دلوقتي، أو null */
export async function currentUser() {
  const db = getDb();
  if (!db) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return getSessionUser(db, token);
}
