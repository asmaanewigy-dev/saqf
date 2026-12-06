import { NextResponse } from "next/server";
import { feedbackSummary, listFeedback } from "@saqf/db";
import { withAdmin } from "@/server/admin";

/** آراء المستخدمين للمدير: { items, summary }. ?status=new للجديد بس */
export async function GET(req: Request) {
  return withAdmin(req, async (db) => {
    const status = new URL(req.url).searchParams.get("status");
    const items = await listFeedback(db, status === "new" || status === "done" ? status : undefined);
    return NextResponse.json({ items, summary: feedbackSummary(status ? await listFeedback(db) : items) });
  });
}
