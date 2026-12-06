import { eq } from "drizzle-orm";
import { demoProject, demoSpaces } from "@saqf/engine";
import { seedCatalog } from "./catalog";
import type { Db } from "./client";
import { createProject, createUser } from "./projects";
import { projects, users } from "./schema";

export const DEMO_USER_EMAIL = "demo@saqf.local";

/** الكتالوج التجريبي + مستخدم تجريبي عنده "شقة سموحة". آمن لو اتشغل أكتر من مرة. */
export async function seedDemo(db: Db) {
  await seedCatalog(db);
  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, DEMO_USER_EMAIL));
  user ??= await createUser(db, {
    email: DEMO_USER_EMAIL,
    name: "مستخدم تجريبي",
  });
  const [existing] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.userId, user.id));
  if (!existing) await createProject(db, user.id, demoProject(), demoSpaces());
  return user;
}
