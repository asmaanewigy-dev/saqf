"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";
import ui from "@/components/ui/ui.module.css";
import s from "./account.module.css";

type Me = { available: boolean; user: { id: string; label: string } | null };

/** كارت الحساب في الإعدادات: مين داخل، وزرار دخول أو خروج */
export function AccountCard() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json() as Promise<Me>)
      .then(setMe)
      .catch(() => setMe({ available: false, user: null }));
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setMe((m) => m && { ...m, user: null });
  };

  // لسه بيحمّل، أو السيرفر مش متوصل بقاعدة بيانات: منعرضش حاجة
  if (!me?.available) return null;

  return (
    <Card className={s.card} aria-label="الحساب">
      {me.user ? (
        <>
          <div>
            <b>
              داخل بـ <span className="n">{me.user.label}</span>
            </b>
            <small>
              حفظ الشقة على حسابك جاي قريب. لحد دلوقتي متحفظة على الجهاز ده.
            </small>
          </div>
          <Button variant="outline" size="sm" onClick={logout}>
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
