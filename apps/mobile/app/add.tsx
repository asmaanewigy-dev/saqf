import { router } from "expo-router";
import { useState } from "react";
import { newSpaceForm, newSpaceId, toSpace } from "@saqf/shared/spaceForm";
import { typesFor } from "@saqf/shared/spaceTypes";
import { SpaceFormView } from "@/space/SpaceFormView";
import { useFlat } from "@/state/flat";
import { useToast } from "@/ui";

/** إضافة حيز جديد */
export default function AddSpace() {
  const { flat, update } = useFlat();
  const toast = useToast();
  const [form, setForm] = useState(() => {
    const types = typesFor(flat?.project.kind);
    return newSpaceForm(types.includes("bedroom") ? "bedroom" : types[0]);
  });

  const save = () => {
    const space = toSpace(form, newSpaceId());
    update((f) => ({ ...f, spaces: [...f.spaces, space] }));
    toast(`اتضاف ${space.name}`);
    router.replace(`/space/${space.id}`);
  };

  return <SpaceFormView form={form} onChange={setForm} onSave={save} />;
}
