import { NextResponse } from "next/server";
import { listQuotes, parseQuoteRequest, requestQuotes } from "@saqf/db";
import { withUser } from "@/server/api";
import { fail, notFound, readJson } from "@/server/http";

type Params = { params: Promise<{ id: string }> };

/** عروض الأسعار اللي اتطلبت للشقة دي */
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const quotes = await listQuotes(db, id, userId);
    return quotes ? NextResponse.json({ quotes }) : notFound();
  });
}

/** اطلب عروض أسعار: { suppliers: ["s1", "s4"] }. البنود بتتحسب من الشقة المحفوظة. */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const input = parseQuoteRequest(await readJson(req));
    if (!input.ok) return fail(400, input.error);
    const quotes = await requestQuotes(db, id, userId, input.value);
    return quotes ? NextResponse.json({ quotes }, { status: 201 }) : notFound();
  });
}
