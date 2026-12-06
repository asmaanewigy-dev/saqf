import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { Db } from "./client";
import { getProject, type StoredProject } from "./projects";
import { listQuotes, type ProjectQuote } from "./quotes";
import { projects } from "./schema";
import { isUuid } from "./validate";

/*
 * مشاركة المقايسة بلينك (تاسك #30).
 * اللي معاه اللينك بيشوف الشقة وأحيازها وخاماتها بس (قراية بس):
 * من غير صاحبها، ولا الميزانية، ولا رقم الشقة في قاعدة البيانات.
 */

/** الرمز: 128 بت عشوائي، 22 حرف */
const newToken = () => randomBytes(16).toString("base64url");
const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
export const isShareToken = (t: string) => TOKEN_RE.test(t);

/** رمز المشاركة الحالي (أو null). لو الشقة مش بتاعته: undefined */
export async function shareStatus(db: Db, projectId: string, ownerId: string): Promise<string | null | undefined> {
  if (!isUuid(projectId)) return undefined;
  const [p] = await db
    .select({ token: projects.shareToken })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, ownerId)));
  return p ? p.token : undefined;
}

/** يعمل لينك مشاركة (أو يرجّع الموجود). لو الشقة مش بتاعته: null */
export async function shareProject(db: Db, projectId: string, ownerId: string): Promise<string | null> {
  const current = await shareStatus(db, projectId, ownerId);
  if (current === undefined) return null;
  if (current) return current;
  const [p] = await db
    .update(projects)
    .set({ shareToken: newToken() })
    .where(and(eq(projects.id, projectId), eq(projects.userId, ownerId)))
    .returning({ token: projects.shareToken });
  return p?.token ?? null;
}

/** يوقّف اللينك. اللينك القديم مبيرجعش يشتغل تاني حتى لو اتشاركت من جديد */
export async function unshareProject(db: Db, projectId: string, ownerId: string): Promise<boolean> {
  if (!isUuid(projectId)) return false;
  const rows = await db
    .update(projects)
    .set({ shareToken: null })
    .where(and(eq(projects.id, projectId), eq(projects.userId, ownerId)))
    .returning({ id: projects.id });
  return rows.length > 0;
}

/** الشقة المتشاركة زي ما اللي معاه اللينك يشوفها */
export interface SharedProject {
  project: Omit<StoredProject["project"], "budget" | "reserve">;
  spaces: StoredProject["spaces"];
  updatedAt: Date;
  /** عروض الموردين (عشان الإجمالي يطلع زي ما صاحب الشقة شايفه) */
  quotes: ProjectQuote[];
}

export async function sharedProject(db: Db, token: string): Promise<SharedProject | null> {
  if (!isShareToken(token)) return null;
  const [p] = await db
    .select({ id: projects.id, userId: projects.userId })
    .from(projects)
    .where(eq(projects.shareToken, token));
  if (!p) return null;
  const stored = await getProject(db, p.id, p.userId);
  if (!stored) return null;
  const { name, floor, height, status, level, kind, extras } = stored.project;
  return {
    project: { name, floor, height, status, level, kind, extras },
    spaces: stored.spaces,
    updatedAt: stored.updatedAt,
    quotes: (await listQuotes(db, p.id, p.userId)) ?? [],
  };
}
