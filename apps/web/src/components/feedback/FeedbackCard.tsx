"use client";

import { usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FEEDBACK_CONTACT_MAX, FEEDBACK_MESSAGE_MAX, RATINGS, feedbackBody, feedbackError } from "@saqf/shared/feedback";
import { Button, Card, ChipSelect, Sheet, useToast } from "@/components/ui";
import s from "./feedback.module.css";

/**
 * "رأيك يهمنا" (تاسك #36): كارت بيفتح فورم صغير، والرأي بيوصل للوحة الإدارة.
 * مش لازم حساب، ورقم التواصل اختياري.
 */
export function FeedbackCard({ title = "رأيك يهمنا", lead = "سقف لسه في التجربة. قولنا إيه اللي عجبك وإيه اللي مش واضح." }: { title?: string; lead?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className={s.card}>
      <b>{title}</b>
      <p className={s.lead}>{lead}</p>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        اكتب رأيك
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} label="رأيك في سقف">
        {open && <FeedbackForm onDone={() => setOpen(false)} />}
      </Sheet>
    </Card>
  );
}

function FeedbackForm({ onDone }: { onDone: () => void }) {
  const page = usePathname();
  const toast = useToast();
  const [rating, setRating] = useState<(typeof RATINGS)[number][0] | "">("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = feedbackError(message);
    if (err) return setError(err);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(feedbackBody({ rating: rating ? Number(rating) : null, message, contact, page, source: "web" })),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return setError(data.error ?? "حصلت مشكلة. جرّب تاني.");
      toast("وصلنا رأيك. شكرًا!");
      onDone();
    } catch {
      setError("مفيش اتصال بالإنترنت.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <h2>رأيك في سقف</h2>
      <div>
        <span className={s.label}>قد إيه سقف مفيد ليك؟ (اختياري)</span>
        <ChipSelect label="التقييم" value={rating as (typeof RATINGS)[number][0]} options={RATINGS} onChange={(v) => setRating(v === rating ? "" : v)} />
      </div>
      <div>
        <label htmlFor="fb-message" className={s.label}>
          رأيك
        </label>
        <textarea
          id="fb-message"
          className={s.input}
          rows={5}
          maxLength={FEEDBACK_MESSAGE_MAX}
          placeholder="مثلاً: الأسعار قريبة من اللي سمعته، بس مش فاهم يعني إيه هالك"
          value={message}
          aria-invalid={!!error}
          aria-describedby={error ? "fb-error" : undefined}
          onChange={(e) => {
            setMessage(e.target.value);
            if (error) setError(null);
          }}
        />
      </div>
      <div>
        <label htmlFor="fb-contact" className={s.label}>
          رقمك أو إيميلك لو حابب نكلمك (اختياري)
        </label>
        <input id="fb-contact" className={s.input} dir="auto" maxLength={FEEDBACK_CONTACT_MAX} value={contact} onChange={(e) => setContact(e.target.value)} />
      </div>
      {error && (
        <p id="fb-error" className={s.error} role="alert">
          {error}
        </p>
      )}
      <Button type="submit" variant="strong" disabled={busy}>
        {busy ? "بيتبعت…" : "ابعت"}
      </Button>
      <Button variant="outline" onClick={onDone}>
        إلغاء
      </Button>
    </form>
  );
}
