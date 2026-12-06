import { NextResponse } from "next/server";
import { parseQuoteReply, replyToQuote } from "@saqf/db";
import { fail, readJson } from "@/server/http";
import { withSupplier } from "@/server/supplier";

/** المورد بيرد على طلب بعرض مؤكد: { offer, validDays, note? } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withSupplier(req, async (db, supplier) => {
    const reply = parseQuoteReply(await readJson(req));
    if (!reply.ok) return fail(400, reply.error);
    const done = await replyToQuote(db, supplier.id, id, reply.value);
    return done ? NextResponse.json(done) : fail(404, "الطلب ده مش متبعتلك.");
  });
}
