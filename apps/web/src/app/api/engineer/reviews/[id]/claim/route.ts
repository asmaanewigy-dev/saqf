import { NextResponse } from "next/server";
import { claimReview } from "@saqf/db";
import { withEngineer } from "@/server/engineer";
import { notFound } from "@/server/http";

/** المهندس ياخد الطلب عشان يراجعه */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withEngineer(req, async (db, me) => ((await claimReview(db, id, me)) ? NextResponse.json({ ok: true }) : notFound()));
}
