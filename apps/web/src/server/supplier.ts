import "server-only";
import { supplierForUser, UnknownSupplier, type Db } from "@saqf/db";
import { getDb } from "./db";
import { fail, noDb, sameOrigin, unauthorized } from "./http";
import { currentUser } from "./session";

type Supplier = NonNullable<Awaited<ReturnType<typeof supplierForUser>>>;

/** طلبات صفحة المورد: لازم يكون داخل بحساب مربوط بمورد */
export async function withSupplier(
  req: Request,
  handler: (db: Db, supplier: Supplier) => Promise<Response>,
): Promise<Response> {
  if (req.method !== "GET" && !sameOrigin(req)) return fail(403, "طلب مش مسموح.");
  const db = getDb();
  if (!db) return noDb();
  const user = await currentUser();
  if (!user) return unauthorized();
  const supplier = await supplierForUser(db, user);
  if (!supplier) return fail(403, "الحساب ده مش مربوط بمورد. كلّم إدارة سقف عشان يربطوه.");
  try {
    return await handler(db, supplier);
  } catch (e) {
    if (e instanceof UnknownSupplier) return fail(400, e.message);
    throw e;
  }
}
