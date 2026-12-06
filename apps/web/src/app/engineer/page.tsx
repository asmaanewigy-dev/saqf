"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { EngineerReviewItem, ReviewVerdict } from "@saqf/db";
import { todayIso, usableBudget, type Project, type Space } from "@saqf/engine";
import { Logo } from "@/components/brand/Logo";
import { EstimateNotes, EstimateSheet, flatMeta } from "@/components/estimate/EstimateSheet";
import { Button, useToast } from "@/components/ui";
import { formatDateAr, formatInt } from "@/lib/format";
import { kindNoun, spaceWhere } from "@/lib/spaceTypes";
import { useCatalog } from "@/state/CatalogProvider";
import { call } from "../admin/api";
import s from "../admin/admin.module.css";
import e from "./engineer.module.css";

type Full = {
  id: string;
  ref: string;
  status: "in_review" | "done";
  message: string | null;
  verdict: ReviewVerdict | null;
  summary: string | null;
  notes: Record<string, string>;
  project: Project;
  spaces: Space[];
};
type Load = { kind: "loading" } | { kind: "error"; status: number; error: string } | { kind: "ready"; reviews: EngineerReviewItem[] };

const STATUS: Record<EngineerReviewItem["status"], string> = { requested: "مستني مهندس", in_review: "بتراجعه", done: "خلصت" };

