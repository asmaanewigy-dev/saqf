// npm run db:seed -w @saqf/db — يملا قاعدة البيانات بالكتالوج والشقة التجريبية
import { createDb } from "./client";
import { seedDemo } from "./seed";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("لازم تحدد DATABASE_URL");
const { db, close } = createDb(url);
const user = await seedDemo(db);
await close();
console.log(`✓ البيانات التجريبية جاهزة (المستخدم: ${user.email})`);
