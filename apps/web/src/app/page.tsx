import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import btn from "@/components/ui/ui.module.css";
import s from "./page.module.css";

// الأعمدة بتنزل تحت خط السقف: كل عمود حيز من الشقة
const BARS: [flex: number, height: number, color: string][] = [
  [3, 58, "#2446F0"],
  [2, 46, "#4A66F5"],
  [1.6, 38, "#7189F8"],
  [1.2, 28, "#9CAEFB"],
  [0.8, 20, "#C6D0FD"],
];

/** شاشة البداية (تاسك #10) */
export default function Splash() {
  return (
    <main className={s.splash}>
      <div className={s.bar}>
        <div className={s.brand}>
          <Logo />
          <b>سقف</b>
        </div>
        <span className={s.city}>الإسكندرية</span>
      </div>

      <div className={s.body}>
        <div className={s.ceil} aria-hidden="true">
          <i />
          <b />
          <i />
        </div>
        <div className={s.ceilLabels} aria-hidden="true">
          <span>ميزانيتك</span>
          <span className="n">250,000 EGP</span>
        </div>
        <h1 className={s.title}>سقف</h1>
        <div className={s.bars} aria-hidden="true">
          {BARS.map(([flex, height, color]) => (
            <span key={color} style={{ flex, height, background: color }} />
          ))}
        </div>
        <p className={s.tagline}>شطّب شقتك تحت سقف ميزانيتك.</p>
        <p className={s.lead}>
          دخّل أبعاد شقتك، اختار خاماتك من موردين الإسكندرية، واعرف هتدفع كام بالظبط قبل ما تشتري حاجة.
        </p>
      </div>

      <div className={s.actions}>
        <Link href="/flat" className={`${btn.btn} ${btn.yellow}`}>
          ابدأ حصر شقتك
        </Link>
        <Link href="/flat?demo=1" className={`${btn.btn} ${btn.outline} ${btn.onHero}`}>
          جرّب بشقة تجريبية
        </Link>
        <p className={s.login}>
          أو جرّب <Link href="/flat?demo=villa">بفيلا بدورين</Link> أو <Link href="/flat?demo=shop">بمحل تجاري</Link>
        </p>
        <Link href="/login" className={s.login}>
          عندك حساب؟ سجّل دخول
        </Link>
        <Link href="/privacy" className={s.login}>
          سياسة الخصوصية
        </Link>
      </div>
    </main>
  );
}
