"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { DimsStep } from "@/components/space/DimsStep";
import { useToast } from "@/components/ui";
import type { SpaceForm } from "@/lib/spaceForm";
import { useFlat } from "@/state/FlatProvider";

/** تعديل أبعاد حيز موجود (تاسك #12) */
export default function EditDimsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { flat, update } = useFlat();
  const space = flat?.spaces.find((sp) => sp.id === id);
  const [form, setForm] = useState<SpaceForm | null>(space ?? null);

  if (!space || !form) {
    return (
      <div style={{ padding: "40px 18px", display: "flex", flexDirection: "column", gap: 12 }}>
        <h1 style={{ fontSize: 22 }}>الحيز ده مش موجود</h1>
        <Link href="/flat">رجوع للشقة</Link>
      </div>
    );
  }

  const save = () => {
    update((f) => ({
      ...f,
      spaces: f.spaces.map((sp) => (sp.id === id ? { ...sp, L: form.L, W: form.W, doors: form.doors, windows: form.windows, storey: form.storey ?? sp.storey } : sp)),
    }));
    toast("اتحفظت الأبعاد");
    router.push(`/flat/space/${id}`);
  };

  return <DimsStep form={form} onChange={setForm} onBack={() => router.push(`/flat/space/${id}`)} onSave={save} editing={space} />;
}
