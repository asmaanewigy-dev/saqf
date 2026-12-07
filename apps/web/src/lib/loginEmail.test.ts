import { describe, expect, it, vi } from "vitest";
import { emailConfig, loginEmail, sendLoginEmail } from "./loginEmail";

describe("login email", () => {
  it("needs both the key and the sender", () => {
    expect(emailConfig({})).toBeNull();
    expect(emailConfig({ RESEND_API_KEY: "re_x" })).toBeNull();
    expect(emailConfig({ RESEND_API_KEY: " re_x ", EMAIL_FROM: "سقف <login@saqf.app>" })).toEqual({ apiKey: "re_x", from: "سقف <login@saqf.app>" });
  });

  it("puts the code in the subject and the body", () => {
    const m = loginEmail("123456");
    expect(m.subject).toContain("123456");
    expect(m.text).toContain("123456");
    expect(m.html).toContain('dir="rtl"');
  });

  it("sends through Resend and reports failures", async () => {
    const ok = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(await sendLoginEmail({ apiKey: "re_x", from: "a@b.c" }, "user@example.com", "123456", ok as unknown as typeof fetch)).toBe(true);
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_x");
    expect(JSON.parse(init.body as string)).toMatchObject({ from: "a@b.c", to: ["user@example.com"] });

    const bad = async () => new Response("{}", { status: 422 });
    expect(await sendLoginEmail({ apiKey: "k", from: "f" }, "x@y.z", "1", bad as unknown as typeof fetch)).toBe(false);
    const down = async () => {
      throw new Error("offline");
    };
    expect(await sendLoginEmail({ apiKey: "k", from: "f" }, "x@y.z", "1", down as unknown as typeof fetch)).toBe(false);
  });
});
