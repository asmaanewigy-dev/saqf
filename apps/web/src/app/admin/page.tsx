"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { AdminItem, AdminProduct, AdminSupplier } from "@saqf/db";
import { priceStatus, TIER_NAME, todayIso, type Unit } from "@saqf/engine";
import { Logo } from "@/components/brand/Logo";
import { Button, Sheet, useToast } from "@/components/ui";
import { changed, numText, percentToWaste, readNumber, wasteToPercent } from "@/lib/adminForm";
import { formatDateAr, formatInt } from "@/lib/format";
import { FeedbackTab } from "./FeedbackTab";
import { call, localLogin, SOURCE_NAME, type AdminData, type PriceRow } from "./api";
import s from "./admin.module.css";

type Load = { kind: "loading" } | { kind: "error"; status: number; error: string } | { kind: "ready"; data: AdminData };

/** لوحة إدارة الكتالوج والموردين (تاسك #24). للمديرين بس (متغير البيئة ADMINS). */
export default function AdminPage() {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [tab, setTab] = useState<"items" | "suppliers" | "feedback">("items");

  const refresh = useCallback(async () => {
    const res = await call<AdminData>("GET", "/api/admin/catalog");
    setLoad(res.ok ? { kind: "ready", data: res.data } : { kind: "error", status: res.status, error: res.error });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <main className={s.page}>
      <header className={s.hero}>
        <div className={s.bar}>
          <Link href="/flat" className={s.brand}>
            <Logo />
            <b>سقف</b>
          </Link>
          <span className={s.badge}>لوحة الإدارة</span>
        </div>
        <h1 className={s.title}>{tab === "feedback" ? "آراء المستخدمين" : "الكتالوج والموردين"}</h1>
        <p className={s.lead}>
          {tab === "feedback"
            ? "اللي الناس كتبوه من الموقع والتطبيق. علّم اللي اتعمل، وانسخ اللي محتاج شغل كتاسك على GitHub."
            : "أي سعر تغيّره هنا بيوصل لكل المستخدمين فورًا، والسعر القديم بيفضل محفوظ في التاريخ."}
        </p>
        {load.kind === "ready" && (
          <div className={s.tabs} role="tablist">
            <button role="tab" aria-selected={tab === "items"} className={s.tab} onClick={() => setTab("items")}>
              البنود والأسعار <span className="n">{load.data.items.length}</span>
            </button>
            <button role="tab" aria-selected={tab === "suppliers"} className={s.tab} onClick={() => setTab("suppliers")}>
              الموردين <span className="n">{load.data.suppliers.length}</span>
            </button>
            <button role="tab" aria-selected={tab === "feedback"} className={s.tab} onClick={() => setTab("feedback")}>
              آراء المستخدمين
            </button>
          </div>
        )}
      </header>

      {load.kind === "loading" && <p className={s.note}>لحظة…</p>}
      {load.kind === "error" && <Blocked status={load.status} error={load.error} />}
      {load.kind === "ready" &&
        (tab === "items" ? (
          <ItemsTab data={load.data} refresh={refresh} />
        ) : tab === "suppliers" ? (
          <SuppliersTab data={load.data} refresh={refresh} />
        ) : (
          <FeedbackTab />
        ))}
    </main>
  );
}

function Blocked({ status, error }: { status: number; error: string }) {
  return (
    <div className={s.blocked}>
      <p>{status === 401 ? "لازم تسجّل دخول الأول بحساب مدير." : error}</p>
      {status === 401 ? (
        <Link className={s.linkBtn} href="/login?next=/admin">
          سجّل دخول
        </Link>
      ) : (
        <Link className={s.linkBtn} href="/flat">
          ارجع لشقتك
        </Link>
      )}
    </div>
  );
}

// ---------- البنود ----------

/** السعر عدّى مدة صلاحيته */
const stale = (p: AdminProduct) =>
  p.priceDate !== null && priceStatus({ date: p.priceDate, validDays: p.validDays ?? undefined }, todayIso()) === "stale";

function ItemsTab({ data, refresh }: { data: AdminData; refresh: () => Promise<void> }) {
  const [open, setOpen] = useState<string | null>(null);
  const groups = [...new Set(data.items.map((i) => i.groupName))];
  const item = data.items.find((i) => i.key === open);
  const staleCount = data.items.flatMap((i) => i.products).filter(stale).length;
  const supName = (id: string) => data.suppliers.find((x) => x.id === id)?.name ?? "؟";

  return (
    <div className={s.body}>
      <p className={s.hint}>
        اضغط على أي بند عشان تعدّل اسمه ومصنعيته وهالكه، أو أسعار منتجاته الثلاثة. البنود الجديدة بتتضاف من الكود لأن كمياتها بتتحسب
        بمعادلات.
        {staleCount > 0 && (
          <>
            {" "}
            <span className={s.legend} aria-hidden /> سعر عدّى مدة صلاحيته (<span className="n">{staleCount}</span>) ومحتاج يتأكد من المورد.
          </>
        )}
      </p>
      {groups.map((g) => (
        <section key={g} className={s.group}>
          <h2 className={s.groupTitle}>{g}</h2>
          {data.items
            .filter((i) => i.groupName === g)
            .map((i) => (
              <button key={i.key} className={s.row} onClick={() => setOpen(i.key)} aria-label={`عدّل ${i.name}`}>
                <span className={s.rowHead}>
                  <b>{i.name}</b>
                  <small>
                    مصنعية <span className="n">{formatInt(i.labor)}</span> ج.م/{i.unit}
                  </small>
                </span>
                <span className={s.prices}>
                  {i.products.map((p) => (
                    <span key={p.id} className={`${s.price} ${stale(p) ? s.stale : ""} ${p.available ? "" : s.off}`} title={supName(p.supplierId)}>
                      <small>{TIER_NAME[p.tier]}</small>
                      <span className="n">{p.price === null ? "—" : formatInt(p.price)}</span>
                    </span>
                  ))}
                </span>
              </button>
            ))}
        </section>
      ))}
      <Sheet open={!!item} onClose={() => setOpen(null)} label={item ? `تعديل ${item.name}` : ""}>
        {item && <ItemEditor key={item.key} item={item} data={data} refresh={refresh} onClose={() => setOpen(null)} />}
      </Sheet>
    </div>
  );
}

function Field({ label, id, children, help }: { label: string; id: string; children: ReactNode; help?: string }) {
  return (
    <div className={s.field}>
      <label htmlFor={id}>{label}</label>
      {children}
      {help && <small>{help}</small>}
    </div>
  );
}

/** يقرا رقم من خانة، ولو غلط بيرجّع رسالة */
function num(text: string, what: string, opts: { optional?: boolean } = {}): number | null | string {
  const n = readNumber(text);
  if (n === null) return opts.optional ? null : `اكتب ${what}.`;
  return Number.isNaN(n) ? `${what} لازم يكون رقم.` : n;
}

function ItemEditor({ item, data, refresh, onClose }: { item: AdminItem; data: AdminData; refresh: () => Promise<void>; onClose: () => void }) {
  const toast = useToast();
  const id = (f: string) => `${item.key}-${f}`;
  const [f, setF] = useState({
    name: item.name,
    unit: item.unit,
    labor: numText(item.labor),
    waste: numText(wasteToPercent(item.waste)),
    packSize: numText(item.packSize),
    packName: item.packName ?? "",
    groupName: item.groupName,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const labor = num(f.labor, "المصنعية");
    const waste = num(f.waste, "الهالك", { optional: true });
    const packSize = num(f.packSize, "الكمية في وحدة البيع", { optional: true });
    const bad = [labor, waste, packSize].find((x) => typeof x === "string");
    if (bad) return setError(bad as string);
    const after = {
      name: f.name.trim(),
      unit: f.unit,
      labor: labor as number,
      waste: percentToWaste((waste as number | null) ?? 0),
      packSize: packSize as number | null,
      packName: f.packName.trim() || null,
      groupName: f.groupName.trim(),
    };
    const patch = changed(
      { name: item.name, unit: item.unit, labor: item.labor, waste: item.waste, packSize: item.packSize, packName: item.packName, groupName: item.groupName },
      after,
    );
    if (!Object.keys(patch).length) return setError("مفيش حاجة اتغيرت.");
    setBusy(true);
    setError("");
    const res = await call("PATCH", `/api/admin/items/${item.key}`, patch);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast("اتحفظ البند");
    await refresh();
  };

  return (
    <div className={s.editor}>
      <div className={s.sheetHead}>
        <h2>{item.name}</h2>
        <button className={s.close} onClick={onClose} aria-label="اقفل">
          ✕
        </button>
      </div>

      <form className={s.form} onSubmit={save} noValidate>
        <h3>بيانات البند</h3>
        <Field label="الاسم" id={id("name")}>
          <input id={id("name")} className={s.input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <div className={s.two}>
          <Field label="الوحدة" id={id("unit")}>
            <select id={id("unit")} className={s.input} value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value as Unit })}>
              {data.units.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </Field>
          <Field label={`المصنعية (ج.م/${f.unit})`} id={id("labor")}>
            <input id={id("labor")} className={`${s.input} n`} inputMode="decimal" value={f.labor} onChange={(e) => setF({ ...f, labor: e.target.value })} />
          </Field>
        </div>
        <div className={s.two}>
          <Field label="الهالك ٪" id={id("waste")} help="من 0 لـ 50">
            <input id={id("waste")} className={`${s.input} n`} inputMode="decimal" value={f.waste} onChange={(e) => setF({ ...f, waste: e.target.value })} />
          </Field>
          <Field label="المجموعة في المقايسة" id={id("group")}>
            <input id={id("group")} className={s.input} value={f.groupName} onChange={(e) => setF({ ...f, groupName: e.target.value })} />
          </Field>
        </div>
        <div className={s.two}>
          <Field label="وحدة البيع" id={id("packName")} help="مثلاً كرتونة (اختياري)">
            <input id={id("packName")} className={s.input} value={f.packName} onChange={(e) => setF({ ...f, packName: e.target.value })} />
          </Field>
          <Field label={`فيها كام ${f.unit}`} id={id("packSize")} help="مثلاً 1.44">
            <input id={id("packSize")} className={`${s.input} n`} inputMode="decimal" value={f.packSize} onChange={(e) => setF({ ...f, packSize: e.target.value })} />
          </Field>
        </div>
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" variant="strong" disabled={busy}>
          {busy ? "بنحفظ…" : "احفظ البند"}
        </Button>
      </form>

      {item.products.map((p) => (
        <ProductEditor key={p.id} product={p} unit={item.unit} suppliers={data.suppliers} refresh={refresh} />
      ))}
    </div>
  );
}

function ProductEditor({ product, unit, suppliers, refresh }: { product: AdminProduct; unit: Unit; suppliers: AdminSupplier[]; refresh: () => Promise<void> }) {
  const toast = useToast();
  const id = (f: string) => `${product.id}-${f}`;
  const [f, setF] = useState({
    name: product.name,
    supplierId: product.supplierId,
    price: numText(product.price),
    validDays: numText(product.validDays ?? 30),
    available: product.available,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<PriceRow[] | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const price = num(f.price, "السعر");
    const validDays = num(f.validDays, "مدة الصلاحية");
    const bad = [price, validDays].find((x) => typeof x === "string");
    if (bad) return setError(bad as string);
    const patch = changed(
      { name: product.name, supplierId: product.supplierId, price: product.price, validDays: product.validDays, available: product.available },
      { name: f.name.trim(), supplierId: f.supplierId, price: price as number, validDays: validDays as number, available: f.available },
    );
    if (!Object.keys(patch).length) return setError("مفيش حاجة اتغيرت.");
    setBusy(true);
    setError("");
    const res = await call("PATCH", `/api/admin/products/${product.id}`, patch);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast(patch.price !== undefined ? "اتحفظ السعر الجديد بتاريخ النهارده" : "اتحفظ المنتج");
    setHistory(null);
    await refresh();
  };

  /** المورد أكّد إن السعر ما اتغيرش: نسجّله تاني بتاريخ النهارده */
  const confirmPrice = async () => {
    if (product.price === null) return;
    setBusy(true);
    setError("");
    const res = await call("PATCH", `/api/admin/products/${product.id}`, { price: product.price });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast("اتأكد السعر بتاريخ النهارده");
    setHistory(null);
    await refresh();
  };

  const showHistory = async () => {
    const res = await call<{ prices: PriceRow[] }>("GET", `/api/admin/products/${product.id}/prices`);
    if (res.ok) setHistory(res.data.prices);
    else setError(res.error);
  };

  return (
    <form className={`${s.form} ${s.product}`} onSubmit={save} noValidate aria-label={`منتج ${TIER_NAME[product.tier]}`}>
      <h3>
        {TIER_NAME[product.tier]}
        {product.priceDate && (
          <small className={stale(product) ? s.staleText : undefined}>
            سعر {formatDateAr(product.priceDate)}
            {stale(product) && " · محتاج تحديث"}
          </small>
        )}
      </h3>
      <Field label="اسم المنتج" id={id("name")}>
        <input id={id("name")} className={s.input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label="المورد" id={id("sup")}>
        <select id={id("sup")} className={s.input} value={f.supplierId} onChange={(e) => setF({ ...f, supplierId: e.target.value })}>
          {suppliers.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} ({x.area})
            </option>
          ))}
        </select>
      </Field>
      <div className={s.two}>
        <Field label={`السعر (ج.م/${unit})`} id={id("price")}>
          <input id={id("price")} className={`${s.input} n`} inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        </Field>
        <Field label="صالح لمدة (يوم)" id={id("days")}>
          <input id={id("days")} className={`${s.input} n`} inputMode="numeric" value={f.validDays} onChange={(e) => setF({ ...f, validDays: e.target.value })} />
        </Field>
      </div>
      <label className={s.check}>
        <input type="checkbox" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} />
        متوفر عند المورد دلوقتي
      </label>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {stale(product) && product.price !== null && (
        <button type="button" className={s.confirm} onClick={() => void confirmPrice()} disabled={busy}>
          ✓ السعر لسه <span className="n">{formatInt(product.price)}</span> (سألت المورد النهارده)
        </button>
      )}
      <div className={s.actions}>
        <Button type="submit" variant="blue" size="sm" disabled={busy}>
          {busy ? "بنحفظ…" : `احفظ ${TIER_NAME[product.tier]}`}
        </Button>
        <button type="button" className={s.link} onClick={() => (history ? setHistory(null) : void showHistory())}>
          {history ? "اخفي التاريخ" : "تاريخ الأسعار"}
        </button>
      </div>
      {history && (
        <ul className={s.history}>
          {history.map((h) => (
            <li key={h.validFrom}>
              <span>{formatDateAr(h.validFrom)}</span>
              <span>
                <span className="n">{formatInt(h.price)}</span> ج.م · <span className="n">{h.validDays}</span> يوم · {SOURCE_NAME[h.source]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

// ---------- الموردين ----------

function SuppliersTab({ data, refresh }: { data: AdminData; refresh: () => Promise<void> }) {
  const [open, setOpen] = useState<AdminSupplier | "new" | null>(null);
  return (
    <div className={s.body}>
      <Button variant="strong" onClick={() => setOpen("new")}>
        + مورد جديد
      </Button>
      <section className={s.group}>
        {data.suppliers.map((x) => (
          <button key={x.id} className={s.row} onClick={() => setOpen(x)} aria-label={`عدّل ${x.name}`}>
            <span className={s.rowHead}>
              <b>{x.name}</b>
              <small>
                {x.area}
                {x.phone && (
                  <>
                    {" · "}
                    <span className="n">{x.phone}</span>
                  </>
                )}
                {x.login ? " · ليه حساب" : ""}
              </small>
            </span>
            <span className={s.count}>
              <span className="n">{x.productCount}</span> منتج
            </span>
          </button>
        ))}
      </section>
      <Sheet open={open !== null} onClose={() => setOpen(null)} label={open === "new" ? "مورد جديد" : "تعديل مورد"}>
        {open && (
          <SupplierEditor
            key={open === "new" ? "new" : open.id}
            supplier={open === "new" ? null : open}
            refresh={refresh}
            onClose={() => setOpen(null)}
          />
        )}
      </Sheet>
    </div>
  );
}

function SupplierEditor({ supplier, refresh, onClose }: { supplier: AdminSupplier | null; refresh: () => Promise<void>; onClose: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({
    name: supplier?.name ?? "",
    area: supplier?.area ?? "",
    phone: supplier?.phone ?? "",
    login: localLogin(supplier?.login ?? null),
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const after = { name: f.name.trim(), area: f.area.trim(), phone: f.phone.trim() || null, login: f.login.trim() || null };
    if (!after.name || !after.area) return setError("اكتب اسم المورد والمنطقة.");
    const body = supplier ? changed({ name: supplier.name, area: supplier.area, phone: supplier.phone, login: localLogin(supplier.login) || null }, after) : after;
    if (!Object.keys(body).length) return setError("مفيش حاجة اتغيرت.");
    setBusy(true);
    setError("");
    const res = supplier ? await call("PATCH", `/api/admin/suppliers/${supplier.id}`, body) : await call("POST", "/api/admin/suppliers", body);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    toast(supplier ? "اتحفظ المورد" : "اتضاف المورد");
    await refresh();
    onClose();
  };

  return (
    <div className={s.editor}>
      <div className={s.sheetHead}>
        <h2>{supplier ? supplier.name : "مورد جديد"}</h2>
        <button className={s.close} onClick={onClose} aria-label="اقفل">
          ✕
        </button>
      </div>
      <form className={s.form} onSubmit={save} noValidate>
        <Field label="اسم المورد" id="sup-name">
          <input id="sup-name" className={s.input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus />
        </Field>
        <Field label="المنطقة" id="sup-area" help="مثلاً سموحة">
          <input id="sup-area" className={s.input} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} />
        </Field>
        <Field label="التليفون (اختياري)" id="sup-phone">
          <input id="sup-phone" className={`${s.input} n`} inputMode="tel" dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </Field>
        <Field label="حساب المورد (اختياري)" id="sup-login" help="إيميل أو موبايل المورد. لما يدخل بيه يقدر يحدّث أسعار منتجاته بنفسه من صفحة المورد.">
          <input id="sup-login" className={s.input} dir="ltr" value={f.login} onChange={(e) => setF({ ...f, login: e.target.value })} placeholder="01012345678 أو shop@mail.com" />
        </Field>
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" variant="strong" disabled={busy}>
          {busy ? "بنحفظ…" : supplier ? "احفظ" : "ضيف المورد"}
        </Button>
      </form>
    </div>
  );
}
