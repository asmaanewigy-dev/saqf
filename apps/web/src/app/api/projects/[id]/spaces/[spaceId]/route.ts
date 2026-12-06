import { deleteSpace, parseSpacePatch, updateSpace } from "@saqf/db";
import { projectJson, withUser } from "@/server/api";
import { fail, readJson } from "@/server/http";

type Params = { params: Promise<{ id: string; spaceId: string }> };

/** تعديل حيز، ومنه اختيارات الخامات: { sel: { floorTile: "eco" } } */
export async function PATCH(req: Request, { params }: Params) {
  const { id, spaceId } = await params;
  return withUser(req, async ({ db, userId }) => {
    const patch = parseSpacePatch(await readJson(req));
    if (!patch.ok) return fail(400, patch.error);
    return projectJson(await updateSpace(db, id, userId, spaceId, patch.value));
  });
}

/** مسح حيز */
export async function DELETE(req: Request, { params }: Params) {
  const { id, spaceId } = await params;
  return withUser(req, async ({ db, userId }) =>
    projectJson(await deleteSpace(db, id, userId, spaceId)),
  );
}
