import Image from "next/image";
import Link from "next/link";
import { DEMO_CATALOG } from "@saqf/engine";
import { Logo } from "@/components/brand/Logo";
import s from "./page.module.css";

// الصور معمولة بالذكاء الاصطناعي لصفحة البداية بس (مش شقق حقيقية)
const IMG = (name: string) => `/landing/${name}.webp`;

const egp = (n: number) => n.toLocaleString("en-US");

// شريط الخامات: أسعار حقيقية من الكتالوج المبدئي
const STRIP: { item: keyof typeof DEMO_CATALOG; tier: number; color: string }[] = [
  { item: "floorTile", tier: 1, color: "#DADFE7" },
  { item: "wallTile", tier: 0, color: "#E4E1DA" },
  { item: "bathFloor", tier: 0, color: "#D9DCD8" },
  { item: "wallPaint", tier: 1, color: "#EFE6D8" },
  { item: "plaster", tier: 1, color: "#CFC8BC" },
  { item: "skirting", tier: 2, color: "#C9C6BF" },
];

const DEMOS = [
  { img: "living", title: "شقة سموحة", meta: "7 أحياز", text: "ريسبشن، أوضتين نوم، حمام، مطبخ وبلكونة. أنسب بداية لو بتشطّب شقة.", href: "/flat?demo=1" },
  { img: "villa", title: "فيلا العجمي", meta: "دورين", text: "دور أرضي وأول، بالواجهات والسطح. شوف التكلفة دور دور.", href: "/flat?demo=villa" },
  { img: "shop", title: "محل سموحة", meta: "تجاري", text: "صالة عرض، مكتب، بوفيه، وواجهة إزاز.", href: "/flat?demo=shop" },
  { img: "bedroom", title: "شقتك انت", meta: "من الصفر", text: "دخّل مقاسات أوضك وحط ميزانيتك، واختار خاماتك بنفسك.", href: "/flat" },
];

// لينك تطبيق Android (Google Play أو ملف APK). لو مش متحدد، الزرار بيقول "قريبًا"
const ANDROID_URL = process.env.ANDROID_APP_URL?.trim() || null;

function AppButton({ className }: { className: string }) {
  if (!ANDROID_URL)
    return (
      <span className={`${className} ${s.soon}`} aria-disabled="true">
        تطبيق Android قريبًا
      </span>
    );
  return (
    <a href={ANDROID_URL} className={className} target="_blank" rel="noopener noreferrer">
      نزّل تطبيق Android
    </a>
  );
}

const FAQ = [
  { q: "الأسعار دي جاية منين؟", a: "من موردين في الإسكندرية، ومكتوب جنب كل سعر تاريخ آخر تحديث." },
  { q: "لازم أكون مهندس عشان أستخدمه؟", a: "لأ. كفاية تعرف طول وعرض كل أوضة. سقف بيحسب الكميات والهالك والمصنعية." },
  { q: "بياناتي بتروح فين؟", a: "شقتك متخزنة على جهازك بس. مش محتاج حساب عشان تحسب." },
];

