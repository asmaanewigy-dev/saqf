"use client";

import { useCallback, useEffect, useState } from "react";
import { useFlat } from "./FlatProvider";
import { api, type OwnerReview } from "./sync";

/**
 * مراجعة المهندس للشقة المفتوحة (تاسك #34).
 * undefined = لسه بنسأل، null = مفيش مراجعة (أو الشقة مش على الحساب).
 */
export function useReview() {
  const { account, flat } = useFlat();
  const serverId = flat?.serverId;
  const signedIn = !!account?.user;
  const [review, setReview] = useState<OwnerReview | null | undefined>(undefined);

  const refresh = useCallback(async () => {
    if (!signedIn || !serverId) return setReview(null);
    const res = await api.review(serverId).catch(() => null);
    setReview(res?.status === 200 && res.data ? res.data.review : null);
  }, [signedIn, serverId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { review, setReview, refresh };
}
