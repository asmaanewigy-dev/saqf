import { duplicateProject } from "@saqf/db";
import { projectJson, withUser } from "@/server/api";

/** نسخة جديدة من الشقة بكل أحيازها */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withUser(req, async ({ db, userId }) =>
    projectJson(await duplicateProject(db, id, userId), 201),
  );
}
