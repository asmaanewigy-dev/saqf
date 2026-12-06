import { usePathname } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { FEEDBACK_CONTACT_MAX, FEEDBACK_MESSAGE_MAX, RATINGS, feedbackBody, feedbackError } from "@saqf/shared/feedback";
import { apiUrl } from "@/lib/api";
import { Button } from "./Button";
import { Card } from "./Card";
import { ChipSelect } from "./Chips";
import { Field } from "./Field";
import { Sheet } from "./Sheet";
import { useToast } from "./Toast";
import { Txt } from "./Txt";

type Rating = (typeof RATINGS)[number][0];

/**
 * "رأيك يهمنا" (تاسك #36): نفس فورم الموقع، والرأي بيروح لنفس لوحة الإدارة.
 * محتاج عنوان الموقع (EXPO_PUBLIC_API_URL). من غيره الكارت بيقول إن الإرسال لسه مش متاح.
 */
export function FeedbackCard({ title = "رأيك يهمنا", lead = "سقف لسه في التجربة. قولنا إيه اللي عجبك وإيه اللي مش واضح." }: { title?: string; lead?: string }) {
  const [open, setOpen] = useState(false);
  const url = apiUrl("/api/feedback");
  return (
    <Card>
      <Txt weight="bold">{title}</Txt>
      <Txt variant="small" muted>
        {url ? lead : "إرسال الرأي من التطبيق هيشتغل لما الموقع يتنشر."}
      </Txt>
      <Button title="اكتب رأيك" variant="outline" size="sm" disabled={!url} onPress={() => setOpen(true)} style={{ alignSelf: "flex-start" }} />
      {url && (
        <Sheet open={open} onClose={() => setOpen(false)} label="رأيك في سقف">
          {open && <FeedbackForm url={url} onDone={() => setOpen(false)} />}
        </Sheet>
      )}
    </Card>
  );
}

function FeedbackForm({ url, onDone }: { url: string; onDone: () => void }) {
  const page = usePathname();
  const toast = useToast();
  const [rating, setRating] = useState<Rating | "">("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const err = feedbackError(message);
    if (err) return setError(err);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(feedbackBody({ rating: rating ? Number(rating) : null, message, contact, page, source: "mobile" })),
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
    <>
      <Txt variant="h2">رأيك في سقف</Txt>
      <View style={{ gap: 8 }}>
        <Txt weight="bold">قد إيه سقف مفيد ليك؟ (اختياري)</Txt>
        <ChipSelect label="التقييم" value={rating as Rating} options={RATINGS} onChange={(v) => setRating(v === rating ? "" : v)} />
      </View>
      <Field
        label="رأيك"
        value={message}
        multiline
        numberOfLines={5}
        style={{ minHeight: 120, textAlignVertical: "top" }}
        maxLength={FEEDBACK_MESSAGE_MAX}
        placeholder="مثلاً: الأسعار قريبة من اللي سمعته، بس مش فاهم يعني إيه هالك"
        onChangeText={(t) => {
          setMessage(t);
          if (error) setError(null);
        }}
        error={error}
      />
      <Field label="رقمك أو إيميلك لو حابب نكلمك (اختياري)" value={contact} maxLength={FEEDBACK_CONTACT_MAX} onChangeText={setContact} />
      <Button title="ابعت" variant="strong" busy={busy} onPress={submit} />
      <Button title="إلغاء" variant="outline" onPress={onDone} />
    </>
  );
}
