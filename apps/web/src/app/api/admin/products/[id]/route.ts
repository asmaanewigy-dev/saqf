import { NextResponse } from "next/server";
import { parseProductPatch, updateProduct } from "@saqf/db";
import { withAdmin } from "@/server/admin";
import { fail, readJson } from "@/server/http";

/** تعديل منتج: { name?, supplierId?, price?, validDays? }. السعر الجديد بيتسجل بتاريخ النهارده. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withAdmin(req, async (db) => {
    const patch = parseProductPatch(await readJson(req));
    if (!patch.ok) return fail(400, patch.error);
    return (await updateProduct(db, id, patch.value)) ? NextResponse.json({ ok: true }) : fail(404, "المنتج ده مش موجود.");
  });
}
