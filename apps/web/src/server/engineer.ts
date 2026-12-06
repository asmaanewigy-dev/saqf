import "server-only";
import { isAdmin, parseAdmins, ReviewTaken, type Db } from "@saqf/db";
import { getDb } from "./db";
import { fail, noDb, sameOrigin, unauthorized } from "./http";
import { currentUser } from "./session";

/** المهندسين من متغير البيئة ENGINEERS (إيميلات أو أرقام مفصولة بفاصلة، زي ADMINS) */
export const engineers = () => parseAdmins(process.env.ENGINEERS);

export const isEngineer = (user: { email: string | null; phone: string | null } | null) => isAdmin(user, engineers());

/** طلبات صفحة المهندس: لازم يكون داخل ومهندس */
export async function withEngineer(req: Request, handler: (db: Db, engineerId: string) => Promise<Response>): Promise<Response> {
  if (req.method !== "GET" && !sameOrigin(req)) return fail(403, "طلب مش مسموح.");
  const db = getDb();
  if (!db) return noDb();
  const user = await currentUser();
  if (!user) return unauthorized();
  if (!isEngineer(user)) return fail(403, "الصفحة دي للمهندسين بس. كلّم إدارة سقف.");
  try {
    return await handler(db, user.id);
  } catch (e) {
    if (e instanceof ReviewTaken) return fail(409, e.message);
    throw e;
  }
}
