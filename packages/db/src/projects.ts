import { and, asc, eq, inArray } from "drizzle-orm";
import type { Project, Space, Tier } from "@saqf/engine";
import type { Db } from "./client";
import { projects, spaceSelections, spaces, users } from "./schema";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** مشروع زي ما المحرك والواجهة بيستخدموه، ومعاه الـ id بتاعه في قاعدة البيانات */
export interface StoredProject {
  id: string;
  userId: string;
  project: Project;
  spaces: Space[];
}

/** يضيف مستخدم جديد بإيميل (المستخدمين العاديين بيتعملوا وقت أول دخول في auth.ts) */
export async function createUser(
  db: Db,
  user: { email: string; name?: string },
) {
  const [row] = await db
    .insert(users)
    .values({ email: user.email.trim().toLowerCase(), name: user.name ?? "" })
    .returning();
  return row!;
}

/** يحفظ مشروع جديد بأحيازه واختياراته في خطوة واحدة (transaction) */
export async function createProject(
  db: Db,
  userId: string,
  project: Project,
  spaceList: Space[],
): Promise<StoredProject> {
  const id = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(projects)
      .values({ userId, ...project })
      .returning({ id: projects.id });
    for (const [i, sp] of spaceList.entries()) {
      const [spaceRow] = await tx
        .insert(spaces)
        .values({
          projectId: row!.id,
          type: sp.type,
          name: sp.name,
          length: sp.L,
          width: sp.W,
          doors: sp.doors,
          windows: sp.windows,
          keep: sp.keep,
          sortOrder: i,
        })
        .returning({ id: spaces.id });
      const sel = Object.entries(sp.sel).filter(
        (e): e is [string, Tier] => e[1] !== undefined,
      );
      if (sel.length)
        await tx.insert(spaceSelections).values(
          sel.map(([itemKey, tier]) => ({
            spaceId: spaceRow!.id,
            itemKey,
            tier,
          })),
        );
    }
    return row!.id;
  });
  return (await getProject(db, id))!;
}

/**
 * يقرا مشروع بأحيازه بنفس شكل المحرك. لو مش موجود يرجّع null.
 * لما يكون فيه `ownerId` بيرجّع المشروع بس لو بتاع المستخدم ده، عشان محدش يشوف شقة حد تاني.
 */
export async function getProject(
  db: Db,
  id: string,
  ownerId?: string,
): Promise<StoredProject | null> {
  if (!UUID.test(id)) return null;
  const [p] = await db
    .select()
    .from(projects)
    .where(
      ownerId
        ? and(eq(projects.id, id), eq(projects.userId, ownerId))
        : eq(projects.id, id),
    );
  if (!p) return null;
  const spaceRows = await db
    .select()
    .from(spaces)
    .where(eq(spaces.projectId, id))
    .orderBy(asc(spaces.sortOrder), asc(spaces.createdAt));
  const selRows = spaceRows.length
    ? await db
        .select()
        .from(spaceSelections)
        .where(
          inArray(
            spaceSelections.spaceId,
            spaceRows.map((s) => s.id),
          ),
        )
    : [];

  return {
    id: p.id,
    userId: p.userId,
    project: {
      name: p.name,
      floor: p.floor,
      height: p.height,
      status: p.status,
      level: p.level,
      budget: p.budget,
      reserve: p.reserve,
    },
    spaces: spaceRows.map((s) => ({
      id: s.id,
      type: s.type,
      name: s.name,
      L: s.length,
      W: s.width,
      doors: s.doors,
      windows: s.windows,
      keep: s.keep,
      sel: Object.fromEntries(
        selRows
          .filter((x) => x.spaceId === s.id)
          .map((x) => [x.itemKey, x.tier]),
      ),
    })),
  };
}
