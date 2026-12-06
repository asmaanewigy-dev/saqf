import { NextResponse } from "next/server";
import { createProject, listProjects, parseFlat } from "@saqf/db";
import { projectJson, withUser } from "@/server/api";
import { fail, readJson } from "@/server/http";

/** لستة شقق المستخدم */
export function GET(req: Request) {
  return withUser(req, async ({ db, userId }) => {
    const list = await listProjects(db, userId);
    return NextResponse.json({
      projects: list.map((p) => ({
        ...p,
        updatedAt: p.updatedAt.toISOString(),
      })),
    });
  });
}

/** شقة جديدة: { project, spaces } */
export function POST(req: Request) {
  return withUser(req, async ({ db, userId }) => {
    const input = parseFlat(await readJson(req));
    if (!input.ok) return fail(400, input.error);
    return projectJson(
      await createProject(db, userId, input.value.project, input.value.spaces),
      201,
    );
  });
}
