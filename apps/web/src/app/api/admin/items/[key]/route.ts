import { NextResponse } from "next/server";
import { parseItemPatch, updateItem } from "@saqf/db";
import { withAdmin } from "@/server/admin";
import { fail, readJson } from "@/server/http";

/** تعديل بند: { name?, unit?, labor?, waste?, packSize?, packName?, groupName? } */
export async function PATCH(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return withAdmin(req, async (db) => {
    const patch = parseItemPatch(await readJson(req));
    if (!patch.ok) return fail(400, patch.error);
    const row = await updateItem(db, key, patch.value);
    return row ? NextResponse.json(row) : fail(404, "البند ده مش موجود.");
  });
}
