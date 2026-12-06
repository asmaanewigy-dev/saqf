import { NextResponse } from "next/server";
import { parseReviewSubmit, reviewForEngineer, submitReview } from "@saqf/db";
import { withEngineer } from "@/server/engineer";
import { fail, notFound, readJson } from "@/server/http";

type Params = { params: Promise<{ id: string }> };

/** الطلب بالشقة كاملة (للمهندس اللي أخده بس) */
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  return withEngineer(req, async (db, me) => {
    const review = await reviewForEngineer(db, id, me);
    return review ? NextResponse.json({ review }) : notFound();
  });
}

/** ابعت الملاحظات: { verdict, summary, notes } */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  return withEngineer(req, async (db, me) => {
    const input = parseReviewSubmit(await readJson(req));
    if (!input.ok) return fail(400, input.error);
    if (!(await submitReview(db, id, me, input.value))) return notFound();
    return NextResponse.json({ review: await reviewForEngineer(db, id, me) });
  });
}
