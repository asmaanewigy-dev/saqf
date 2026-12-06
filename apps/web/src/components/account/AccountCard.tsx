"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import ui from "@/components/ui/ui.module.css";
import { useFlat } from "@/state/FlatProvider";
import type { SyncStatus } from "@/state/sync";
import s from "./account.module.css";

const SYNC_TEXT: Record<SyncStatus, string> = {
  local: "",
  syncing: "بنحفظ على حسابك…",
  saved: "متحفظة على حسابك ✓ تقدر تفتحها من أي جهاز.",
  error:
    "مش قادرين نحفظ على حسابك دلوقتي. تعديلاتك متحفظة على الجهاز وهنحاول تاني.",
};

/** كارت الحساب في الإعدادات: مين داخل، وحالة الحفظ، وزرار دخول أو خروج */
export function AccountCard() {
  const { account, sync, signOut } = useFlat();
  const router = useRouter();

  // لسه بنسأل، أو السيرفر مش متوصل بقاعدة بيانات: منعرضش حاجة
  if (!account?.available) return null;

  return (
    <Card className={s.card} aria-label="الحساب">
      {account.user ? (
        <>
          <div>
            <b>
              داخل بـ <span className="n">{account.user.label}</span>
            </b>
            <small
              role="status"
              className={sync === "error" ? s.error : undefined}
            >
              {SYNC_TEXT[sync]}
            </small>
            <Link href="/flat/projects" className={s.more}>
              كل شققي ←
            </Link>
            {account.user.supplier && (
              <Link href="/supplier" className={s.more}>
                صفحة المورد ←
              </Link>
            )}
            {account.user.engineer && (
              <Link href="/engineer" className={s.more}>
                صفحة المهندس ←
              </Link>
            )}
            {account.user.admin && (
              <Link href="/admin" className={s.more}>
                لوحة الإدارة ←
              </Link>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await signOut();
              router.push("/");
            }}
          >
            خروج
          </Button>
        </>
      ) : (
        <>
          <div>
            <b>مش داخل بحساب</b>
            <small>شقتك متحفظة على الجهاز ده بس.</small>
          </div>
          <Link
            href="/login?next=/flat/settings"
            className={`${ui.btn} ${ui.blue} ${ui.sm}`}
          >
            سجّل دخول
          </Link>
        </>
      )}
    </Card>
  );
}
