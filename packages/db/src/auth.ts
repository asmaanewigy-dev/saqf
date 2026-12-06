import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { and, count, desc, eq, gt, gte, isNull, lt, or } from "drizzle-orm";
import type { Db } from "./client";
import type { Identifier } from "./identifier";
import { loginCodes, sessions, users } from "./schema";

/** الكود صالح 10 دقايق */
export const CODE_TTL_MS = 10 * 60 * 1000;
/** أقصى عدد محاولات غلط للكود الواحد */
export const MAX_CODE_ATTEMPTS = 5;
/** أقصى عدد أكواد لنفس الإيميل/الموبايل في الساعة */
export const MAX_CODES_PER_HOUR = 5;
/** الجلسة صالحة 30 يوم */
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export class AuthError extends Error {
  constructor(
    public readonly code:
      | "rate_limited"
      | "invalid_code"
      | "expired"
      | "too_many_attempts",
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const hashCode = (target: string, code: string) => sha256(`${target}:${code}`);

/**
 * يعمل كود دخول جديد من 6 أرقام ويخزن الـ hash بتاعه.
 * الكود نفسه بيرجع عشان يتبعت للمستخدم (إيميل أو SMS) ومش بيتخزن.
 * أي كود قديم لنفس الشخص بيتلغي.
 */
export async function createLoginCode(
  db: Db,
  id: Identifier,
  now = new Date(),
) {
  const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const [recent] = await db
    .select({ n: count() })
    .from(loginCodes)
    .where(
      and(eq(loginCodes.target, id.value), gte(loginCodes.createdAt, hourAgo)),
    );
  if (recent!.n >= MAX_CODES_PER_HOUR)
    throw new AuthError(
      "rate_limited",
      "طلبت أكواد كتير. استنى شوية وجرّب تاني.",
    );

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  await db.transaction(async (tx) => {
    await tx
      .update(loginCodes)
      .set({ consumedAt: now })
      .where(
        and(eq(loginCodes.target, id.value), isNull(loginCodes.consumedAt)),
      );
    await tx.insert(loginCodes).values({
      target: id.value,
      codeHash: hashCode(id.value, code),
      expiresAt: new Date(now.getTime() + CODE_TTL_MS),
      createdAt: now,
    });
  });
  return code;
}

/**
 * يتأكد من الكود. لو صح: بيلاقي المستخدم (أو يعمله لو أول مرة) ويفتح جلسة جديدة.
 * بيرجّع التوكن اللي هيتحط في الكوكي.
 */
export async function verifyLoginCode(
  db: Db,
  id: Identifier,
  code: string,
  now = new Date(),
) {
  const [row] = await db
    .select()
    .from(loginCodes)
    .where(and(eq(loginCodes.target, id.value), isNull(loginCodes.consumedAt)))
    .orderBy(desc(loginCodes.createdAt))
    .limit(1);
  if (!row) throw new AuthError("invalid_code", "الكود غلط. اطلب كود جديد.");
  if (row.expiresAt <= now)
    throw new AuthError("expired", "الكود خلص وقته. اطلب كود جديد.");
  if (row.attempts >= MAX_CODE_ATTEMPTS)
    throw new AuthError("too_many_attempts", "جرّبت كتير. اطلب كود جديد.");

  const expected = Buffer.from(row.codeHash, "hex");
  const given = Buffer.from(hashCode(id.value, code.trim()), "hex");
  if (!timingSafeEqual(expected, given)) {
    await db
      .update(loginCodes)
      .set({ attempts: row.attempts + 1 })
      .where(eq(loginCodes.id, row.id));
    const left = MAX_CODE_ATTEMPTS - row.attempts - 1;
    throw left > 0
      ? new AuthError("invalid_code", `الكود غلط. فاضلك ${left} محاولات.`)
      : new AuthError("too_many_attempts", "جرّبت كتير. اطلب كود جديد.");
  }

  return db.transaction(async (tx) => {
    // الكود بيتستخدم مرة واحدة بس، حتى لو طلبين وصلوا في نفس اللحظة
    const used = await tx
      .update(loginCodes)
      .set({ consumedAt: now })
      .where(and(eq(loginCodes.id, row.id), isNull(loginCodes.consumedAt)))
      .returning({ id: loginCodes.id });
    if (!used.length)
      throw new AuthError(
        "invalid_code",
        "الكود اتستخدم قبل كده. اطلب كود جديد.",
      );

    const column = id.kind === "email" ? users.email : users.phone;
    let [user] = await tx.select().from(users).where(eq(column, id.value));
    const isNew = !user;
    if (!user)
      [user] = await tx
        .insert(users)
        .values({ [id.kind]: id.value })
        .returning();

    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);
    await tx
      .insert(sessions)
      .values({
        id: sha256(token),
        userId: user!.id,
        expiresAt,
        createdAt: now,
      });
    return { user: user!, isNew, token, expiresAt };
  });
}

/** يرجّع صاحب الجلسة، أو null لو التوكن غلط أو الجلسة خلصت */
export async function getSessionUser(
  db: Db,
  token: string | undefined,
  now = new Date(),
) {
  if (!token) return null;
  const [row] = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, now)));
  return row?.user ?? null;
}

/** تسجيل خروج: يمسح الجلسة */
export async function deleteSession(db: Db, token: string) {
  await db.delete(sessions).where(eq(sessions.id, sha256(token)));
}

/** ينضّف الأكواد والجلسات اللي خلصت (ينفع يتشغل كل يوم) */
export async function purgeExpired(db: Db, now = new Date()) {
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db
    .delete(loginCodes)
    .where(
      or(lt(loginCodes.expiresAt, dayAgo), lt(loginCodes.consumedAt, dayAgo)),
    );
}
