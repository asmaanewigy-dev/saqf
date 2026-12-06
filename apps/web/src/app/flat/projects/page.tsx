"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, Sheet, useToast } from "@/components/ui";
import ui from "@/components/ui/ui.module.css";
import { formatDateAr, formatInt } from "@/lib/format";
import { useFlat } from "@/state/FlatProvider";
import { api, type ProjectListItem } from "@/state/sync";
import s from "./projects.module.css";

/** لستة شقق المستخدم: يفتح، ينسخ، يمسح، أو يبدأ شقة جديدة (تاسك #23) */
export default function ProjectsPage() {
  const { flat, account, flush, openProject, createProject } = useFlat();
  const router = useRouter();
  const toast = useToast();
  const [list, setList] = useState<ProjectListItem[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<ProjectListItem | null>(null);
  const signedIn = !!account?.user;

  const refresh = useCallback(async () => {
    // نحفظ الشقة المفتوحة الأول عشان اللستة تبقى محدّثة
    await flush().catch(() => undefined);
    const res = await api.list().catch(() => null);
    if (res?.data && res.status === 200) {
      setList(res.data.projects);
      setError("");
    } else setError("مقدرناش نجيب شققك. اتأكد من النت وجرّب تاني.");
  }, [flush]);

  useEffect(() => {
    if (signedIn) void refresh();
  }, [signedIn, refresh]);

  if (!account) return null;

  if (!signedIn) {
    return (
      <div className={s.page}>
        <h1 className={s.title}>شققي</h1>
        <Card>
          <p className={s.lead}>
            {account.available
              ? "سجّل دخول عشان تعمل أكتر من شقة، وتنسخ شقة عشان تجرّب عليها تشطيب تاني، وتفتحهم من أي جهاز."
              : "الحفظ على الحساب مش متاح دلوقتي، فعندك شقة واحدة متحفظة على الجهاز ده."}
          </p>
          {account.available && (
            <Link
              href="/login?next=/flat/projects"
              className={`${ui.btn} ${ui.blue}`}
              style={{ marginTop: 12 }}
            >
              سجّل دخول
            </Link>
          )}
        </Card>
      </div>
    );
  }

  const open = async (p: ProjectListItem) => {
    if (p.id !== flat?.serverId) {
      setBusy(p.id);
      const ok = await openProject(p.id);
      setBusy(null);
      if (!ok) return toast("مقدرناش نفتح الشقة دي. جرّب تاني.");
    }
    router.push("/flat");
  };

  const duplicate = async (p: ProjectListItem) => {
    setBusy(p.id);
    await flush().catch(() => undefined);
    const res = await api.duplicate(p.id).catch(() => null);
    setBusy(null);
    if (res?.status !== 201) return toast("مقدرناش ننسخ الشقة. جرّب تاني.");
    toast(`اتعملت "${res.data!.project.name}"`);
    await refresh();
  };

  const remove = async () => {
    const p = toDelete!;
    setToDelete(null);
    setBusy(p.id);
    const isCurrent = p.id === flat?.serverId;
    if (isCurrent) await flush().catch(() => undefined);
    const res = await api.remove(p.id).catch(() => null);
    if (res?.status !== 204) {
      setBusy(null);
      return toast("مقدرناش نمسح الشقة. جرّب تاني.");
    }
    // لو مسح الشقة المفتوحة: نفتح اللي بعدها، أو نبدأ واحدة جديدة
    if (isCurrent) {
      const next = list?.find((x) => x.id !== p.id);
      if (!(next && (await openProject(next.id)))) await createProject();
    }
    setBusy(null);
    toast(`اتمسحت ${p.name}`);
    await refresh();
  };

  const startNew = async () => {
    setBusy("new");
    await createProject();
    setBusy(null);
    router.push("/flat/settings");
  };

  return (
    <div className={s.page}>
      <div className={s.bar}>
        <h1 className={s.title}>شققي</h1>
        <Button
          variant="blue"
          size="sm"
          onClick={startNew}
          disabled={busy !== null}
        >
          + شقة جديدة
        </Button>
      </div>
      <p className={s.lead}>
        اعمل نسخة من شقتك عشان تجرّب عليها تشطيب تاني من غير ما تبوّظ الأصلية.
      </p>

      {error && (
        <p className={s.empty} role="alert">
          {error}
        </p>
      )}
      {!list && !error && <p className={s.empty}>بنجيب شققك…</p>}
      {list?.length === 0 && (
        <p className={s.empty}>لسه مفيش شقق متحفظة على حسابك.</p>
      )}

      {list?.map((p) => {
        const current = p.id === flat?.serverId;
        return (
          <section
            key={p.id}
            className={s.item}
            data-current={current}
            aria-busy={busy === p.id}
          >
            <button
              type="button"
              className={s.open}
              onClick={() => open(p)}
              disabled={busy !== null}
            >
              <span className={s.text}>
                <span className={s.name}>
                  {p.name}
                  {current && <span className={s.tag}>مفتوحة</span>}
                </span>
                <span className={s.meta}>
                  <span className="n">{p.spaceCount}</span>{" "}
                  {p.spaceCount === 1 ? "حيز" : "أحياز"} · آخر تعديل{" "}
                  {formatDateAr(p.updatedAt)}
                </span>
              </span>
              <span className={s.money}>
                <b className={`${s.total} n`}>{formatInt(p.total)}</b>
                <span className={p.total > p.cap ? s.bad : s.good}>
                  {p.total > p.cap ? "فوق" : "تحت"} الميزانية
                </span>
              </span>
            </button>
            <div className={s.actions}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => duplicate(p)}
                disabled={busy !== null}
                aria-label={`انسخ ${p.name}`}
              >
                انسخ
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setToDelete(p)}
                disabled={busy !== null}
                aria-label={`امسح ${p.name}`}
              >
                امسح
              </Button>
            </div>
          </section>
        );
      })}

      <Sheet
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        label="تأكيد مسح الشقة"
      >
        {toDelete && (
          <div className={s.confirm}>
            <h2>تمسح {toDelete.name}؟</h2>
            <p>هتتمسح بكل أحيازها واختياراتها من حسابك، ومش هتقدر ترجّعها.</p>
            <Button variant="danger" onClick={remove}>
              أيوه، امسحها
            </Button>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              لأ، سيبها
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
