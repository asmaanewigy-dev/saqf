import { NextResponse } from "next/server";
import {
  AuthError,
  createLoginCode,
  maskIdentifier,
  parseIdentifier,
} from "@saqf/db";
import { getDb } from "@/server/db";
import { fail, noDb, readJson, sameOrigin } from "@/server/http";
import { cannotSend, sendLoginCode } from "@/server/sendCode";

/** الخطوة 1: المستخدم كتب إيميله أو رقمه، نبعتله كود */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, "طلب مش مسموح.");
  const db = getDb();
  if (!db) return noDb();

  const { identifier } = await readJson(req);
  const id =
    typeof identifier === "string" ? parseIdentifier(identifier) : null;
  if (!id)
    return fail(400, "اكتب إيميل صحيح أو رقم موبايل مصري (زي 01012345678).");

  const blocked = cannotSend(id);
  if (blocked) return fail(id.kind === "phone" ? 400 : 503, blocked);

  try {
    const code = await createLoginCode(db, id);
    const sent = await sendLoginCode(id, code);
    if (!sent.ok) return fail(503, sent.error);
    return NextResponse.json({
      sentTo: maskIdentifier(id),
      kind: id.kind,
      devCode: sent.devCode,
    });
  } catch (e) {
    if (e instanceof AuthError) return fail(429, e.message);
    throw e;
  }
}
