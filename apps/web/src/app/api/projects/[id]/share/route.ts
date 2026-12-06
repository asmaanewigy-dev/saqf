import { NextResponse } from "next/server";
import { shareProject, shareStatus, unshareProject } from "@saqf/db";
import { withUser } from "@/server/api";
import { notFound } from "@/server/http";

type Params = { params: Promise<{ id: string }> };

/** لينك المشاركة الحالي: { token } أو { token: null } */
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const token = await shareStatus(db, id, userId);
    return token === undefined ? notFound() : NextResponse.json({ token });
  });
}

/** اعمل لينك مشاركة (أو رجّع الموجود) */
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const token = await shareProject(db, id, userId);
    return token ? NextResponse.json({ token }, { status: 201 }) : notFound();
  });
}

/** وقّف اللينك */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) =>
    (await unshareProject(db, id, userId)) ? NextResponse.json({ token: null }) : notFound(),
  );
}
