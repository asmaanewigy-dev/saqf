import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

/** يفتح اتصال بقاعدة البيانات. لازم تقفله بـ close() لما تخلص. */
export function createDb(url: string, options: { max?: number } = {}) {
  const pool = new pg.Pool({ connectionString: url, max: options.max });
  const db: Db = drizzle(pool, { schema });
  return { db, close: () => pool.end() };
}

/** يتأكد إن قاعدة البيانات بترد (للمراقبة) */
export async function ping(db: Db) {
  await db.execute(sql`select 1`);
}
