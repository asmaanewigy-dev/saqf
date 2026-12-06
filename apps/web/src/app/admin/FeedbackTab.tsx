"use client";

import { useCallback, useEffect, useState } from "react";
import type { FeedbackItem } from "@saqf/db";
import { Button, ChipSelect, useToast } from "@/components/ui";
import { formatDateAr } from "@/lib/format";
import { issueText, ratingName } from "@/lib/feedbackIssue";
import { call } from "./api";
import s from "./admin.module.css";

type Summary = { total: number; open: number; average: number | null };
type Data = { items: FeedbackItem[]; summary: Summary };

/** آراء المستخدمين (تاسك #36): الجديد الأول، ويتعلّم "اتعمل" بملاحظة زي "تاسك #40" */
export function FeedbackTab() {
  const [filter, setFilter] = useState<"new" | "all">("new");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await call<Data>("GET", `/api/admin/feedback${filter === "new" ? "?status=new" : ""}`);
    if (res.ok) {
      setData(res.data);
      setError(null);
    } else setError(res.error);
  }, [filter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className={s.body}>
      {data && (
        <p className={s.hint}>
          <span className="n">{data.summary.total}</span> رأي، منهم <span className="n">{data.summary.open}</span> جديد
          {data.summary.average !== null && (
            <>
              {" "}
              · متوسط التقييم <span className="n">{data.summary.average}</span> من <span className="n">5</span>
            </>
          )}
        </p>
      )}
      <ChipSelect
        label="أنهي آراء"
        value={filter}
        options={[
          ["new", "الجديد"],
          ["all", "الكل"],
        ]}
        onChange={setFilter}
      />
      {error && (
        <p className={s.hint} role="alert">
          {error}
        </p>
      )}
      {data && data.items.length === 0 && <p className={s.hint}>{filter === "new" ? "مفيش آراء جديدة." : "لسه مفيش آراء."}</p>}
      <section className={s.group} aria-label="الآراء">
        {data?.items.map((f) => <FeedbackRow key={f.id} item={f} refresh={refresh} />)}
      </section>
    </div>
  );
}

function FeedbackRow({ item, refresh }: { item: FeedbackItem; refresh: () => Promise<void> }) {
  const toast = useToast();
  const [note, setNote] = useState(item.adminNote ?? "");
  const [busy, setBusy] = useState(false);

  const save = async (patch: { status?: "new" | "done"; adminNote?: string }) => {
    setBusy(true);
    const res = await call("PATCH", `/api/admin/feedback/${item.id}`, patch);
    setBusy(false);
    if (!res.ok) return toast(res.error);
    toast(patch.status === "done" ? "اتعلّم إنه اتعمل" : patch.status === "new" ? "رجع للجديد" : "اتحفظت الملاحظة");
    await refresh();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(issueText(item));
      toast("اتنسخ. الزقيه في تاسك جديد على GitHub");
    } catch {
      toast("النسخ مش متاح هنا");
    }
  };

  return (
    <article className={`${s.card} ${s.feedback}`} aria-label={`رأي ${formatDateAr(item.createdAt)}`}>
      <div className={s.feedbackMeta}>
        {item.rating && <span className={s.tagRating}>{ratingName(item.rating)}</span>}
        <span>{item.source === "mobile" ? "التطبيق" : "الموقع"}</span>
        {item.page && <span className="n">{item.page}</span>}
        <span>{formatDateAr(item.createdAt)}</span>
        {item.signedIn && <span>داخل بحساب</span>}
        {item.status === "done" && <span className={s.tagDone}>اتعمل</span>}
      </div>
      <p className={s.feedbackText}>{item.message}</p>
      {item.contact && (
        <p className={s.hint}>
          للتواصل: <span dir="auto">{item.contact}</span>
        </p>
      )}
      <label className={s.hint} htmlFor={`note-${item.id}`}>
        ملاحظتك (مثلاً: تاسك #40)
      </label>
      <input id={`note-${item.id}`} className={s.feedbackNote} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
      <div className={s.feedbackActions}>
        {note.trim() !== (item.adminNote ?? "") && (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => save({ adminNote: note })}>
            احفظ الملاحظة
          </Button>
        )}
        <Button size="sm" variant="outline" onClick={copy}>
          انسخ كتاسك
        </Button>
        {item.status === "new" ? (
          <Button size="sm" variant="strong" disabled={busy} onClick={() => save({ status: "done", adminNote: note })}>
            اتعمل
          </Button>
        ) : (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => save({ status: "new" })}>
            رجّعه للجديد
          </Button>
        )}
      </div>
    </article>
  );
}
