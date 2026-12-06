import { NextResponse } from "next/server";
import { createSupplier, parseSupplier, type AdminSupplier } from "@saqf/db";
import { withAdmin } from "@/server/admin";
import { fail, readJson } from "@/server/http";

/** مورد جديد: { name, area, phone? } */
export function POST(req: Request) {
  return withAdmin(req, async (db) => {
    const input = parseSupplier(await readJson(req));
    if (!input.ok) return fail(400, input.error);
    const row = await createSupplier(db, {
      name: input.value.name!,
      area: input.value.area!,
      phone: input.value.phone ?? null,
      login: input.value.login ?? null,
    });
    const out: AdminSupplier = { id: row.id, code: row.code, name: row.name, area: row.area, phone: row.phone, login: row.login, productCount: 0 };
    return NextResponse.json(out, { status: 201 });
  });
}
