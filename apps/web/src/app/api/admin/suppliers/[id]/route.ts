import { NextResponse } from "next/server";
import { parseSupplier, updateSupplier } from "@saqf/db";
import { withAdmin } from "@/server/admin";
import { fail, readJson } from "@/server/http";

/** تعديل مورد: { name?, area?, phone? } */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withAdmin(req, async (db) => {
    const patch = parseSupplier(await readJson(req), true);
    if (!patch.ok) return fail(400, patch.error);
    const row = await updateSupplier(db, id, patch.value);
    return row ? NextResponse.json(row) : fail(404, "المورد ده مش موجود.");
  });
}
