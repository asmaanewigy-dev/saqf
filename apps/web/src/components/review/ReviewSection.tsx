"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card, useToast } from "@/components/ui";
import { formatDateAr } from "@/lib/format";
import { useFlat } from "@/state/FlatProvider";
import { api, type OwnerReview } from "@/state/sync";
import { useReview } from "@/state/useReview";
import s from "./review.module.css";

/**
 * مراجعة المقايسة من مهندس (تاسك #34): الطلب، وحالته، وملاحظات المهندس.
 * ملاحظات المهندس بتطلع في الـ PDF كمان، والزراير لأ.
 */
export function ReviewSection() {
  const { account, flat, flush } = useFlat();
  const toast = useToast();
  const { review, setReview } = useReview();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!flat || !account?.available) return null;
  const signedIn = !!account.user;
  const spaceName = (id: string) => flat.spaces.find((sp) => sp.id === id)?.name;

  const ask = async () => {
    setBusy(true);
    setError("");
    const id = await flush().catch(() => null);
    const res = id ? await api.requestReview(id, message).catch(() => null) : null;
    setBusy(false);
    if (!res || res.status !== 201 || !res.data?.review) return setError(res?.data?.error ?? "مقدرناش نبعت الطلب. اتأكد من النت وجرّب تاني.");
    setReview(res.data.review);
    setMessage("");
    toast("اتبعت طلب المراجعة");
  };

  const cancel = async () => {
    setBusy(true);
    const id = await flush().catch(() => null);
    const res = id ? await api.cancelReview(id).catch(() => null) : null;
    setBusy(false);
    if (!res || res.status !== 200) return toast(res?.data?.error ?? "مقدرناش نلغي الطلب. جرّب تاني.");
    setReview(null);
    toast("اتلغى طلب المراجعة");
  };

  const form = (again: boolean) => (
    <div className={s.noPrint}>
      <label className={s.label} htmlFor="review-message">
        رسالة للمهندس (اختياري)
      </label>
      <textarea
        id="review-message"
        className={s.textarea}
        rows={2}
        maxLength={300}
        placeholder="مثلاً: عايز أتأكد من كميات الحمام والمطبخ"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      <Button variant={again ? "outline" : "blue"} onClick={ask} disabled={busy}>
        {busy ? "بنبعت…" : again ? "اطلب مراجعة جديدة" : "اطلب مراجعة"}
      </Button>
    </div>
  );

  return (
    <Card className={`${s.card} ${review?.status !== "done" ? s.noPrint : ""}`} aria-label="مراجعة مهندس">
      <div className={s.head}>
        <h2>مراجعة مهندس</h2>
        {review && <Status review={review} />}
      </div>

      {!signedIn ? (
        <>
          <p className={s.muted}>مهندس من سقف يراجع الكميات والخامات ويقولك رأيه قبل ما تشتري. لازم شقتك تكون متحفظة على حسابك.</p>
          <Link href="/login?next=/flat/estimate" className={s.link}>
            سجّل دخول
          </Link>
        </>
      ) : review === undefined ? (
        <p className={s.muted}>لحظة…</p>
      ) : review === null ? (
        <>
          <p className={s.muted}>
            مهندس من سقف يراجع الكميات والخامات ويكتبلك ملاحظاته على كل حيز. المهندس بيشوف الشقة وميزانيتها بس، من غير اسمك أو
            رقمك.
          </p>
          {form(false)}
        </>
      ) : review.status === "requested" ? (
        <>
          <p className={s.muted}>
            طلبك اتبعت {formatDateAr(review.requestedAt)}، ومستني مهندس ياخده. هنوريك ملاحظاته هنا أول ما يخلّص.
          </p>
          {review.message && <p className={s.quote}>رسالتك: {review.message}</p>}
          <button className={`${s.linkBtn} ${s.noPrint}`} onClick={cancel} disabled={busy}>
            الغي الطلب
          </button>
        </>
      ) : review.status === "in_review" ? (
        <p className={s.muted}>مهندس بيراجع مقايستك دلوقتي. لو عدّلت في الشقة، هيشوف آخر نسخة.</p>
      ) : (
        <>
          {review.stale && (
            <p className={s.stale} role="status">
              عدّلت في الشقة بعد المراجعة، فالملاحظات دي على النسخة القديمة.
            </p>
          )}
          <p className={s.summary}>{review.summary}</p>
          {Object.keys(review.notes).length > 0 && (
            <ul className={s.notes}>
              {orderedNotes(review.notes, flat.spaces).map(([id, note]) => (
                <li key={id}>
                  <b>{spaceName(id) ?? "حيز اتحذف"}</b>
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          )}
          <small className={s.muted}>راجعها المهندس {review.doneAt && formatDateAr(review.doneAt)}</small>
          {form(true)}
        </>
      )}
    </Card>
  );
}

/** الملاحظات بترتيب الأحياز في الشقة، واللي على أحياز اتحذفت في الآخر */
const orderedNotes = (notes: Record<string, string>, spaces: { id: string }[]) => {
  const order = new Map(spaces.map((sp, i) => [sp.id, i]));
  return Object.entries(notes).sort(([a], [b]) => (order.get(a) ?? 1e9) - (order.get(b) ?? 1e9));
};

function Status({ review }: { review: OwnerReview }) {
  if (review.status === "requested") return <span className={s.tag}>مستني مهندس</span>;
  if (review.status === "in_review") return <span className={s.tag}>بيتراجع</span>;
  return review.verdict === "ok" ? (
    <span className={`${s.tag} ${s.ok}`}>المقايسة مظبوطة</span>
  ) : (
    <span className={`${s.tag} ${s.changes}`}>محتاجة تعديلات</span>
  );
}

/** ملاحظة المهندس على حيز واحد (في صفحة الحيز) */
export function SpaceReviewNote({ spaceId }: { spaceId: string }) {
  const { review } = useReview();
  const note = review?.status === "done" ? review.notes[spaceId] : undefined;
  if (!note) return null;
  return (
    <Card className={s.spaceNote} aria-label="ملاحظة المهندس">
      <b>ملاحظة المهندس</b>
      <p>{note}</p>
      {review?.stale && <small className={s.muted}>الملاحظة دي اتكتبت قبل آخر تعديل في الشقة.</small>}
    </Card>
  );
}
