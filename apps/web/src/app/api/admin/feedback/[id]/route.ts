import { NextResponse } from "next/server";
import { parseFeedbackUpdate, updateFeedback } from "@saqf/db";
import { withAdmin } from "@/server/admin";
import { fail, readJson } from "@/server/http";

/** المدير بيعلّم الرأي اتعمل، أو بيكتب ملاحظة: { status?, adminNote? } */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withAdmin(req, async (db) => {
    const patch = parseFeedbackUpdate(await readJson(req));
    if (!patch.ok) return fail(400, patch.error);
    const row = await updateFeedback(db, id, patch.value);
    return row ? NextResponse.json(row) : fail(404, "الرأي ده مش موجود.");
  });
}
