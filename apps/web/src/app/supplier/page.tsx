"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { SupplierProduct, SupplierQuoteRequest } from "@saqf/db";
import { priceStatus, TIER_NAME, todayIso } from "@saqf/engine";
import { Logo } from "@/components/brand/Logo";
import { Button, useToast } from "@/components/ui";
import { changed, numText, readNumber } from "@/lib/adminForm";
import { formatDateAr, formatDecimal, formatInt, offerEnds } from "@/lib/format";
import { call } from "../admin/api";
import s from "../admin/admin.module.css";

type Data = { supplier: { name: string; area: string }; products: SupplierProduct[]; requests: SupplierQuoteRequest[] };
type Load = { kind: "loading" } | { kind: "error"; status: number; error: string } | { kind: "ready"; data: Data };

const isStale = (p: SupplierProduct) =>
  p.priceDate !== null && priceStatus({ date: p.priceDate, validDays: p.validDays ?? undefined }, todayIso()) === "stale";

/** صفحة المورد: بيحدّث أسعار منتجاته وتوفرها بنفسه (تاسك #26) */
export default function SupplierPage() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [tab, setTab] = useState<"requests" | "prices">("requests");

  const refresh = useCallback(async () => {
    const res = await call<Data>("GET", "/api/supplier");
    setLoad(res.ok ? { kind: "ready", data: res.data } : { kind: "error", status: res.status, error: res.error });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const products = load.kind === "ready" ? load.data.products : [];
  const stale = products.filter(isStale).length;
  const off = products.filter((p) => !p.available).length;
  const requests = load.kind === "ready" ? load.data.requests : [];
  const waiting = requests.filter((r) => r.status === "wait").length;

  return (
    <main className={s.page}>
      <header className={s.hero}>
        <div className={s.bar}>
          <Link href="/flat" className={s.brand}>
            <Logo />
            <b>سقف</b>
          </Link>
          <span className={s.badge}>صفحة المورد</span>
        </div>
        <h1 className={s.title}>{load.kind === "ready" ? load.data.supplier.name : "أسعارك"}</h1>
        <p className={s.lead}>
          حدّث أسعارك وتوفر منتجاتك، والعملاء هيشوفوا الأرقام الجديدة في تقدير شققهم على طول.
          {load.kind === "ready" && (
            <>
              <br />
              <span className="n">{products.length}</span> منتج
              {stale > 0 && (
                <>
                  {" · "}
                  <span className="n">{stale}</span> سعر محتاج تحديث
                </>
              )}
              {off > 0 && (
                <>
                  {" · "}
                  <span className="n">{off}</span> مش متوفر
                </>
              )}
            </>
          )}
        </p>
        {load.kind === "ready" && (
          <div className={s.tabs} role="tablist">
            <button role="tab" aria-selected={tab === "requests"} className={s.tab} onClick={() => setTab("requests")}>
              طلبات عروض الأسعار {waiting > 0 && <span className={`${s.dot} n`}>{waiting}</span>}
            </button>
            <button role="tab" aria-selected={tab === "prices"} className={s.tab} onClick={() => setTab("prices")}>
              أسعاري <span className="n">{products.length}</span>
            </button>
          </div>
        )}
      </header>

      {load.kind === "loading" && <p className={s.note}>لحظة…</p>}
      {load.kind === "error" && (
        <div className={s.blocked}>
          <p>{load.status === 401 ? "سجّل دخول بالإيميل أو الموبايل اللي إدارة سقف ربطته بحسابك كمورد." : load.error}</p>
          <Link className={s.linkBtn} href={load.status === 401 ? "/login?next=/supplier" : "/flat"}>
            {load.status === 401 ? "سجّل دخول" : "ارجع للموقع"}
          </Link>
        </div>
      )}
      {load.kind === "ready" && tab === "requests" && (
        <div className={s.body}>
          {requests.length === 0 ? (
            <p className={s.hint}>لسه مفيش طلبات. لما عميل يطلب عرض سعر على منتجاتك، هيظهر هنا ببنوده وكمياته.</p>
          ) : (
            <p className={s.hint}>
              كل طلب فيه البنود والكميات اللي العميل محتاجها منك بس. رد بإجمالي سعر الخامات ومدة صلاحية العرض، والعميل هيشوفه على
              طول.
            </p>
          )}
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} refresh={refresh} />
          ))}
        </div>
      )}
      {load.kind === "ready" && tab === "prices" && (
        <div className={s.body}>
          {products.length === 0 && <p className={s.hint}>لسه مفيش منتجات مربوطة بيك. كلّم إدارة سقف.</p>}
          {products.map((p) => (
            <ProductCard key={p.id} product={p} refresh={refresh} />
          ))}
        </div>
      )}
    </main>
  );
}

