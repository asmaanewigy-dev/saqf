// منفصل عن index.ts عشان الموقع ميحتاجش يقرا ملفات الـ migrations من الديسك
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { fileURLToPath } from "node:url";
import type { Db } from "./client";

/** فولدر الـ migrations (ملفات SQL متولدة من schema.ts بـ npm run db:generate) */
export const MIGRATIONS_DIR = fileURLToPath(
  new URL("../drizzle", import.meta.url),
);

/** يطبّق كل الـ migrations اللي لسه ما اتطبقتش */
export function migrateDb(db: Db) {
  return migrate(db, { migrationsFolder: MIGRATIONS_DIR });
}
