"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { SpaceReviewNote } from "@/components/review/ReviewSection";
import { SPECIAL_STATS, spaceStats } from "@/lib/spaceStats";
import {
  geometry,
  spaceLines,
  TIER_NAME,
  todayIso,
  type ItemKey,
} from "@saqf/engine";
import { Plan } from "@/components/plan/Plan";
import { Swatch } from "@/components/space/Swatch";
import { SwapSheet } from "@/components/space/SwapSheet";
import s from "@/components/space/room.module.css";
import { Button, Icon, Sheet, useToast } from "@/components/ui";
import ui from "@/components/ui/ui.module.css";
import { formatDecimal, formatInt } from "@/lib/format";
import { SPACE_TYPES, spaceWhere } from "@/lib/spaceTypes";
import { PriceDate, Unavailable } from "@/components/price/PriceDate";
import { useCatalog } from "@/state/CatalogProvider";
import { useFlat } from "@/state/FlatProvider";

/** شاشة الحيز: المسقط والبنود بالكميات والخامات (تاسك #14) */
export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { flat, update } = useFlat();
  const { catalog, suppliers } = useCatalog();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [swapKey, setSwapKey] = useState<ItemKey | null>(null);
  const space = flat?.spaces.find((sp) => sp.id === id);

  if (!flat || !space) {
    return (
      <div
        style={{
          padding: "40px 18px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <h1 style={{ fontSize: 22 }}>الحيز ده مش موجود</h1>
        <Link href="/flat">رجوع للشقة</Link>
      </div>
    );
  }

  const { project } = flat;
  const g = geometry(space, project.height);
  const lines = spaceLines(space, project, catalog);
  const today = todayIso();
  const total = lines.reduce((sum, l) => sum + l.total, 0);
  const wallTile = lines.find((l) => l.key === "wallTile");

  const remove = () => {
    update((f) => ({ ...f, spaces: f.spaces.filter((sp) => sp.id !== id) }));
    toast(`اتحذف ${space.name}`);
    router.push("/flat");
  };

  return (
    <>
      <div className={s.head}>
        <div className={s.bar}>
          <Link href="/flat" className={ui.iconBtn} aria-label="رجوع للشقة">
            <Icon name="back" />
          </Link>
          <div className={s.center}>
            <h1 className={s.title}>{space.name}</h1>
            <div className={s.sub}>
              {SPACE_TYPES[space.type].name}
              {spaceWhere(space, project.kind) && (
                <> · {spaceWhere(space, project.kind)}</>
              )}{" "}
              · {lines.length} بند{space.keep ? " · محمي" : ""}
            </div>
          </div>
          <Link
            href={`/flat/space/${id}/dims`}
            className={ui.iconBtn}
            aria-label="تعديل الأبعاد"
          >
            <Icon name="edit" />
          </Link>
        </div>
        <div className={s.planWrap}>
          <Plan space={space} width={354} height={190} withDims />
        </div>
        <div className={s.stats}>
          {SPECIAL_STATS.includes(space.type) ? (
            spaceStats(space, project.height).map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b className="n">
                  {v.replace("m²", "م²").replace(/ m$/, " م")}
                </b>
              </div>
            ))
          ) : (
            <>
              <div>
                <small>أرضية</small>
                <b className="n">{formatDecimal(g.A)} م²</b>
              </div>
              <div>
                <small>{wallTile ? "تكسية حوائط" : "حوائط صافي"}</small>
                <b className="n">
                  {formatDecimal(wallTile ? wallTile.net : g.wallsNet)} م²
                </b>
              </div>
              <div>
                <small>ارتفاع السقف</small>
                <b className="n">{formatDecimal(g.H)} م</b>
              </div>
            </>
          )}
        </div>
      </div>

      <div className={s.body}>
        <SpaceReviewNote spaceId={space.id} />
        <div className={s.secHead}>
          <h2>البنود والخامات</h2>
          <b className={`${s.secTotal} n`}>{formatInt(total)} ج.م</b>
        </div>

        {lines.map((l) => (
          <article key={l.key} className={s.item}>
            <div className={s.top}>
              <b>{l.cat.name}</b>
              <b className="n">{formatInt(l.total)}</b>
            </div>
            <div className={s.qty}>
              <span className="n">{formatDecimal(l.net)}</span> {l.cat.unit}
              {l.cat.waste ? ` + هالك ${Math.round(l.cat.waste * 100)}٪` : ""}
              {l.packs ? (
                <>
                  {" = "}
                  <span className="n">{l.packs}</span> {l.cat.packName}
                </>
              ) : null}
              {" · "}
              {l.basis}
            </div>
            <div className={s.prod}>
              <Swatch option={l.opt} />
              <span className={s.prodText}>
                {l.opt.name}
                <span className={s.tier}>{TIER_NAME[l.opt.tier]}</span>
                <small>
                  {suppliers[l.opt.sup]?.name ?? l.opt.sup} ·{" "}
                  <span className="n">{formatInt(l.opt.price)}</span> ج.م/
                  {l.cat.unit} · <PriceDate opt={l.opt} today={today} />
                  <Unavailable opt={l.opt} />
                </small>
              </span>
              <Button
                variant="blue"
                size="sm"
                onClick={() => setSwapKey(l.key)}
                aria-label={`غيّر ${l.cat.name}`}
              >
                غيّر
              </Button>
            </div>
          </article>
        ))}

        {lines.length === 0 && (
          <p style={{ margin: 0, color: "var(--muted)" }}>
            مفيش بنود للحيز ده بالمقاسات دي.
          </p>
        )}

        <Button
          variant="danger"
          style={{ marginTop: 6 }}
          onClick={() => setConfirmDelete(true)}
        >
          احذف الحيز ده
        </Button>
      </div>

      <SwapSheet
        space={space}
        itemKey={swapKey}
        onClose={() => setSwapKey(null)}
      />

      <Sheet
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        label="تأكيد الحذف"
      >
        <div className={s.confirm}>
          <h2>تحذف {space.name}؟</h2>
          <p>
            هتتشال بنوده من المقايسة، والشقة هتنزل{" "}
            <span className="n">{formatInt(total)}</span> ج.م تقريبًا. مش هتقدر
            ترجّعه.
          </p>
          <Button variant="danger" onClick={remove}>
            أيوه، احذفه
          </Button>
          <Button variant="outline" onClick={() => setConfirmDelete(false)}>
            لأ، سيبه
          </Button>
        </div>
      </Sheet>
    </>
  );
}
