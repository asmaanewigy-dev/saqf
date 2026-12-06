import { addSpace, parseSpace } from "@saqf/db";
import { projectJson, withUser } from "@/server/api";
import { fail, readJson } from "@/server/http";

/** إضافة حيز: { id, type, name, L, W, doors, windows, sel?, keep? } */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) => {
    const space = parseSpace(await readJson(req));
    if (!space.ok) return fail(400, space.error);
    return projectJson(await addSpace(db, id, userId, space.value), 201);
  });
}
