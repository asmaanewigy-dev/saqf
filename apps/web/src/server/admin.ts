import "server-only";
import { isAdmin, LoginTaken, parseAdmins, UnknownSupplier, type Db } from "@saqf/db";
import { getDb } from "./db";
import { fail, noDb, sameOrigin, unauthorized } from "./http";
import { currentUser } from "./session";

/** المديرين من متغير البيئة ADMINS (إيميلات أو أرقام مفصولة بفاصلة) */
export const admins = () => parseAdmins(process.env.ADMINS);

/** طلبات لوحة الإدارة: لازم يكون داخل ومدير */
export async function withAdmin(req: Request, handler: (db: Db) => Promise<Response>): Promise<Response> {
  if (req.method !== "GET" && !sameOrigin(req)) return fail(403, "طلب مش مسموح.");
  const db = getDb();
  if (!db) return noDb();
  const user = await currentUser();
  if (!user) return unauthorized();
  if (!isAdmin(user, admins())) return fail(403, "الصفحة دي للمديرين بس.");
  try {
    return await handler(db);
  } catch (e) {
    if (e instanceof UnknownSupplier) return fail(400, e.message);
    if (e instanceof LoginTaken) return fail(409, e.message);
    throw e;
  }
}
