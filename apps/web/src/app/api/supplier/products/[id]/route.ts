import { NextResponse } from "next/server";
import { parseSupplierProductPatch, updateSupplierProduct } from "@saqf/db";
import { fail, readJson } from "@/server/http";
import { withSupplier } from "@/server/supplier";

/** المورد بيحدّث منتج من منتجاته: { price?, validDays?, available? } */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withSupplier(req, async (db, supplier) => {
    const patch = parseSupplierProductPatch(await readJson(req));
    if (!patch.ok) return fail(400, patch.error);
    return (await updateSupplierProduct(db, supplier.id, id, patch.value))
      ? NextResponse.json({ ok: true })
      : fail(404, "المنتج ده مش من منتجاتك.");
  });
}
