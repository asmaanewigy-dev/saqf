"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Sheet, useToast } from "@/components/ui";
import { useFlat } from "@/state/FlatProvider";
import { api } from "@/state/sync";
import s from "./share.module.css";

/**
 * مشاركة المقايسة بلينك للمقاول أو المهندس (تاسك #30).
 * اللينك للقراية بس، وبيتحدّث لوحده لما تعدّل الشقة، وتقدر توقّفه في أي وقت.
 */
export function ShareButton({ disabled }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="blue" onClick={() => setOpen(true)} disabled={disabled}>
        شارك المقايسة
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} label="شارك المقايسة">
        {open && <ShareSheet onClose={() => setOpen(false)} />}
      </Sheet>
    </>
  );
}

type State = { step: "loading" } | { step: "off" } | { step: "on"; url: string } | { step: "error"; text: string };

const linkFor = (token: string) => `${window.location.origin}/s/${token}`;

function ShareSheet({ onClose }: { onClose: () => void }) {
  const { account, flat, flush } = useFlat();
  const toast = useToast();
  const signedIn = !!account?.user;
  const [state, setState] = useState<State>({ step: "loading" });
  const [busy, setBusy] = useState(false);
  const name = flat?.project.name ?? "شقتي";

  // الشقة لازم تتحفظ على الحساب الأول عشان اللينك يوصّل لآخر نسخة
  const projectId = async () => (await flush().catch(() => null)) ?? null;

  useEffect(() => {
    if (!signedIn) return;
    let stop = false;
    void (async () => {
      const id = await projectId();
      const res = id ? await api.share(id).catch(() => null) : null;
      if (stop) return;
      if (!res || res.status !== 200 || !res.data) return setState({ step: "error", text: "مقدرناش نوصل لحسابك. اتأكد من النت وجرّب تاني." });
      setState(res.data.token ? { step: "on", url: linkFor(res.data.token) } : { step: "off" });
    })();
    return () => {
      stop = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  const start = async () => {
    setBusy(true);
    const id = await projectId();
    const res = id ? await api.startShare(id).catch(() => null) : null;
    setBusy(false);
    if (!res?.data?.token) return setState({ step: "error", text: "مقدرناش نعمل اللينك. جرّب تاني." });
    setState({ step: "on", url: linkFor(res.data.token) });
  };

  const stopShare = async () => {
    setBusy(true);
    const id = await projectId();
    const res = id ? await api.stopShare(id).catch(() => null) : null;
    setBusy(false);
    if (!res || res.status !== 200) return toast("مقدرناش نوقّف اللينك. جرّب تاني.");
    setState({ step: "off" });
    toast("وقّفنا اللينك. اللي معاه مش هيقدر يفتحه تاني.");
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast("اتنسخ اللينك");
    } catch {
      toast("مقدرناش ننسخ. انسخه بإيدك من فوق.");
    }
  };

  const message = (url: string) => `مقايسة تشطيب ${name} على سقف:\n${url}`;

  return (
    <div className={s.sheet}>
      <div className={s.head}>
        <h2>شارك المقايسة</h2>
        <button className={s.close} onClick={onClose} aria-label="اقفل">
          ✕
        </button>
      </div>
      <p className={s.muted}>
        ابعتها للمقاول أو المهندس. اللي معاه اللينك يشوف الأحياز والخامات والكميات والأسعار بس، من غير ميزانيتك أو بياناتك،
        ومش هيقدر يعدّل حاجة.
      </p>

      {!signedIn ? (
        <div className={s.box}>
          <p>عشان تعمل لينك، لازم شقتك تكون متحفظة على حسابك. أو حمّل PDF وابعته.</p>
          <Link href="/login?next=/flat/estimate" className={s.loginBtn}>
            سجّل دخول
          </Link>
        </div>
      ) : state.step === "loading" ? (
        <p className={s.muted} role="status">
          لحظة…
        </p>
      ) : state.step === "error" ? (
        <p className={s.error} role="alert">
          {state.text}
        </p>
      ) : state.step === "off" ? (
        <Button variant="yellow" onClick={start} disabled={busy}>
          {busy ? "بنعمل اللينك…" : "اعمل لينك للمقايسة"}
        </Button>
      ) : (
        <>
          <label className={s.linkLabel}>
            اللينك
            <input className={s.link} value={state.url} readOnly dir="ltr" onFocus={(e) => e.currentTarget.select()} />
          </label>
          <div className={s.row}>
            <Button variant="outline" onClick={() => void copy(state.url)}>
              انسخ اللينك
            </Button>
            <a
              className={s.whatsapp}
              href={`https://wa.me/?text=${encodeURIComponent(message(state.url))}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              ابعت على واتساب
            </a>
          </div>
          {typeof navigator !== "undefined" && "share" in navigator && (
            <Button
              variant="outline"
              onClick={() => void navigator.share({ title: `مقايسة ${name}`, text: message(state.url) }).catch(() => {})}
            >
              شارك بطريقة تانية
            </Button>
          )}
          <p className={s.muted}>اللينك بيتحدّث لوحده لما تعدّل في الشقة.</p>
          <button className={s.stop} onClick={stopShare} disabled={busy}>
            وقّف اللينك
          </button>
        </>
      )}
    </div>
  );
}
