import { NextResponse } from "next/server";
import { DEMO_CATALOG, totals, usableBudget } from "@saqf/engine";
import { createProject, getProject, listProjects, loadCatalog, parseFlat } from "@saqf/db";
import { projectJson, withUser } from "@/server/api";
import { fail, readJson } from "@/server/http";

/** لستة شقق المستخدم، ومع كل شقة إجماليها والمتاح من ميزانيتها (بعد الاحتياطي) */
export function GET(req: Request) {
  return withUser(req, async ({ db, userId }) => {
    const list = await listProjects(db, userId);
    // نفس أسعار الموقع، ولو الكتالوج على السيرفر ناقص نستخدم الأسعار التجريبية زي الواجهة
    const catalog = list.length ? await loadCatalog(db).then((c) => c.catalog, () => DEMO_CATALOG) : DEMO_CATALOG;
    const projects = await Promise.all(
      list.map(async (p) => {
        const full = await getProject(db, p.id, userId);
        return {
          ...p,
          updatedAt: p.updatedAt.toISOString(),
          total: full ? Math.round(totals(full.spaces, full.project, {}, catalog).total) : 0,
          cap: full ? Math.round(usableBudget(full.project)) : 0,
        };
      }),
    );
    return NextResponse.json({ projects });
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
