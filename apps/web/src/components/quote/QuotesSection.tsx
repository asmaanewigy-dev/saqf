"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Supplier, SupplierRequest } from "@saqf/engine";
import { Button, Sheet, useToast } from "@/components/ui";
import { formatDateAr, formatInt } from "@/lib/format";
import { useFlat } from "@/state/FlatProvider";
import { api, type QuoteItem } from "@/state/sync";
import s from "./quote.module.css";

/**
 * عروض الموردين في المقايسة (تاسك #27): طلب عروض أسعار، وحالة كل طلب.
 * كل مورد بيوصله بنوده وكمياته بس، من غير اسمك أو رقمك أو ميزانيتك.
 */
export function QuotesSection({ bySup, suppliers }: { bySup: Record<string, SupplierRequest>; suppliers: Record<string, Supplier> }) {
  const { flat, account } = useFlat();
  const [quotes, setQuotes] = useState<QuoteItem[]>([]);
  const [open, setOpen] = useState(false);
  const serverId = flat?.serverId;
  const signedIn = !!account?.user;

  useEffect(() => {
    if (!signedIn || !serverId) return setQuotes([]);
    let cancelled = false;
    api
      .quotes(serverId)
      .then((r) => {
        if (!cancelled && r.status === 200 && r.data) setQuotes(r.data.quotes);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [signedIn, serverId]);

  return (
    <>
      {quotes.length > 0 && (
        <section className={s.list} aria-label="عروض الموردين">
          <h2>عروض الموردين</h2>
          {quotes.map((q) => (
            <div key={q.id} className={`${s.card} ${q.status === "wait" ? s.wait : ""}`}>
              <div>
                <b>{q.supplier.name}</b>
                <small>
                  {q.supplier.area} · <span className="n">{q.items}</span> بند · اتبعت {formatDateAr(q.sentAt)}
                </small>
              </div>
              <span className={`${s.tag} ${q.status === "ok" ? s.ok : ""}`}>{q.status === "ok" ? "عرض مؤكد" : "مستني الرد"}</span>
            </div>
          ))}
        </section>
      )}
      <Button variant="yellow" onClick={() => setOpen(true)} className={s.noPrint}>
        اطلب عروض أسعار
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} label="اطلب عروض أسعار">
        {open && (
          <RequestSheet
            bySup={bySup}
            suppliers={suppliers}
            sent={new Set(quotes.map((q) => q.supplier.code))}
            signedIn={signedIn}
            onClose={() => setOpen(false)}
            onSent={setQuotes}
          />
        )}
      </Sheet>
    </>
  );
}

function RequestSheet({
  bySup,
  suppliers,
  sent,
  signedIn,
  onClose,
  onSent,
}: {
  bySup: Record<string, SupplierRequest>;
  suppliers: Record<string, Supplier>;
  sent: Set<string>;
  signedIn: boolean;
  onClose: () => void;
  onSent: (q: QuoteItem[]) => void;
}) {
  const { flush } = useFlat();
  const toast = useToast();
  const codes = Object.keys(bySup);
  // اللي ما اتبعتلوش قبل كده بيبقى متعلّم من الأول
  const [pick, setPick] = useState<string[]>(() => codes.filter((c) => !sent.has(c)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async () => {
    if (!pick.length) return setError("اختار مورد واحد على الأقل.");
    setBusy(true);
    setError("");
    const id = await flush().catch(() => null);
    if (!id) {
      setBusy(false);
      return setError("شقتك لسه ما اتحفظتش على حسابك. اتأكد من النت وجرّب تاني.");
    }
    const res = await api.requestQuotes(id, pick).catch(() => null);
    setBusy(false);
    if (!res || res.status !== 201 || !res.data?.quotes) return setError(res?.data?.error ?? "مقدرناش نبعت الطلب. جرّب تاني.");
    onSent(res.data.quotes);
    toast(pick.length === 1 ? "اتبعت الطلب للمورد" : `اتبعت الطلب لـ ${pick.length} موردين`);
    onClose();
  };

  return (
    <div className={s.sheet}>
      <div className={s.head}>
        <h2>اطلب عروض أسعار</h2>
        <button className={s.close} onClick={onClose} aria-label="اقفل">
          ✕
        </button>
      </div>
      <p className={s.muted}>كل مورد هيوصله بنوده وكمياته بس (من غير اسمك أو رقمك أو ميزانيتك)، ويرد بعرض مؤكد ومدة صلاحية.</p>

      {!signedIn ? (
        <div className={s.login}>
          <p>عشان الموردين يقدروا يردوا عليك، لازم شقتك تكون متحفظة على حسابك.</p>
          <Link href="/login?next=/flat/estimate" className={s.loginBtn}>
            سجّل دخول
          </Link>
        </div>
      ) : codes.length === 0 ? (
        <p className={s.muted}>ضيف أحياز لشقتك الأول عشان يبقى فيه بنود تتطلب.</p>
      ) : (
        <>
          {codes.map((code) => {
            const v = bySup[code]!;
            const sup = suppliers[code];
            return (
              <label key={code} className={s.option}>
                <input
                  type="checkbox"
                  checked={pick.includes(code)}
                  onChange={(e) => setPick((p) => (e.target.checked ? [...p, code] : p.filter((x) => x !== code)))}
                />
                <span>
                  <b>{sup?.name ?? code}</b> <small>{sup?.area}</small>
                  <br />
                  <small>
                    <span className="n">{v.lines.length}</span> بند · خامات تقديرية <span className="n">{formatInt(v.est)}</span>
                    {sent.has(code) && " · اتبعتله قبل كده"}
                  </small>
                </span>
              </label>
            );
          })}
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button variant="yellow" onClick={() => void send()} disabled={busy}>
            {busy ? "بنبعت…" : "ابعت الطلب"}
          </Button>
        </>
      )}
    </div>
  );
}
