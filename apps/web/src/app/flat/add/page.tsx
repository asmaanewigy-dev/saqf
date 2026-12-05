"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DimsStep } from "@/components/space/DimsStep";
import { TypeStep } from "@/components/space/TypeStep";
import { useToast } from "@/components/ui";
import { newSpaceForm, newSpaceId, toSpace } from "@/lib/spaceForm";
import { useFlat } from "@/state/FlatProvider";

/** إضافة حيز: النوع والاسم، وبعدها الأبعاد (تاسك #12) */
export default function AddSpacePage() {
  const router = useRouter();
  const toast = useToast();
  const { update } = useFlat();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState(newSpaceForm);

  const save = () => {
    const space = toSpace(form, newSpaceId());
    update((f) => ({ ...f, spaces: [...f.spaces, space] }));
    toast(`اتضاف ${space.name}`);
    router.push(`/flat/space/${space.id}`);
  };

  return step === 1 ? (
    <TypeStep
      form={form}
      onChange={setForm}
      onCancel={() => router.push("/flat")}
      onNext={() => {
        setStep(2);
        window.scrollTo(0, 0);
      }}
    />
  ) : (
    <DimsStep form={form} onChange={setForm} onBack={() => setStep(1)} onSave={save} />
  );
}
