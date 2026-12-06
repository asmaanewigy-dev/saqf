import { NextResponse } from "next/server";
import { cancelReview, parseReviewRequest, requestReview, reviewForOwner } from "@saqf/db";
import { withUser } from "@/server/api";
import { fail, notFound, readJson } from "@/server/http";

type Params = { params: Promise<{ id: string }> };

/** مراجعة المهندس للشقة دي: { review } أو { review: null } */
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const review = await reviewForOwner(db, id, userId);
    return review === undefined ? notFound() : NextResponse.json({ review });
  });
}

/** اطلب مراجعة من مهندس: { message? } */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const input = parseReviewRequest(await readJson(req));
    if (!input.ok) return fail(400, input.error);
    const review = await requestReview(db, id, userId, input.value);
    return review ? NextResponse.json({ review }, { status: 201 }) : notFound();
  });
}

/** الغي الطلب (لو لسه محدش أخده) */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) =>
    (await cancelReview(db, id, userId)) ? NextResponse.json({ review: null }) : notFound(),
  );
}
