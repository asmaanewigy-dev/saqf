import { sql } from "drizzle-orm";
import { createDb } from "../src";
import { migrateDb } from "../src/migrations";

/** رابط قاعدة الاختبار. لو مش موجود، اختبارات قاعدة البيانات بتتخطى. */
export const TEST_URL = process.env.TEST_DATABASE_URL;

/** يمسح قاعدة الاختبار ويبنيها من الأول بكل الـ migrations */
export async function freshDb() {
  const conn = createDb(TEST_URL!);
  await conn.db.execute(
    sql`drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;`,
  );
  await migrateDb(conn.db);
  return conn;
}
