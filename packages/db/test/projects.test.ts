import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoProject, demoSpaces, type Space } from "@saqf/engine";
import {
  addSpace,
  createProject,
  createUser,
  deleteProject,
  deleteSpace,
  getProject,
  listProjects,
  replaceProject,
  seedCatalog,
  SpaceIdConflict,
  updateProject,
  updateSpace,
  type Db,
} from "../src";
import { freshDb, TEST_URL } from "./fresh-db";

const withUuids = (): Space[] =>
  demoSpaces().map((s) => ({ ...s, id: randomUUID() }));

describe.skipIf(!TEST_URL)("projects CRUD", () => {
  let db: Db;
  let close: () => Promise<void>;
  let me: string;
  let other: string;

  beforeAll(async () => {
    ({ db, close } = await freshDb());
    await seedCatalog(db);
    me = (await createUser(db, { email: "me@example.com" })).id;
    other = (await createUser(db, { email: "other@example.com" })).id;
  });
  afterAll(() => close());

  it("keeps the space ids the browser made", async () => {
    const spaces = withUuids();
    const p = await createProject(db, me, demoProject(), spaces);
    expect(p.spaces.map((s) => s.id)).toEqual(spaces.map((s) => s.id));
    expect(p.spaces).toEqual(spaces);
  });

  it("lists only my projects, newest first, with space counts", async () => {
    const a = await createProject(db, me, { ...demoProject(), name: "أ" }, []);
    await createProject(
      db,
      other,
      { ...demoProject(), name: "بتاع حد تاني" },
      [],
    );
    const b = await createProject(
      db,
      me,
      { ...demoProject(), name: "ب" },
      withUuids().slice(0, 2),
    );
    const list = await listProjects(db, me);
    expect(list.slice(0, 2).map((x) => [x.id, x.spaceCount])).toEqual([
      [b.id, 2],
      [a.id, 0],
    ]);
    expect(list.every((x) => x.name !== "بتاع حد تاني")).toBe(true);
  });

  it("replaces the whole flat in one go", async () => {
    const p = await createProject(db, me, demoProject(), withUuids());
    const next = withUuids().slice(0, 3);
    next[0]!.sel = { floorTile: "lux" };
    next[1]!.keep = true;
    const project = { ...demoProject(), name: "اتغيرت", budget: 400000 };
    const saved = await replaceProject(db, p.id, me, { project, spaces: next });
    expect(saved?.project).toEqual(project);
    expect(saved?.spaces).toEqual(next);
    expect(saved!.updatedAt.getTime()).toBeGreaterThanOrEqual(
      p.updatedAt.getTime(),
    );

    // نفس الأحياز تاني (نفس الـ ids) عادي
    await expect(
      replaceProject(db, p.id, me, { project, spaces: next }),
    ).resolves.not.toBeNull();
  });

  it("someone else cannot read, replace, edit or delete my flat", async () => {
    const p = await createProject(db, me, demoProject(), withUuids());
    expect(await getProject(db, p.id, other)).toBeNull();
    expect(
      await replaceProject(db, p.id, other, {
        project: demoProject(),
        spaces: [],
      }),
    ).toBeNull();
    expect(await updateProject(db, p.id, other, { name: "اتسرقت" })).toBeNull();
    expect(await deleteProject(db, p.id, other)).toBe(false);
    expect(await addSpace(db, p.id, other, withUuids()[0]!)).toBeNull();
    expect(
      await updateSpace(db, p.id, other, p.spaces[0]!.id, { name: "x" }),
    ).toBeNull();
    expect(await deleteSpace(db, p.id, other, p.spaces[0]!.id)).toBeNull();
    expect(await getProject(db, p.id, me)).toEqual(p);
  });

  it("cannot steal a space id from another flat", async () => {
    const theirs = await createProject(db, other, demoProject(), withUuids());
    const mine = await createProject(db, me, demoProject(), []);
    const stolen = { ...theirs.spaces[0]!, name: "حيز مسروق" };
    await expect(
      replaceProject(db, mine.id, me, {
        project: demoProject(),
        spaces: [stolen],
      }),
    ).rejects.toBeInstanceOf(SpaceIdConflict);
    await expect(addSpace(db, mine.id, me, stolen)).rejects.toBeInstanceOf(
      SpaceIdConflict,
    );
    // ولا حاجة اتغيرت عند أي حد
    expect((await getProject(db, theirs.id))!.spaces).toEqual(theirs.spaces);
    expect((await getProject(db, mine.id))!.spaces).toEqual([]);
  });

  it("edits project settings", async () => {
    const p = await createProject(db, me, demoProject(), []);
    const r = await updateProject(db, p.id, me, {
      budget: 300000,
      reserve: false,
    });
    expect(r?.project).toEqual({
      ...demoProject(),
      budget: 300000,
      reserve: false,
    });
  });

  it("adds, edits and deletes spaces", async () => {
    const p = await createProject(
      db,
      me,
      demoProject(),
      withUuids().slice(0, 2),
    );
    const extra = { ...withUuids()[3]!, sel: { floorTile: "eco" as const } };

    const added = await addSpace(db, p.id, me, extra);
    expect(added!.spaces.at(-1)).toEqual(extra);

    const edited = await updateSpace(db, p.id, me, extra.id, {
      L: 5,
      W: 4.5,
      name: "اتغير",
      sel: { wallPaint: "lux" },
    });
    expect(edited!.spaces.at(-1)).toEqual({
      ...extra,
      L: 5,
      W: 4.5,
      name: "اتغير",
      sel: { wallPaint: "lux" },
    });

    const onlySel = await updateSpace(db, p.id, me, extra.id, { sel: {} });
    expect(onlySel!.spaces.at(-1)!.sel).toEqual({});

    const removed = await deleteSpace(db, p.id, me, extra.id);
    expect(removed!.spaces.map((s) => s.id)).toEqual(p.spaces.map((s) => s.id));
    expect(await deleteSpace(db, p.id, me, extra.id)).toBeNull();
    expect(
      await updateSpace(db, p.id, me, randomUUID(), { name: "x" }),
    ).toBeNull();
  });

  it("deletes a flat with everything in it", async () => {
    const p = await createProject(db, me, demoProject(), withUuids());
    expect(await deleteProject(db, p.id, me)).toBe(true);
    expect(await getProject(db, p.id)).toBeNull();
    expect(await deleteProject(db, p.id, me)).toBe(false);
    expect(await deleteProject(db, "not-a-uuid", me)).toBe(false);
  });
});
