import { NextResponse } from "next/server";
import {
  deleteProject,
  getProject,
  parseFlat,
  parseProjectPatch,
  replaceProject,
  updateProject,
} from "@saqf/db";
import { projectJson, withUser } from "@/server/api";
import { fail, notFound, readJson } from "@/server/http";

type Params = { params: Promise<{ id: string }> };

/** الشقة بأحيازها */
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) =>
    projectJson(await getProject(db, id, userId)),
  );
}

/** استبدال الشقة كلها (المزامنة من المتصفح): { project, spaces } */
export async function PUT(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const input = parseFlat(await readJson(req));
    if (!input.ok) return fail(400, input.error);
    return projectJson(await replaceProject(db, id, userId, input.value));
  });
}

/** تعديل جزء من إعدادات الشقة: { name?, budget?, ... } */
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const patch = parseProjectPatch(await readJson(req));
    if (!patch.ok) return fail(400, patch.error);
    return projectJson(await updateProject(db, id, userId, patch.value));
  });
}

/** مسح الشقة */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) =>
    (await deleteProject(db, id, userId))
      ? new NextResponse(null, { status: 204 })
      : notFound(),
  );
}