/** صفحة البداية */
export default function Home() {
  return (
    <div className={s.page} id="top">
      <header className={s.header}>
        <div className={`${s.wrap} ${s.headerIn}`}>
          <Link href="/" className={s.brand}>
            <span className={s.logo}>
              <Logo size={30} />
            </span>
            سقف <em>إسكندرية</em>
          </Link>
          <nav className={s.nav} aria-label="أقسام الصفحة">
            <a href="#about">عن سقف</a>
            <a href="#demos">شقق جاهزة</a>
            <a href="#app" className={s.navApp}>
              التطبيق
            </a>
            <a href="#faq">أسئلة</a>
            <Link href="/login" className={s.navDark}>
              دخول
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className={s.hero}>
          <div className={`${s.wrap} ${s.heroIn}`}>
            <div className={s.heroText}>
              <p className={s.eyebrow}>حاسبة التشطيب</p>
              <h1 className={s.h1}>شطّب شقتك تحت سقف ميزانيتك</h1>
              <p className={s.lead}>
                دخّل أبعاد شقتك، اختار خاماتك من موردين الإسكندرية، واعرف هتدفع كام بالظبط قبل ما تشتري حاجة.
              </p>
              <div className={s.ctas}>
                <Link href="/flat" className={s.btnDark}>
                  ابدأ حصر شقتك
                </Link>
                <Link href="/flat?demo=1" className={s.btnLight}>
                  جرّب بشقة تجريبية
                </Link>
              </div>
              <div className={s.chips}>
                <span>جرّب كمان:</span>
                <Link href="/flat?demo=villa">فيلا بدورين</Link>
                <Link href="/flat?demo=shop">محل تجاري</Link>
              </div>
            </div>

            <figure className={s.heroPic}>
              <div className={s.frame}>
                <Image src={IMG("living")} alt="ريسبشن متشطّب بأرضيات بورسلين وسقف جبس" fill priority sizes="(max-width: 860px) 100vw, 460px" />
              </div>
              <figcaption className={s.tag}>
                <b>بورسلين 60×120 لامع</b>
                <span>
                  <span className="n">{egp(DEMO_CATALOG.floorTile.options[1].price)}</span> ج/م²
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className={s.strip} aria-label="أسعار خامات من الكتالوج">
          <ul className={s.wrap}>
            {STRIP.map(({ item, tier, color }) => {
              const it = DEMO_CATALOG[item];
              const o = it.options[tier];
              return (
                <li key={item}>
                  <i style={{ background: color }} aria-hidden="true" />
                  <div>
                    <b>{it.name}</b>
                    <span>
                      <span className="n">{egp(o.price)}</span> ج/{it.unit}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="about" className={s.section}>
          <div className={`${s.wrap} ${s.about}`}>
            <div className={s.aboutPic}>
              <Image src={IMG("kitchen")} alt="مطبخ متشطّب بخشب فاتح ورخام" fill sizes="(max-width: 860px) 100vw, 560px" />
            </div>
            <div>
              <p className={s.eyebrow}>عن سقف</p>
              <h2 className={s.h2}>اعرف التكلفة قبل ما تكلّم المقاول</h2>
              <p className={s.lead}>
                سقف بيحسب كميات كل بند من مقاسات أوضك، بالهالك والمصنعية، ويوريك انت فين من ميزانيتك.
                ولو عدّيتها، بيقترح بدايل أرخص من غير ما تبوّظ الشغل.
              </p>
              <div className={s.feats}>
                <div>
                  <b>أسعار إسكندرية</b>
                  <span>موردين حقيقيين، بتاريخ آخر تحديث</span>
                </div>
                <div>
                  <b>تحت سقف ميزانيتك</b>
                  <span>بدايل أرخص بدوسة واحدة</span>
                </div>
              </div>
              <Link href="/flat" className={s.btnLight}>
                ابدأ دلوقتي
              </Link>
            </div>
          </div>
        </section>

        <section id="demos" className={`${s.section} ${s.sand}`}>
          <div className={s.wrap}>
            <div className={s.head}>
              <p className={s.eyebrow}>شقق جاهزة</p>
              <h2 className={s.h2}>جرّب قبل ما تدخّل شقتك</h2>
              <p className={s.sub}>افتح مثال جاهز، غيّر الخامات، وشوف الرقم بيتغير قدامك.</p>
            </div>
            <div className={s.cards}>
              {DEMOS.map((d) => (
                <Link key={d.title} href={d.href} className={s.card}>
                  <div className={s.cardPic}>
                    <Image src={IMG(d.img)} alt="" fill sizes="(max-width: 860px) 50vw, 280px" />
                  </div>
                  <div className={s.cardBody}>
                    <div className={s.cardTop}>
                      <h3>{d.title}</h3>
                      <span>{d.meta}</span>
                    </div>
                    <p>{d.text}</p>
                    <b>افتحها ←</b>
                  </div>
                </Link>
              ))}
            </div>
            <div className={s.center}>
              <Link href="/flat" className={s.btnDark}>
                ابدأ شقتك انت
              </Link>
            </div>
          </div>
        </section>

        <section className={`${s.section} ${s.sandDeep}`}>
          <div className={`${s.wrap} ${s.offers}`}>
            <div className={s.offer}>
              <p className={s.kicker}>المقايسة</p>
              <h3>خد الرقم معاك للمقاول</h3>
              <p>مقايسة بكل بند وكميته وسعره، تطبعها PDF أو تبعتها على واتساب.</p>
              <Link href="/flat?demo=1" className={s.btnLight}>
                شوف مثال
              </Link>
            </div>
            <div className={`${s.offer} ${s.offerDark}`}>
              <Image src={IMG("bath")} alt="" fill sizes="(max-width: 860px) 100vw, 560px" className={s.offerBg} />
              <div className={s.offerIn}>
                <p className={s.kicker}>غيّر وقارن</p>
                <h3>سيراميك أرخص للحمام؟</h3>
                <p>بدّل أي خامة بدوسة، وشوف الفرق في السعر قبل ما تقرر.</p>
                <Link href="/flat?demo=1" className={s.btnYellow}>
                  جرّب دلوقتي
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="app" className={`${s.section} ${s.appSec}`}>
          <div className={`${s.wrap} ${s.app}`}>
            <div>
              <p className={s.eyebrow}>التطبيق</p>
              <h2 className={s.h2}>سقف معاك وانت في الشقة</h2>
              <p className={s.lead}>
                نزّل تطبيق سقف على موبايلك، ودخّل مقاسات كل أوضة وانت واقف فيها. شقتك بتتحفظ على موبايلك.
              </p>
              <div className={s.ctas}>
                <AppButton className={s.btnDark} />
                <Link href="/flat" className={s.btnLight}>
                  أو كمّل من المتصفح
                </Link>
              </div>
            </div>
            <div className={s.phone} aria-hidden="true">
              <div className={s.phoneScreen}>
                <Image src={IMG("bath")} alt="" fill sizes="260px" />
                <div className={s.phoneCard}>
                  <b>الحمام</b>
                  <span>2.4 × 1.8 م</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className={s.section}>
          <div className={s.wrap}>
            <div className={s.head}>
              <p className={s.eyebrow}>أسئلة بتتسأل</p>
              <h2 className={s.h2}>قبل ما تبدأ</h2>
            </div>
            <div className={s.faq}>
              {FAQ.map((f) => (
                <div key={f.q}>
                  <h3>{f.q}</h3>
                  <p>{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className={s.footer}>
        <div className={`${s.wrap} ${s.footIn}`}>
          <div>
            <p className={s.footBrand}>
              <Logo size={30} /> سقف
            </p>
            <p className={s.footText}>حاسبة تكلفة التشطيب، بأسعار موردين الإسكندرية.</p>
          </div>
          <div>
            <h4>الصفحات</h4>
            <Link href="/flat">ابدأ حصر شقتك</Link>
            <Link href="/flat?demo=1">شقة تجريبية</Link>
            <Link href="/login">تسجيل الدخول</Link>
            <Link href="/privacy">سياسة الخصوصية</Link>
            <a href="#app">تطبيق Android</a>
          </div>
          <div>
            <h4>للتواصل</h4>
            <p className={s.footText}>
              اكتب رأيك من <Link href="/flat/settings">الإعدادات ← رأيك يهمنا</Link>.
            </p>
            <p className={s.footText}>الإسكندرية، مصر</p>
          </div>
        </div>
        <div className={`${s.wrap} ${s.footBottom}`}>
          <span>© 2026 سقف</span>
          <a href="#top">لفوق ↑</a>
        </div>
      </footer>
    </div>
  );
}
