import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { fileURLToPath } from "node:url";
import pg from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

/** فولدر الـ migrations (ملفات SQL متولدة من schema.ts بـ npm run db:generate) */
export const MIGRATIONS_DIR = fileURLToPath(
  new URL("../drizzle", import.meta.url),
);

/** يفتح اتصال بقاعدة البيانات. لازم تقفله بـ close() لما تخلص. */
export function createDb(url: string) {
  const pool = new pg.Pool({ connectionString: url });
  const db: Db = drizzle(pool, { schema });
  return { db, close: () => pool.end() };
}

/** يطبّق كل الـ migrations اللي لسه ما اتطبقتش */
export function migrateDb(db: Db) {
  return migrate(db, { migrationsFolder: MIGRATIONS_DIR });
}
