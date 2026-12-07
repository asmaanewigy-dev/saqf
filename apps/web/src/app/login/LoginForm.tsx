"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui";
import s from "./login.module.css";

/** بعد كام ثانية يقدر يطلب كود تاني */
const RESEND_AFTER = 30;

type Sent = { sentTo: string; kind: "email" | "phone"; devCode?: string };

async function post<T>(
  url: string,
  body: unknown,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    return res.ok
      ? { ok: true, data }
      : { ok: false, error: data.error ?? "حصلت مشكلة. جرّب تاني." };
  } catch {
    return {
      ok: false,
      error: "مفيش اتصال بالإنترنت. اتأكد من النت وجرّب تاني.",
    };
  }
}

/** الرجوع بعد الدخول: لصفحة جوه الموقع بس */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/flat";
}

/** تسجيل الدخول بكود بيتبعت على الإيميل أو الموبايل (تاسك #21) */
export function LoginForm({ phone }: { phone: boolean }) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (sent) codeRef.current?.focus();
  }, [sent]);

  const requestCode = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!identifier.trim()) return setError(phone ? "اكتب إيميلك أو رقم موبايلك." : "اكتب إيميلك.");
    setBusy(true);
    setError("");
    const res = await post<Sent>("/api/auth/request", { identifier });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSent(res.data);
    setCode("");
    setWait(RESEND_AFTER);
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return setError("الكود 6 أرقام.");
    setBusy(true);
    setError("");
    const res = await post("/api/auth/verify", { identifier, code });
    if (!res.ok) {
      setBusy(false);
      return setError(res.error);
    }
    router.replace(nextPath());
    router.refresh();
  };

  return (
    <main className={s.page}>
      <section className={s.hero}>
        <div className={s.bar}>
          <Link href="/" className={s.brand}>
            <Logo />
            <b>سقف</b>
          </Link>
        </div>
        <h1 className={s.title}>{sent ? "اكتب الكود" : "سجّل دخولك"}</h1>
        <p className={s.lead}>
          {sent ? (
            <>
              بعتنالك كود من 6 أرقام على {sent.kind === "email" ? "الإيميل" : "الموبايل"}{" "}
              <span className="n">{sent.sentTo}</span>
            </>
          ) : (
            "عشان شقتك تتحفظ على حسابك وتفتحها من أي جهاز. مش محتاج باسورد."
          )}
        </p>
      </section>

      {!sent ? (
        <form className={s.form} onSubmit={requestCode} noValidate>
          <div>
            <label htmlFor="identifier" className={s.label}>
              {phone ? "الإيميل أو رقم الموبايل" : "الإيميل"}
            </label>
            <input
              id="identifier"
              className={s.input}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              placeholder={phone ? "01012345678 أو name@mail.com" : "name@mail.com"}
              inputMode={phone ? undefined : "email"}
              dir="auto"
              aria-invalid={!!error}
              aria-describedby={error ? "login-error" : undefined}
              autoFocus
            />
          </div>
          {error && (
            <p id="login-error" className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" variant="strong" disabled={busy}>
            {busy ? "بنبعت…" : "ابعتلي كود"}
          </Button>
          <p className={s.skip}>
            أو <Link href="/flat">كمّل من غير حساب</Link> (شقتك هتتحفظ على
            الجهاز ده بس)
          </p>
        </form>
      ) : (
        <form className={s.form} onSubmit={verify} noValidate>
          {sent.devCode && (
            <div className={s.dev} role="note">
              وضع التجربة: الكود هو <b className="n">{sent.devCode}</b>. في
              النسخة الحقيقية هيوصلك في رسالة.
            </div>
          )}
          <div>
            <label htmlFor="code" className={s.label}>
              الكود
            </label>
            <input
              ref={codeRef}
              id="code"
              className={`${s.input} ${s.code}`}
              value={code}
              onChange={(e) => {
                const latin = e.target.value.replace(/[٠-٩]/g, (d) =>
                  String(d.charCodeAt(0) - 0x660),
                );
                setCode(latin.replace(/\D/g, "").slice(0, 6));
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              aria-invalid={!!error}
              aria-describedby={error ? "code-error" : undefined}
            />
          </div>
          {error && (
            <p id="code-error" className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" variant="strong" disabled={busy}>
            {busy ? "لحظة…" : "ادخل"}
          </Button>
          <div className={s.links}>
            <button
              type="button"
              className={s.link}
              onClick={() => {
                setSent(null);
                setError("");
              }}
            >
              غيّر {sent.kind === "email" ? "الإيميل" : "الرقم"}
            </button>
            <button
              type="button"
              className={s.link}
              disabled={wait > 0 || busy}
              onClick={() => requestCode()}
            >
              {wait > 0 ? (
                <>
                  ابعت كود تاني بعد <span className="n">{wait}</span> ث
                </>
              ) : (
                "ابعت كود تاني"
              )}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
