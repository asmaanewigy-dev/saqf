import { NextResponse } from "next/server";
import { quoteRequestsForSupplier, supplierProducts } from "@saqf/db";
import { withSupplier } from "@/server/supplier";

/** بيانات المورد ومنتجاته بأسعارها الحالية */
export function GET(req: Request) {
  return withSupplier(req, async (db, supplier) =>
    NextResponse.json({
      supplier,
      products: await supplierProducts(db, supplier.id),
      requests: await quoteRequestsForSupplier(db, supplier.id),
    }),
  );
}