/** صفحة المهندس: طلبات مراجعة المقايسات وملاحظاته عليها (تاسك #34). المهندسين من متغير البيئة ENGINEERS. */
export default function EngineerPage() {
  const toast = useToast();
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [open, setOpen] = useState<Full | null>(null);

  const refresh = useCallback(async () => {
    const res = await call<{ reviews: EngineerReviewItem[] }>("GET", "/api/engineer");
    setLoad(res.ok ? { kind: "ready", reviews: res.data.reviews } : { kind: "error", status: res.status, error: res.error });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const show = async (id: string) => {
    const res = await call<{ review: Full }>("GET", `/api/engineer/reviews/${id}`);
    if (!res.ok) return toast(res.error);
    setOpen(res.data.review);
    window.scrollTo(0, 0);
  };

  const take = async (id: string) => {
    const res = await call<{ ok: true }>("POST", `/api/engineer/reviews/${id}/claim`);
    if (!res.ok) {
      toast(res.error);
      return refresh();
    }
    await show(id);
    void refresh();
  };

  const reviews = load.kind === "ready" ? load.reviews : [];
  const waiting = reviews.filter((r) => r.status === "requested").length;

  return (
    <main className={s.page}>
      <header className={s.hero}>
        <div className={s.bar}>
          <Link href="/flat" className={s.brand}>
            <Logo />
            <b>سقف</b>
          </Link>
          <span className={s.badge}>صفحة المهندس</span>
        </div>
        <h1 className={s.title}>{open ? `مراجعة طلب ${open.ref}` : "مراجعة المقايسات"}</h1>
        <p className={s.lead}>
          {open ? (
            <>اكتب رأيك العام وملاحظة على أي حيز محتاج تعديل. صاحب الشقة هيشوفها تحت المقايسة وفي صفحة كل حيز.</>
          ) : (
            <>
              خد طلب وراجع الكميات والخامات. مش هتشوف اسم صاحب الشقة ولا بياناته.
              {load.kind === "ready" && (
                <>
                  <br />
                  <span className="n">{waiting}</span> طلب مستني مهندس
                </>
              )}
            </>
          )}
        </p>
      </header>

      {load.kind === "loading" && <p className={s.note}>لحظة…</p>}
      {load.kind === "error" && (
        <div className={s.blocked}>
          <p>{load.status === 401 ? "سجّل دخول بالإيميل أو الموبايل اللي إدارة سقف سجّلته كمهندس." : load.error}</p>
          <Link className={s.linkBtn} href={load.status === 401 ? "/login?next=/engineer" : "/flat"}>
            {load.status === 401 ? "سجّل دخول" : "ارجع للموقع"}
          </Link>
        </div>
      )}

      {load.kind === "ready" && open && (
        <ReviewEditor
          review={open}
          onBack={() => setOpen(null)}
          onSaved={(r) => {
            setOpen(null);
            void refresh();
            toast(`اتبعتت ملاحظاتك على طلب ${r.ref}`);
          }}
        />
      )}

      {load.kind === "ready" && !open && (
        <div className={s.body}>
          {reviews.length === 0 && <p className={s.hint}>مفيش طلبات دلوقتي. لما حد يطلب مراجعة لمقايسته هتظهر هنا.</p>}
          {reviews.map((r) => (
            <section key={r.id} className={`${s.card} ${e.item}`} aria-label={`طلب مراجعة ${r.ref}`}>
              <div className={s.reqHead}>
                <span>
                  <b>
                    {r.projectName} · <span className="n">{r.ref}</span>
                  </b>
                  <small>
                    {r.kind === "flat" ? "شقة" : kindNoun(r.kind as Project["kind"]).replace(/^ال/, "")} ·{" "}
                    <span className="n">{r.spaceCount}</span> حيز · اتطلبت {formatDateAr(r.requestedAt)}
                  </small>
                </span>
                <span className={`${s.badge} ${r.status === "done" ? s.badgeOk : ""}`}>{STATUS[r.status]}</span>
              </div>
              {r.message && <p className={e.message}>رسالة صاحب الشقة: {r.message}</p>}
              {r.status === "requested" ? (
                <Button size="sm" variant="yellow" onClick={() => take(r.id)}>
                  هراجعها
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => show(r.id)}>
                  {r.status === "done" ? "عدّل ملاحظاتك" : "كمّل المراجعة"}
                </Button>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}

function ReviewEditor({ review, onBack, onSaved }: { review: Full; onBack: () => void; onSaved: (r: Full) => void }) {
  const { catalog, suppliers } = useCatalog();
  const { project, spaces } = review;
  const [verdict, setVerdict] = useState<ReviewVerdict | null>(review.verdict);
  const [summary, setSummary] = useState(review.summary ?? "");
  const [notes, setNotes] = useState<Record<string, string>>(review.notes);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async (ev: FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    setError("");
    const res = await call<{ review: Full }>("POST", `/api/engineer/reviews/${review.id}`, { verdict, summary, notes });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onSaved(res.data.review);
  };

  return (
    <div className={s.body}>
      <button type="button" className={s.link} onClick={onBack}>
        → كل الطلبات
      </button>
      <section className={`${s.card} ${e.facts}`} aria-label="بيانات الشقة">
        <b>{project.name}</b>
        <small>{flatMeta(project)}</small>
        <small>
          الميزانية <span className="n">{formatInt(project.budget)}</span> ج.م
          {project.reserve && (
            <>
              {" "}
              (المتاح بعد احتياطي 5٪: <span className="n">{formatInt(usableBudget(project))}</span>)
            </>
          )}
        </small>
        {review.message && <p className={e.message}>رسالة صاحب الشقة: {review.message}</p>}
      </section>

      <EstimateSheet project={project} spaces={spaces} quotes={{}} catalog={catalog} suppliers={suppliers} today={todayIso()} />
      <EstimateNotes extras={project.extras} />

      <form className={`${s.card} ${e.form}`} onSubmit={send} noValidate aria-label="ملاحظاتك">
        <h2>ملاحظاتك</h2>
        <fieldset className={e.verdict}>
          <legend>رأيك في المقايسة</legend>
          <label>
            <input type="radio" name="verdict" checked={verdict === "ok"} onChange={() => (setVerdict("ok"), setError(""))} /> مظبوطة
          </label>
          <label>
            <input type="radio" name="verdict" checked={verdict === "changes"} onChange={() => (setVerdict("changes"), setError(""))} /> محتاجة
            تعديلات
          </label>
        </fieldset>
        <div className={s.field}>
          <label htmlFor="summary">الرأي العام</label>
          <textarea
            id="summary"
            className={`${s.input} ${e.textarea} ${e.summary}`}
            rows={4}
            maxLength={1000}
            value={summary}
            placeholder="مثلاً: الكميات مظبوطة، بس زوّد الهالك في السيراميك لأن الأوض مش قايمة"
            onChange={(ev) => setSummary(ev.target.value)}
          />
        </div>
        {spaces.map((sp) => (
          <div key={sp.id} className={s.field}>
            <label htmlFor={`note-${sp.id}`}>
              {sp.name}
              {spaceWhere(sp, project.kind) && <> · {spaceWhere(sp, project.kind)}</>} (اختياري)
            </label>
            <textarea
              id={`note-${sp.id}`}
              className={`${s.input} ${e.textarea}`}
              rows={2}
              maxLength={500}
              value={notes[sp.id] ?? ""}
              onChange={(ev) => setNotes({ ...notes, [sp.id]: ev.target.value })}
            />
          </div>
        ))}
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}
        <Button type="submit" variant="yellow" disabled={busy}>
          {busy ? "بنبعت…" : review.status === "done" ? "ابعت الملاحظات المعدّلة" : "ابعت الملاحظات"}
        </Button>
      </form>
    </div>
  );
}
