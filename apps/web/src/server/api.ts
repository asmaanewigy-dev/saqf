import "server-only";
import { NothingToQuote, ReviewBusy, SpaceIdConflict, type Db, type StoredProject } from "@saqf/db";
import { NextResponse } from "next/server";
import { getDb } from "./db";
import { fail, noDb, notFound, sameOrigin, unauthorized } from "./http";
import { currentUser } from "./session";

type Ctx = { db: Db; userId: string };

/**
 * كل طلبات المشاريع بتعدي من هنا: لازم قاعدة بيانات، ومستخدم داخل،
 * والطلبات اللي بتغيّر حاجة لازم تكون من نفس الموقع.
 */
export async function withUser(
  req: Request,
  handler: (ctx: Ctx) => Promise<Response>,
): Promise<Response> {
  if (req.method !== "GET" && !sameOrigin(req))
    return fail(403, "طلب مش مسموح.");
  const db = getDb();
  if (!db) return noDb();
  const user = await currentUser();
  if (!user) return unauthorized();
  try {
    return await handler({ db, userId: user.id });
  } catch (e) {
    if (e instanceof SpaceIdConflict) return fail(409, e.message);
    if (e instanceof NothingToQuote) return fail(400, e.message);
    if (e instanceof ReviewBusy) return fail(409, e.message);
    throw e;
  }
}

/** شكل الشقة اللي بيرجع للمتصفح */
export const projectJson = (p: StoredProject | null, status = 200) =>
  p
    ? NextResponse.json(
        {
          id: p.id,
          updatedAt: p.updatedAt.toISOString(),
          project: p.project,
          spaces: p.spaces,
        },
        { status },
      )
    : notFound();
