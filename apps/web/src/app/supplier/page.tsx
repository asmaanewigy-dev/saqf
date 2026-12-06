"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { SupplierProduct } from "@saqf/db";
import { priceStatus, TIER_NAME, todayIso } from "@saqf/engine";
import { Logo } from "@/components/brand/Logo";
import { Button, useToast } from "@/components/ui";
import { changed, numText, readNumber } from "@/lib/adminForm";
import { formatDateAr, formatInt } from "@/lib/format";
import { call } from "../admin/api";
import s from "../admin/admin.module.css";

type Data = { supplier: { name: string; area: string }; products: SupplierProduct[] };
type Load = { kind: "loading" } | { kind: "error"; status: number; error: string } | { kind: "ready"; data: Data };

const isStale = (p: SupplierProduct) =>
  p.priceDate !== null && priceStatus({ date: p.priceDate, validDays: p.validDays ?? undefined }, todayIso()) === "stale";

/** صفحة المورد: بيحدّث أسعار منتجاته وتوفرها بنفسه (تاسك #26) */
export default function SupplierPage() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });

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
      {load.kind === "ready" && (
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
