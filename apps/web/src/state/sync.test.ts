import { describe, expect, it } from "vitest";
import { demoFlat, newFlat } from "./flat";
import { fromServer, payload, startAction } from "./sync";

describe("startAction", () => {
  const synced = { ...demoFlat(), serverId: "p1", dirty: false };

  it("loads the server copy when nothing changed on this device", () => {
    expect(startAction(synced, "p2")).toEqual({ kind: "load", id: "p1" });
  });

  it("pushes local changes that were not saved yet (e.g. made offline)", () => {
    expect(startAction({ ...synced, dirty: true }, "p2")).toEqual({
      kind: "push",
    });
  });

  it("keeps work done before logging in by saving it to the account", () => {
    expect(startAction(demoFlat(), "p2")).toEqual({ kind: "push" });
  });

  it("opens the latest flat on a new device", () => {
    expect(startAction(null, "p2")).toEqual({ kind: "load", id: "p2" });
    expect(startAction(newFlat(), "p2")).toEqual({ kind: "load", id: "p2" });
  });

  it("does nothing for a brand new account with an untouched empty flat", () => {
    expect(startAction(null, undefined)).toEqual({ kind: "none" });
    expect(startAction(newFlat(), undefined)).toEqual({ kind: "none" });
  });

  it("saves an edited empty flat for a new account", () => {
    expect(startAction({ ...newFlat(), dirty: true }, undefined)).toEqual({
      kind: "push",
    });
  });
});

describe("payload / fromServer", () => {
  it("sends only the project and spaces", () => {
    const f = { ...demoFlat(), serverId: "p1", dirty: true };
    expect(Object.keys(payload(f))).toEqual(["project", "spaces"]);
  });

  it("keeps local quotes and marks the copy as saved", () => {
    const local = {
      ...demoFlat(),
      quotes: { s1: { status: "wait" as const } },
    };
    const f = fromServer(
      { id: "p9", updatedAt: "", project: local.project, spaces: local.spaces },
      local,
    );
    expect(f).toEqual({
      project: local.project,
      spaces: local.spaces,
      quotes: local.quotes,
      serverId: "p9",
    });
    expect(f.dirty).toBeUndefined();
  });
});
