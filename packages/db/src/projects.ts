import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, inArray, max } from "drizzle-orm";
import type { Extra, Project, Space, Tier } from "@saqf/engine";
import type { Db } from "./client";
import { projects, spaceSelections, spaces, users } from "./schema";
import { isUuid } from "./validate";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Conn = Db | Tx;

/** مشروع زي ما المحرك والواجهة بيستخدموه، ومعاه الـ id بتاعه في قاعدة البيانات */
export interface StoredProject {
  id: string;
  userId: string;
  updatedAt: Date;
  project: Project;
  spaces: Space[];
}

/** ملخص مشروع للستة المشاريع */
export interface ProjectSummary {
  id: string;
  name: string;
  spaceCount: number;
  updatedAt: Date;
}

/** حيز بنفس الكود موجود في مشروع تاني */
export class SpaceIdConflict extends Error {
  constructor() {
    super("فيه حيز بنفس الكود في شقة تانية");
    this.name = "SpaceIdConflict";
  }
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

const spaceRow = (projectId: string, sp: Space, sortOrder: number) => ({
  ...(isUuid(sp.id) ? { id: sp.id.toLowerCase() } : {}),
  projectId,
  type: sp.type,
  name: sp.name,
  length: sp.L,
  width: sp.W,
  doors: sp.doors,
  windows: sp.windows,
  keep: sp.keep,
  storey: sp.storey ?? 0,
  sortOrder,
});

const selRows = (spaceId: string, sel: Space["sel"]) =>
  Object.entries(sel)
    .filter((e): e is [string, Tier] => e[1] !== undefined)
    .map(([itemKey, tier]) => ({ spaceId, itemKey, tier }));

/** يضيف أحياز لمشروع. لو الـ id مستخدم في مشروع تاني بيرمي SpaceIdConflict. */
async function insertSpaces(
  tx: Tx,
  projectId: string,
  list: Space[],
  firstOrder = 0,
) {
  for (const [i, sp] of list.entries()) {
    const [row] = await tx
      .insert(spaces)
      .values(spaceRow(projectId, sp, firstOrder + i))
      .onConflictDoNothing({ target: spaces.id })
      .returning({ id: spaces.id });
    if (!row) throw new SpaceIdConflict();
    const sel = selRows(row.id, sp.sel);
    if (sel.length) await tx.insert(spaceSelections).values(sel);
  }
}

/** هل المشروع ده موجود ومملوك للمستخدم ده؟ (ولو جوه transaction بيقفل الصف لحد ما تخلص) */
async function owns(
  conn: Conn,
  projectId: string,
  ownerId: string,
  lock = false,
) {
  if (!isUuid(projectId)) return false;
  const q = conn
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, ownerId)));
  const [row] = lock ? await q.for("update") : await q;
  return !!row;
}

const touch = (conn: Conn, projectId: string) =>
  conn
    .update(projects)
    .set({ updatedAt: new Date() })
    .where(eq(projects.id, projectId));

// ---------- المشاريع ----------

/** يحفظ مشروع جديد بأحيازه واختياراته في خطوة واحدة (transaction) */
export async function createProject(
  db: Db,
  userId: string,
  project: Project,
  list: Space[],
): Promise<StoredProject> {
  const id = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(projects)
      .values({ userId, ...project })
      .returning({ id: projects.id });
    await insertSpaces(tx, row!.id, list);
    return row!.id;
  });
  return (await getProject(db, id))!;
}

/**
 * يقرا مشروع بأحيازه بنفس شكل المحرك. لو مش موجود يرجّع null.
 * لما يكون فيه `ownerId` بيرجّع المشروع بس لو بتاع المستخدم ده، عشان محدش يشوف شقة حد تاني.
 */
export async function getProject(
  db: Conn,
  id: string,
  ownerId?: string,
): Promise<StoredProject | null> {
  if (!isUuid(id)) return null;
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
  const sels = spaceRows.length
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
    updatedAt: p.updatedAt,
    project: {
      name: p.name,
      floor: p.floor,
      height: p.height,
      status: p.status,
      level: p.level,
      budget: p.budget,
      reserve: p.reserve,
      kind: p.kind,
      extras: p.extras as Extra[],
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
      storey: s.storey,
      sel: Object.fromEntries(
        sels.filter((x) => x.spaceId === s.id).map((x) => [x.itemKey, x.tier]),
      ),
    })),
  };
}

/** مشاريع المستخدم، الأحدث الأول */
export async function listProjects(
  db: Db,
  ownerId: string,
): Promise<ProjectSummary[]> {
  return db
    .select({
      id: projects.id,
      name: projects.name,
      updatedAt: projects.updatedAt,
      spaceCount: count(spaces.id),
    })
    .from(projects)
    .leftJoin(spaces, eq(spaces.projectId, projects.id))
    .where(eq(projects.userId, ownerId))
    .groupBy(projects.id)
    .orderBy(desc(projects.updatedAt));
}

