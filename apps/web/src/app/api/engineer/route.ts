import { NextResponse } from "next/server";
import { engineerQueue } from "@saqf/db";
import { withEngineer } from "@/server/engineer";

export const dynamic = "force-dynamic";

/** طلبات المراجعة: اللي مستنية مهندس، واللي أنا أخدتها */
export async function GET(req: Request) {
  return withEngineer(req, async (db, me) => NextResponse.json({ reviews: await engineerQueue(db, me) }));
}
