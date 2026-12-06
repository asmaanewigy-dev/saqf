// npm run db:migrate -w @saqf/db — يطبّق الـ migrations على DATABASE_URL
import { createDb } from "./client";
import { seedCatalog } from "./catalog";
import { migrateDb } from "./migrations";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("لازم تحدد DATABASE_URL");
const { db, close } = createDb(url);
await migrateDb(db);
// بنود الكتالوج الجديدة (زي بنود الفلل في تاسك #31) بتتضاف بأسعارها المبدئية.
// اللي موجود مش بيتغير، فأسعار لوحة الإدارة بتفضل زي ما هي.
await seedCatalog(db);
await close();
console.log("✓ قاعدة البيانات محدّثة");
