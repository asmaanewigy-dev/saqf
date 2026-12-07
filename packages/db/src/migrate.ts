// npm run db:migrate -w @saqf/db — يطبّق الـ migrations على DATABASE_URL
import { createDb } from "./client";
import { seedCatalog } from "./catalog";
import { migrateDb } from "./migrations";

const url = process.env.DATABASE_URL;
// على Vercel: نسخ المعاينة (preview) ممكن تبقى من غير قاعدة بيانات، فبنعدّي من غير خطأ
if (!url && process.argv.includes("--if-configured")) {
  console.log("DATABASE_URL مش متحدد: مفيش migrations");
  process.exit(0);
}
if (!url) throw new Error("لازم تحدد DATABASE_URL");
const { db, close } = createDb(url);
await migrateDb(db);
// بنود الكتالوج الجديدة (زي بنود الفلل في تاسك #31) بتتضاف بأسعارها المبدئية.
// اللي موجود مش بيتغير، فأسعار لوحة الإدارة بتفضل زي ما هي.
await seedCatalog(db);
await close();
console.log("✓ قاعدة البيانات محدّثة");
