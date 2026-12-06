"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Supplier, SupplierRequest } from "@saqf/engine";
import { compareOffer, quoteState, type QuoteState } from "@/lib/quotes";
import { Button, Sheet, useToast } from "@/components/ui";
import { formatDateAr, formatInt, offerEnds } from "@/lib/format";
import { useFlat } from "@/state/FlatProvider";
import { api, type QuoteItem } from "@/state/sync";
import s from "./quote.module.css";

/**
 * عروض الموردين في المقايسة (تاسك #27): طلب عروض أسعار، وحالة كل طلب.
 * كل مورد بيوصله بنوده وكمياته بس، من غير اسمك أو رقمك أو ميزانيتك.
 */
export function QuotesSection({ bySup, suppliers }: { bySup: Record<string, SupplierRequest>; suppliers: Record<string, Supplier> }) {
  const { account, quotes, refreshQuotes, markQuotesSeen } = useFlat();
  const [open, setOpen] = useState(false);
  const signedIn = !!account?.user;

  // المستخدم فاتح المقايسة وشايف العروض: يبقى شاف الردود الجديدة
  useEffect(() => {
    if (quotes.length) markQuotesSeen();
  }, [quotes, markQuotesSeen]);

  return (
    <>
      {quotes.length > 0 && (
        <section className={s.list} aria-label="عروض الموردين">
          <h2>عروض الموردين</h2>
          {quotes.map((q) => (
            <QuoteCard key={q.id} q={q} current={bySup[q.supplier.code]} />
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
            replied={new Set(quotes.filter((q) => q.reply).map((q) => q.supplier.code))}
            signedIn={signedIn}
            onClose={() => setOpen(false)}
            onSent={(list) => void refreshQuotes(list)}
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
  replied,
  signedIn,
  onClose,
  onSent,
}: {
  bySup: Record<string, SupplierRequest>;
  suppliers: Record<string, Supplier>;
  sent: Set<string>;
  replied: Set<string>;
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
                    {sent.has(code) && !replied.has(code) && " · اتبعتله قبل كده"}
                  </small>
                  {replied.has(code) && pick.includes(code) && (
                    <small className={s.warn}>رد عليك بعرض. لو بعتّله تاني، عرضه هيتلغي ويرد من جديد بالكميات الحالية.</small>
                  )}
                  {replied.has(code) && !pick.includes(code) && <small> · رد بعرض</small>}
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

const STATE_TAG: Record<QuoteState, string> = {
  wait: "مستني الرد",
  active: "داخل في الإجمالي",
  expired: "العرض انتهى",
  changed: "الكميات اتغيرت",
};

/** كارت عرض مورد: مستني الرد، أو العرض المؤكد بسعره ومقارنته بتقدير سقف */
function QuoteCard({ q, current }: { q: QuoteItem; current: SupplierRequest | undefined }) {
  const state = quoteState(q, current);
  const head = (
    <div>
      <b>{q.supplier.name}</b>
      <small>
        {q.supplier.area} · <span className="n">{q.items}</span> بند ·{" "}
        {q.reply ? `رد ${formatDateAr(q.reply.repliedAt)}` : `اتبعت ${formatDateAr(q.sentAt)}`}
      </small>
    </div>
  );
  if (!q.reply)
    return (
      <div className={`${s.card} ${s.wait}`}>
        {head}
        <span className={s.tag}>{STATE_TAG.wait}</span>
      </div>
    );
  const ends = offerEnds(q.reply.repliedAt, q.reply.validDays);
  const cmp = compareOffer(q)!;
  const cheaper = cmp.diff <= 0;
  return (
    <div className={`${s.card} ${s.offer} ${state === "active" ? "" : s.inactive}`} aria-label={`عرض ${q.supplier.name}`}>
      <div className={s.offerHead}>
        {head}
        <span className={`${s.tag} ${state === "active" ? s.ok : state === "expired" ? s.badTag : ""}`}>{STATE_TAG[state]}</span>
      </div>
      <div className={s.compare}>
        <div>
          <small>تقدير سقف</small>
          <b className="n">{formatInt(q.est)}</b>
        </div>
        <div className={s.k}>
          <small>عرض المورد</small>
          <b className="n">{formatInt(q.reply.offer)}</b>
        </div>
      </div>
      <div className={s.offerRow}>
        <b className={cheaper ? s.good : s.bad}>
          {cmp.diff === 0 ? (
            "نفس التقدير بالظبط"
          ) : (
            <>
              {cheaper ? "أقل" : "أعلى"} من التقدير بـ <span className="n">{formatInt(Math.abs(cmp.diff))}</span> (
              <span className="n">{Math.abs(cmp.pct)}</span>٪)
            </>
          )}
        </b>
        <span className={state === "expired" ? s.expired : s.muted}>
          {state === "expired" ? "انتهى" : "صالح لحد"} {formatDateAr(ends.toISOString())}
        </span>
      </div>
      {q.reply.note && <p className={s.note}>{q.reply.note}</p>}
      {state === "changed" && (
        <p className={s.why}>عدّلت في الشقة بعد ما طلبت، فالعرض ده مش على نفس الكميات ومش داخل في الإجمالي. اطلب منه عرض جديد.</p>
      )}
      {state === "expired" && <p className={s.why}>مدة العرض خلصت، فمش داخل في الإجمالي. اطلب منه عرض جديد لو لسه محتاجه.</p>}
    </div>
  );
}