/**
 * يستبدل الشقة كلها (الإعدادات والأحياز والاختيارات) بالنسخة اللي جاية من المتصفح.
 * ده اللي الواجهة بتستخدمه في المزامنة. بيرجّع null لو المشروع مش بتاع المستخدم.
 */
export async function replaceProject(
  db: Db,
  id: string,
  ownerId: string,
  input: { project: Project; spaces: Space[] },
): Promise<StoredProject | null> {
  return db.transaction(async (tx) => {
    if (!(await owns(tx, id, ownerId, true))) return null;
    await tx
      .update(projects)
      .set({ ...input.project, updatedAt: new Date() })
      .where(eq(projects.id, id));
    await tx.delete(spaces).where(eq(spaces.projectId, id));
    await insertSpaces(tx, id, input.spaces);
    return getProject(tx, id);
  });
}

/** يعدّل جزء من إعدادات الشقة */
export async function updateProject(
  db: Db,
  id: string,
  ownerId: string,
  patch: Partial<Project>,
) {
  if (!isUuid(id)) return null;
  const [row] = await db
    .update(projects)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(projects.id, id), eq(projects.userId, ownerId)))
    .returning({ id: projects.id });
  return row ? getProject(db, id) : null;
}

/** يمسح الشقة بكل أحيازها. بيرجّع false لو مش موجودة أو مش بتاعته. */
export async function deleteProject(db: Db, id: string, ownerId: string) {
  if (!isUuid(id)) return false;
  const rows = await db
    .delete(projects)
    .where(and(eq(projects.id, id), eq(projects.userId, ownerId)))
    .returning({ id: projects.id });
  return rows.length > 0;
}

// ---------- الأحياز ----------

/** يضيف حيز في آخر الشقة */
export async function addSpace(
  db: Db,
  projectId: string,
  ownerId: string,
  space: Space,
) {
  return db.transaction(async (tx) => {
    if (!(await owns(tx, projectId, ownerId, true))) return null;
    const [last] = await tx
      .select({ n: max(spaces.sortOrder) })
      .from(spaces)
      .where(eq(spaces.projectId, projectId));
    await insertSpaces(tx, projectId, [space], (last?.n ?? -1) + 1);
    await touch(tx, projectId);
    return getProject(tx, projectId);
  });
}

/** يعدّل حيز: أبعاده أو اسمه أو حمايته أو اختيارات خاماته (sel بيستبدل القديم كله) */
export async function updateSpace(
  db: Db,
  projectId: string,
  ownerId: string,
  spaceId: string,
  patch: Partial<Omit<Space, "id">>,
) {
  if (!isUuid(spaceId)) return null;
  return db.transaction(async (tx) => {
    if (!(await owns(tx, projectId, ownerId, true))) return null;
    const { sel, L, W, ...rest } = patch;
    const fields = {
      ...rest,
      ...(L !== undefined && { length: L }),
      ...(W !== undefined && { width: W }),
    };
    const where = and(eq(spaces.id, spaceId), eq(spaces.projectId, projectId));
    const [found] = Object.keys(fields).length
      ? await tx
          .update(spaces)
          .set(fields)
          .where(where)
          .returning({ id: spaces.id })
      : await tx.select({ id: spaces.id }).from(spaces).where(where);
    if (!found) return null;
    if (sel) {
      await tx
        .delete(spaceSelections)
        .where(eq(spaceSelections.spaceId, spaceId));
      const rows = selRows(spaceId, sel);
      if (rows.length) await tx.insert(spaceSelections).values(rows);
    }
    await touch(tx, projectId);
    return getProject(tx, projectId);
  });
}

/** يمسح حيز من الشقة */
export async function deleteSpace(
  db: Db,
  projectId: string,
  ownerId: string,
  spaceId: string,
) {
  if (!isUuid(spaceId)) return null;
  return db.transaction(async (tx) => {
    if (!(await owns(tx, projectId, ownerId, true))) return null;
    const rows = await tx
      .delete(spaces)
      .where(and(eq(spaces.id, spaceId), eq(spaces.projectId, projectId)))
      .returning({ id: spaces.id });
    if (!rows.length) return null;
    await touch(tx, projectId);
    return getProject(tx, projectId);
  });
}

/** أقصى طول لاسم الشقة (زي الواجهة) */
const NAME_MAX = 40;

/** اسم النسخة: "نسخة من شقة سموحة"، ولو طويل بيتقص */
export const copyName = (name: string) =>
  `نسخة من ${name}`.slice(0, NAME_MAX).trim();

/**
 * ينسخ شقة بكل أحيازها واختياراتها في شقة جديدة لنفس المستخدم (أكواد أحياز جديدة).
 * مفيد لو عايز يجرّب سيناريو تاني (مثلاً تشطيب فاخر) من غير ما يبوّظ الأصلية.
 */
export async function duplicateProject(
  db: Db,
  id: string,
  ownerId: string,
): Promise<StoredProject | null> {
  const source = await getProject(db, id, ownerId);
  if (!source) return null;
  return createProject(
    db,
    ownerId,
    { ...source.project, name: copyName(source.project.name) },
    source.spaces.map((s) => ({ ...s, id: randomUUID() })),
  );
}
