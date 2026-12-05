"use client";

import { useState } from "react";
import {
  Button, Card, Chip, Chips, ChipSelect, IconButton, Sheet, Stepper, Steps, Switch, ToastProvider, useToast,
} from "@/components/ui";
import { formatDecimal, formatInt } from "@/lib/format";
import { Plan } from "@/components/plan/Plan";
import { demoSpaces } from "@saqf/engine";
import d from "./design.module.css";

const COLORS = ["ground", "card", "text", "muted", "line", "soft", "blue", "yellow", "good", "bad", "hero", "strong"];

function Showcase() {
  const toast = useToast();
  const [length, setLength] = useState(4);
  const [doors, setDoors] = useState(1);
  const [reserve, setReserve] = useState(true);
  const [status, setStatus] = useState<"brick" | "plastered">("brick");
  const [kept, setKept] = useState<string[]>(["الحمام"]);
  const [sheet, setSheet] = useState(false);

  return (
    <main className={d.page}>
      <h1 style={{ fontSize: 26 }}>مكونات سقف</h1>

      <section className={d.section}>
        <h2>الألوان</h2>
        <div className={d.swatches}>
          {COLORS.map((c) => (
            <div key={c} className={d.swatchItem}>
              <div className={d.swatch} style={{ background: `var(--${c})` }} />
              <small>{c}</small>
            </div>
          ))}
        </div>
      </section>

      <section className={d.section}>
        <h2>الخطوط والأرقام</h2>
        <h1 style={{ fontSize: 22 }}>شقة سموحة</h1>
        <p style={{ margin: 0 }}>
          الإجمالي <span className="n">{formatInt(261961.4)}</span> ج.م · الأرضية <span className="n">{formatDecimal(29.25)}</span> م²
        </p>
      </section>

      <section className={d.section}>
        <h2>الأزرار</h2>
        <Button variant="yellow">ابدأ حصر شقتك</Button>
        <Button variant="blue">التالي: الأبعاد</Button>
        <Button variant="strong">اعتمد الاختيار</Button>
        <Button variant="outline">اطبع المقايسة</Button>
        <Button variant="danger">احذف الحيز ده</Button>
        <div className={d.row}>
          <Button variant="blue" size="sm">غيّر</Button>
          <Button variant="outline" size="sm">طبّق</Button>
          <Button variant="blue" size="sm" disabled>معطّل</Button>
        </div>
        <div className={d.hero}>
          <Button variant="outline" onHero>جرّب بشقة تجريبية</Button>
          <div className={d.row}>
            <IconButton icon="close" label="إغلاق" onHero />
            <IconButton icon="edit" label="تعديل" onHero />
          </div>
        </div>
        <div className={d.row}>
          <IconButton icon="back" label="رجوع" />
          <IconButton icon="edit" label="تعديل" />
          <IconButton icon="close" label="إغلاق" />
        </div>
      </section>

      <section className={d.section}>
        <h2>العدادات</h2>
        <Stepper
          label="الطول"
          display={`${formatDecimal(length)} m`}
          onDecrease={() => setLength((v) => Math.max(1, Math.round((v - 0.1) * 100) / 100))}
          onIncrease={() => setLength((v) => Math.min(12, Math.round((v + 0.1) * 100) / 100))}
          canDecrease={length > 1}
          canIncrease={length < 12}
        />
        <Stepper
          label="أبواب"
          display={String(doors)}
          onDecrease={() => setDoors((v) => v - 1)}
          onIncrease={() => setDoors((v) => v + 1)}
          canDecrease={doors > 0}
          canIncrease={doors < 3}
        />
      </section>

      <section className={d.section}>
        <h2>الاختيارات</h2>
        <ChipSelect
          label="حالة الشقة"
          value={status}
          onChange={setStatus}
          options={[["brick", "طوب أحمر"], ["plastered", "محارة جاهزة"]] as const}
        />
        <Chips label="الأحياز المحمية">
          {["الريسبشن", "الحمام", "المطبخ"].map((n) => (
            <Chip key={n} pressed={kept.includes(n)} onClick={() => setKept((k) => (k.includes(n) ? k.filter((x) => x !== n) : [...k, n]))}>
              {n}
            </Chip>
          ))}
        </Chips>
        <Switch checked={reserve} onChange={setReserve} title="سيب 5٪ احتياطي للمفاجآت" description="شروخ، زيادة أسعار، أو بند اتنسى" />
      </section>

      <section className={d.section}>
        <h2>الكروت والخطوات</h2>
        <Card>
          <b>كارت</b>
          <p style={{ margin: 0, color: "var(--muted)" }}>محتوى الكارت.</p>
        </Card>
        <Steps current={1} total={2} />
        <Steps current={2} total={2} />
      </section>

      <section className={d.section}>
        <h2>المسقط</h2>
        <Card>
          <Plan space={demoSpaces()[0]!} width={354} height={190} withDims />
        </Card>
        <Card>
          <Plan space={demoSpaces()[3]!} width={354} height={190} withDims />
        </Card>
        <div className={d.row}>
          {demoSpaces().map((sp) => (
            <Plan key={sp.id} space={sp} width={56} height={44} />
          ))}
        </div>
      </section>

      <section className={d.section}>
        <h2>النوافذ والرسائل</h2>
        <Button variant="outline" onClick={() => setSheet(true)}>افتح نافذة</Button>
        <Button variant="outline" onClick={() => toast("اتحفظت الأبعاد")}>اعرض رسالة</Button>
      </section>

      <Sheet open={sheet} onClose={() => setSheet(false)} label="أرضيات">
        <div className={d.sheetHead}>
          <h2 style={{ fontSize: 20 }}>أرضيات</h2>
          <IconButton icon="close" label="إغلاق" onHero onClick={() => setSheet(false)} />
        </div>
        <div className={d.sheetBody}>
          <p style={{ margin: 0 }}>كل اختيار بيحرّك إجمالي الشقة على طول.</p>
          <Button variant="strong" onClick={() => setSheet(false)}>اعتمد الاختيار</Button>
        </div>
      </Sheet>
    </main>
  );
}

export function DesignShowcase() {
  return (
    <ToastProvider>
      <Showcase />
    </ToastProvider>
  );
}
