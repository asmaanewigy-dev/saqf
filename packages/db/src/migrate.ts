// npm run db:migrate -w @saqf/db — يطبّق الـ migrations على DATABASE_URL
import { createDb } from "./client";
import { migrateDb } from "./migrations";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("لازم تحدد DATABASE_URL");
const { db, close } = createDb(url);
await migrateDb(db);
await close();
console.log("✓ قاعدة البيانات محدّثة");
