import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AuthError,
  CODE_TTL_MS,
  createLoginCode,
  deleteSession,
  getSessionUser,
  MAX_CODE_ATTEMPTS,
  parseIdentifier,
  purgeExpired,
  schema,
  SESSION_TTL_MS,
  verifyLoginCode,
  type Db,
  type Identifier,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

const email = parseIdentifier("asmaa@example.com")!;
const phone = parseIdentifier("01012345678")!;
const t0 = new Date("2026-12-06T10:00:00Z");
const later = (ms: number) => new Date(t0.getTime() + ms);
const minutes = (n: number) => n * 60 * 1000;

/** كود غلط مضمون (مختلف عن الصح) */
const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

const failsWith = async (p: Promise<unknown>, code: AuthError["code"]) => {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(AuthError);
  expect((err as AuthError).code).toBe(code);
};

describe.skipIf(!TEST_URL)("login with a one-time code", () => {
  let db: Db;
  let close: () => Promise<void>;
  beforeAll(async () => ({ db, close } = await freshDb()));
  afterAll(() => close());

  it("first login creates the user and a working session", async () => {
    const code = await createLoginCode(db, email, t0);
    expect(code).toMatch(/^\d{6}$/);
    const res = await verifyLoginCode(db, email, code, later(minutes(1)));
    expect(res.isNew).toBe(true);
    expect(res.user.email).toBe("asmaa@example.com");
    expect(res.user.phone).toBeNull();
    expect(res.expiresAt).toEqual(later(minutes(1) + SESSION_TTL_MS));

    const me = await getSessionUser(db, res.token, later(minutes(2)));
    expect(me?.id).toBe(res.user.id);
  });

  it("second login finds the same user", async () => {
    const code = await createLoginCode(db, email, later(minutes(5)));
    const res = await verifyLoginCode(db, email, code, later(minutes(6)));
    expect(res.isNew).toBe(false);
    const [count] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, "asmaa@example.com"));
    expect(count).toBeDefined();
    expect((await db.select().from(schema.users)).length).toBe(1);
  });

  it("works with a phone number too", async () => {
    const code = await createLoginCode(db, phone, t0);
    const res = await verifyLoginCode(
      db,
      parseIdentifier("+20 101 234 5678")!,
      code,
      later(1000),
    );
    expect(res.user.phone).toBe("+201012345678");
    expect(res.user.email).toBeNull();
  });

  it("does not store the code itself", async () => {
    const id = parseIdentifier("plain@example.com")!;
    const code = await createLoginCode(db, id, t0);
    const rows = await db
      .select()
      .from(schema.loginCodes)
      .where(eq(schema.loginCodes.target, id.value));
    expect(rows.every((r) => !r.codeHash.includes(code))).toBe(true);
  });

  it("a code works only once", async () => {
    const id = parseIdentifier("once@example.com")!;
    const code = await createLoginCode(db, id, t0);
    await verifyLoginCode(db, id, code, later(1000));
    await failsWith(verifyLoginCode(db, id, code, later(2000)), "invalid_code");
  });

  it("a new code cancels the old one", async () => {
    const id = parseIdentifier("twice@example.com")!;
    const first = await createLoginCode(db, id, t0);
    const second = await createLoginCode(db, id, later(1000));
    if (first !== second)
      await failsWith(
        verifyLoginCode(db, id, first, later(2000)),
        "invalid_code",
      );
    await expect(
      verifyLoginCode(db, id, second, later(3000)),
    ).resolves.toMatchObject({ isNew: true });
  });

  it("codes expire after 10 minutes", async () => {
    const id = parseIdentifier("late@example.com")!;
    const code = await createLoginCode(db, id, t0);
    await failsWith(
      verifyLoginCode(db, id, code, later(CODE_TTL_MS)),
      "expired",
    );
  });

  it("locks the code after too many wrong tries, even if the right one comes after", async () => {
    const id = parseIdentifier("guess@example.com")!;
    const code = await createLoginCode(db, id, t0);
    for (let i = 1; i < MAX_CODE_ATTEMPTS; i++)
      await failsWith(
        verifyLoginCode(db, id, wrong(code), later(i)),
        "invalid_code",
      );
    await failsWith(
      verifyLoginCode(db, id, wrong(code), later(10)),
      "too_many_attempts",
    );
    await failsWith(
      verifyLoginCode(db, id, code, later(20)),
      "too_many_attempts",
    );
  });

  it("limits how many codes one person can request per hour", async () => {
    const id: Identifier = parseIdentifier("spam@example.com")!;
    for (let i = 0; i < 5; i++)
      await createLoginCode(db, id, later(minutes(i)));
    await failsWith(createLoginCode(db, id, later(minutes(6))), "rate_limited");
    await expect(createLoginCode(db, id, later(minutes(61)))).resolves.toMatch(
      /^\d{6}$/,
    );
  });

  it("no code requested means invalid", async () => {
    await failsWith(
      verifyLoginCode(db, parseIdentifier("never@example.com")!, "123456", t0),
      "invalid_code",
    );
  });

  it("sessions expire, can be logged out, and reject bad tokens", async () => {
    const id = parseIdentifier("session@example.com")!;
    const code = await createLoginCode(db, id, t0);
    const { token } = await verifyLoginCode(db, id, code, t0);
    expect(
      await getSessionUser(db, token, later(SESSION_TTL_MS - 1)),
    ).not.toBeNull();
    expect(await getSessionUser(db, token, later(SESSION_TTL_MS))).toBeNull();
    expect(await getSessionUser(db, "made-up-token", t0)).toBeNull();
    expect(await getSessionUser(db, undefined, t0)).toBeNull();

    await deleteSession(db, token);
    expect(await getSessionUser(db, token, t0)).toBeNull();
  });

  it("stores only a hash of the session token", async () => {
    const id = parseIdentifier("hash@example.com")!;
    const { token } = await verifyLoginCode(
      db,
      id,
      await createLoginCode(db, id, t0),
      t0,
    );
    const rows = await db.select().from(schema.sessions);
    expect(rows.some((r) => r.id === token)).toBe(false);
  });

  it("cleans up old codes and sessions", async () => {
    await purgeExpired(db, later(SESSION_TTL_MS + minutes(60 * 25)));
    expect(await db.select().from(schema.sessions)).toEqual([]);
    expect(await db.select().from(schema.loginCodes)).toEqual([]);
  });
});
