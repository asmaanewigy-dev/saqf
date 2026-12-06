import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import type { SpaceForm } from "@saqf/shared/spaceForm";
import { SpaceFormView } from "@/space/SpaceFormView";
import { NotFound } from "@/space/NotFound";
import { useFlat } from "@/state/flat";
import { useToast } from "@/ui";

/** تعديل أبعاد حيز موجود */
export default function EditDims() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { flat, update } = useFlat();
  const toast = useToast();
  const space = flat?.spaces.find((sp) => sp.id === id);
  const [form, setForm] = useState<SpaceForm | null>(space ?? null);
  if (!space || !form) return <NotFound />;

  const save = () => {
    update((f) => ({
      ...f,
      spaces: f.spaces.map((sp) => (sp.id === id ? { ...sp, L: form.L, W: form.W, doors: form.doors, windows: form.windows, storey: form.storey ?? sp.storey } : sp)),
    }));
    toast("اتحفظت الأبعاد");
    router.back();
  };

  return <SpaceFormView form={form} onChange={setForm} onSave={save} editing={space} />;
}
