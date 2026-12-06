import { NextResponse } from "next/server";
import { priceHistory } from "@saqf/db";
import { withAdmin } from "@/server/admin";

/** تاريخ أسعار منتج */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return withAdmin(req, async (db) => NextResponse.json({ prices: await priceHistory(db, id) }));
}