function ProductCard({ product, refresh }: { product: SupplierProduct; refresh: () => Promise<void> }) {
  const toast = useToast();
  const id = (f: string) => `${product.id}-${f}`;
  const [f, setF] = useState({ price: numText(product.price), validDays: numText(product.validDays ?? 30), available: product.available });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const stale = isStale(product);

  const send = async (body: object, done: string) => {
    setBusy(true);
    setError("");
    const res = await call("PATCH", `/api/supplier/products/${product.id}`, body);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast(done);
    await refresh();
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    const price = readNumber(f.price);
    const days = readNumber(f.validDays);
    if (price === null || Number.isNaN(price) || price <= 0) return setError("اكتب السعر بالأرقام.");
    if (days === null || Number.isNaN(days) || !Number.isInteger(days)) return setError("مدة الصلاحية عدد أيام.");
    const patch = changed(
      { price: product.price, validDays: product.validDays, available: product.available },
      { price, validDays: days, available: f.available },
    );
    if (!Object.keys(patch).length) return setError("مفيش حاجة اتغيرت.");
    void send(patch, patch.price !== undefined ? "اتحفظ السعر الجديد" : "اتحفظ");
  };

  return (
    <form className={`${s.form} ${s.card} ${stale ? s.cardStale : ""}`} onSubmit={save} noValidate aria-label={`${product.itemName} ${TIER_NAME[product.tier]}`}>
      <h3>
        <span>
          {product.itemName} <small>· {TIER_NAME[product.tier]}</small>
        </span>
        {product.priceDate && (
          <small className={stale ? s.staleText : undefined}>
            سعر {formatDateAr(product.priceDate)}
            {stale && " · محتاج تحديث"}
          </small>
        )}
      </h3>
      <p className={s.hint}>{product.name}</p>
      <div className={s.two}>
        <Field label={`السعر (ج.م/${product.unit})`} id={id("price")}>
          <input id={id("price")} className={`${s.input} n`} inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        </Field>
        <Field label="صالح لمدة (يوم)" id={id("days")}>
          <input id={id("days")} className={`${s.input} n`} inputMode="numeric" value={f.validDays} onChange={(e) => setF({ ...f, validDays: e.target.value })} />
        </Field>
      </div>
      <label className={s.check}>
        <input type="checkbox" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} />
        متوفر عندي دلوقتي
      </label>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {stale && product.price !== null && (
        <button type="button" className={s.confirm} disabled={busy} onClick={() => void send({ price: product.price }, "اتأكد السعر بتاريخ النهارده")}>
          ✓ السعر لسه <span className="n">{formatInt(product.price)}</span> زي ما هو
        </button>
      )}
      <Button type="submit" variant="blue" size="sm" disabled={busy}>
        {busy ? "بنحفظ…" : "احفظ"}
      </Button>
    </form>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

function RequestCard({ request, refresh }: { request: SupplierQuoteRequest; refresh: () => Promise<void> }) {
  const toast = useToast();
  const id = (f: string) => `${request.id}-${f}`;
  const [editing, setEditing] = useState(!request.reply);
  const [f, setF] = useState({
    offer: numText(request.reply?.offer),
    validDays: numText(request.reply?.validDays ?? 7),
    note: request.reply?.note ?? "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const offer = readNumber(f.offer);
    const validDays = readNumber(f.validDays);
    if (offer === null || Number.isNaN(offer) || offer <= 0) return setError("اكتب إجمالي سعر العرض بالأرقام.");
    if (validDays === null || Number.isNaN(validDays) || !Number.isInteger(validDays)) return setError("مدة الصلاحية عدد أيام.");
    setBusy(true);
    setError("");
    const res = await call("POST", `/api/supplier/quotes/${request.id}`, { offer, validDays, note: f.note });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast(request.reply ? "اتعدّل العرض" : "اتبعت العرض للعميل");
    setEditing(false);
    await refresh();
  };

  return (
    <section className={`${s.card} ${s.request}`} aria-label={`طلب رقم ${request.ref}`}>
      <div className={s.reqHead}>
        <span>
          <b>
            طلب رقم <span className="n">{request.ref}</span>
          </b>
          <small>
            {formatDateAr(request.sentAt)} · <span className="n">{request.lines.length}</span> بند
          </small>
        </span>
        <span className={`${s.badge} ${request.status === "ok" ? s.badgeOk : ""}`}>{request.status === "ok" ? "اتبعت العرض" : "مستني ردك"}</span>
      </div>
      <ul className={s.lines}>
        {request.lines.map((l) => (
          <li key={`${l.key}:${l.tier}`}>
            <span>
              <b>{l.item}</b>
              <small>
                {l.product} · {TIER_NAME[l.tier]}
              </small>
            </span>
            <span className={s.qty}>
              <span className="n">{formatDecimal(l.quantity)}</span> {l.unit}
              {l.packs !== null && (
                <small>
                  <span className="n">{l.packs}</span> {l.packName}
                </small>
              )}
            </span>
          </li>
        ))}
      </ul>
      {request.reply && !editing ? (
        <div className={s.replied}>
          <span>
            عرضك: <b className="n">{formatInt(request.reply.offer)}</b> ج.م · صالح لحد{" "}
            {formatDateAr(offerEnds(request.reply.repliedAt, request.reply.validDays).toISOString())}
            {request.reply.note && <small>{request.reply.note}</small>}
          </span>
          <button type="button" className={s.link} onClick={() => setEditing(true)}>
            عدّل العرض
          </button>
        </div>
      ) : (
        <form className={s.form} onSubmit={send} noValidate aria-label={`رد على طلب ${request.ref}`}>
          <div className={s.two}>
            <div className={s.field}>
              <label htmlFor={id("offer")}>إجمالي سعر الخامات (ج.م)</label>
              <input id={id("offer")} className={`${s.input} n`} inputMode="decimal" value={f.offer} onChange={(e) => setF({ ...f, offer: e.target.value })} />
            </div>
            <div className={s.field}>
              <label htmlFor={id("days")}>العرض صالح (يوم)</label>
              <input id={id("days")} className={`${s.input} n`} inputMode="numeric" value={f.validDays} onChange={(e) => setF({ ...f, validDays: e.target.value })} />
            </div>
          </div>
          <div className={s.field}>
            <label htmlFor={id("note")}>ملاحظة للعميل (اختياري)</label>
            <input id={id("note")} className={s.input} value={f.note} maxLength={300} placeholder="مثلاً: شامل النقل لحد الموقع" onChange={(e) => setF({ ...f, note: e.target.value })} />
          </div>
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" variant="yellow" size="sm" disabled={busy}>
            {busy ? "بنبعت…" : request.reply ? "ابعت العرض المعدّل" : "ابعت العرض"}
          </Button>
        </form>
      )}
    </section>
  );
}
