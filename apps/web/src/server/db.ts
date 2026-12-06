import "server-only";
import { createDb, type Db } from "@saqf/db";

// اتصال واحد بقاعدة البيانات لكل السيرفر (وبيفضل موجود مع إعادة التحميل وقت التطوير)
const g = globalThis as unknown as { saqfDb?: Db };

/** قاعدة البيانات، أو null لو DATABASE_URL مش متحدد (الموقع بيشتغل على الجهاز بس) */
export function getDb(): Db | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  g.saqfDb ??= createDb(url, { max: 5 }).db;
  return g.saqfDb;
}
