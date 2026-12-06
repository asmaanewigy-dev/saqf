"use client";

import { useState } from "react";
import { itemsFor, priceItem, totals, usableBudget, TIER_NAME, todayIso, type ItemKey, type Space, type Tier } from "@saqf/engine";
import { Button, IconButton, Sheet, useToast } from "@/components/ui";
import { formatDecimal, formatInt } from "@/lib/format";
import { PriceDate, Unavailable } from "@/components/price/PriceDate";
import { useCatalog } from "@/state/CatalogProvider";
import { useFlat } from "@/state/FlatProvider";
import { useActiveQuotes } from "@/state/useActiveQuotes";
import { Swatch } from "./Swatch";
import s from "./swap.module.css";

/**
 * نافذة تغيير الخامة لبند في حيز (تاسك #15).
 * كل اختيار بيورّي إجمالي الشقة الجديد مقابل السقف، والتغيير بيتحفظ بس لما المستخدم يعتمد.
 */
export function SwapSheet({ space, itemKey, onClose }: { space: Space; itemKey: ItemKey | null; onClose: () => void }) {
  const { catalog } = useCatalog();
  return (
    <Sheet open={itemKey !== null} onClose={onClose} label={itemKey ? catalog[itemKey].name : ""}>
      {itemKey && <SwapContent key={itemKey} space={space} itemKey={itemKey} onClose={onClose} />}
    </Sheet>
  );
}

function SwapContent({ space, itemKey, onClose }: { space: Space; itemKey: ItemKey; onClose: () => void }) {
  const { flat, update } = useFlat();
  const quotes = useActiveQuotes();
  const toast = useToast();
  const { catalog, suppliers } = useCatalog();
  const item = flat ? itemsFor(space, flat.project).find((i) => i.key === itemKey) : undefined;
  const current = flat && item ? priceItem(space, item, flat.project.level, { catalog }) : undefined;
  const [pick, setPick] = useState<Tier | undefined>(current?.opt.tier);

  if (!flat || !item || !current || !pick) return null;
  const { project, spaces } = flat;
  const cat = catalog[itemKey];
  const today = todayIso();

  // إجمالي الشقة لو اخترنا المستوى ده (بالنقل وعروض الموردين)
  const houseWith = (tier: Tier) =>
    totals(
      spaces.map((sp) => (sp.id === space.id ? { ...sp, sel: { ...sp.sel, [itemKey]: tier } } : sp)),
      project,
      quotes,
      catalog,
    ).total;
  const house = houseWith(pick);
  const cap = usableBudget(project);
  const scale = Math.max(house, cap, 1) * 1.1;
  const pct = (v: number) => `${((v / scale) * 100).toFixed(1)}%`;

  const confirm = () => {
    update((f) => ({
      ...f,
      spaces: f.spaces.map((sp) => (sp.id === space.id ? { ...sp, sel: { ...sp.sel, [itemKey]: pick } } : sp)),
    }));
    if (pick !== current.opt.tier) toast("اتغيّر المنتج");
    onClose();
  };

  return (
    <>
      <div className={s.head}>
        <div className={s.bar}>
          <IconButton icon="close" label="إغلاق" onHero onClick={onClose} />
          <span className={s.context}>
            {space.name} · <span className="n">{formatDecimal(item.net)}</span> {cat.unit}
          </span>
        </div>
        <h2 className={s.title}>{cat.name}</h2>
        <div className={s.lead}>كل اختيار بيحرّك إجمالي الشقة على طول.</div>
        <div className={s.gauge}>
          <div className={s.mark} style={{ insetInlineStart: 0, width: pct(cap) }}>
            <span>السقف</span>
          </div>
          <div className={s.track} role="img" aria-label={`إجمالي الشقة ${formatInt(house)} مقابل سقف ${formatInt(cap)}`}>
            <div className={s.fill} style={{ width: pct(house), background: house > cap ? "#fff" : "var(--yellow)" }} />
          </div>
        </div>
        <div className={s.bar} style={{ marginTop: 10 }} aria-live="polite">
          <b className={`${s.house} n`}>{formatInt(house)} ج.م</b>
          <span className={s.houseNote}>
            {house > cap ? "فوق السقف بـ " : "تحت السقف بـ "}
            <span className="n">{formatInt(Math.abs(house - cap))}</span>
          </span>
        </div>
      </div>

      <div className={s.body}>
        <div role="group" aria-label="الاختيارات">
          {cat.options.map((o) => {
            const priced = priceItem(space, item, project.level, { tier: o.tier, catalog });
            const delta = priced.total - current.total;
            const isCurrent = o.tier === current.opt.tier;
            return (
              <button key={o.tier} type="button" className={s.opt} aria-pressed={o.tier === pick} onClick={() => setPick(o.tier)}>
                <Swatch option={o} size={54} />
                <span className={s.optText}>
                  <span className={s.optRow}>
                    <b>{o.name}</b>
                    <b className={`${s.optPrice} n`}>{formatInt(priced.total)}</b>
                  </span>
                  <span className={s.optRow}>
                    <span className={s.optMeta}>
                      <span className="n">{formatInt(o.price)}</span> ج.م/{cat.unit} · {suppliers[o.sup]?.name ?? o.sup}
                    </span>
                    {isCurrent ? (
                      <span className={s.same}>الحالي</span>
                    ) : (
                      <span className={delta < 0 ? s.good : s.bad}>
                        <span className="n">
                          {delta < 0 ? "−" : "+"}
                          {formatInt(Math.abs(delta))}
                        </span>
                      </span>
                    )}
                  </span>
                  <span className={s.optSmall}>
                    {TIER_NAME[o.tier]} · <PriceDate opt={o} today={today} />
                    <Unavailable opt={o} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <Button variant="strong" className={s.confirm} onClick={confirm}>
          اعتمد الاختيار
        </Button>
      </div>
    </>
  );
}
