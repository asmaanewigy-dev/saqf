import { NextResponse } from "next/server";
import { isAdmin, maskIdentifier, supplierForUser } from "@saqf/db";
import { admins } from "@/server/admin";
import { isEngineer } from "@/server/engineer";
import { getDb } from "@/server/db";
import { currentUser } from "@/server/session";

export const dynamic = "force-dynamic";

/** مين داخل دلوقتي؟ { user: null } لو محدش، و available: false لو مفيش قاعدة بيانات */
export async function GET() {
  const db = getDb();
  if (!db) return NextResponse.json({ user: null, available: false });
  const user = await currentUser();
  return NextResponse.json({
    available: true,
    user: user && {
      id: user.id,
      admin: isAdmin(user, admins()),
      supplier: !!(await supplierForUser(db, user)),
      engineer: isEngineer(user),
      label: user.email
        ? maskIdentifier({ kind: "email", value: user.email })
        : maskIdentifier({ kind: "phone", value: user.phone! }),
    },
  });
}
