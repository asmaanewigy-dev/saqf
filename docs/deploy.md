# نشر سقف (تاسك #37)

الخطة:
- **الموقع:** على Vercel.
- **قاعدة البيانات:** على Neon.
- **كود الدخول بالإيميل:** عن طريق Resend.
- **تطبيق Android:** على Google Play.

كل خطوة هنا محتاجة حساب باسمك، فانتي اللي هتعمليها. وأنا معاكي لو أي خطوة وقفت.

> **مهم:** أي مفتاح سري (زي مفتاح Resend أو رابط قاعدة البيانات) **متبعتيهوش في الشات**.
> بتحطيه بس في إعدادات Vercel أو Expo زي ما مكتوب تحت.

---

## 1. الدومين

1. اشتري دومين من [Cloudflare](https://dash.cloudflare.com) (Domain Registration) أو [Namecheap](https://www.namecheap.com).
   - مثلاً: `saqf.app`، أو `saqf-alex.com` لو الأول مش متاح.
2. اكتبيلي الاسم اللي اشتريتيه، عشان أحطه في التطبيق.

## 2. قاعدة البيانات (Neon)

1. ادخلي [neon.tech](https://neon.tech) وسجّلي بحساب GitHub.
2. اعملي Project جديد:
   - الاسم: `saqf`.
   - المنطقة: **Europe (Frankfurt)**، أقرب حاجة لمصر. الموقع نفسه متظبط يشتغل من Frankfurt برضه (`regions` في `apps/web/vercel.json`).
3. من **Connection string**:
   - اختاري **Pooled connection**.
   - انسخي الرابط (بيبدأ بـ `postgres://` وفي آخره `sslmode=require`).
4. خليه معاكي للخطوة الجاية، **ومتبعتيهوش لحد**.

## 3. الموقع (Vercel)

1. ادخلي [vercel.com](https://vercel.com) وسجّلي بحساب GitHub.
2. **Add New → Project**، واختاري مستودع `saqf`.
3. في **Root Directory** اختاري `apps/web`.
   - أوامر البناء متظبطة في `apps/web/vercel.json`، فمتغيّريش حاجة تانية.
4. في **Environment Variables** ضيفي المتغيرات دي، **لـ Production بس**:

| الاسم | القيمة |
|-------|--------|
| `DATABASE_URL` | رابط Neon من الخطوة 2 |
| `ADMINS` | **إيميلك** (مش رقم موبايلك، الدخول بالموبايل لسه مش متاح) |
| `ENGINEERS` | إيميلات المهندسين، مفصولة بفاصلة (ممكن تسيبيها فاضية دلوقتي) |
| `CONTACT_EMAIL` | إيميل التواصل اللي هيظهر في سياسة الخصوصية |
| `ANDROID_APP_URL` | لينك التطبيق لزرار "نزّل تطبيق Android" (ضيفيه بعد الخطوة 5، وبعدها Redeploy) |
| `RESEND_API_KEY` | من الخطوة 4 (ضيفيه بعدين) |
| `EMAIL_FROM` | `سقف <login@دومينك>` (من الخطوة 4) |

5. اضغطي **Deploy**.
   - أول نشر بيعمل جداول قاعدة البيانات لوحده، ويحط فيها الأسعار المبدئية.
6. اتأكدي إن الموقع شغال:
   - افتحي `https://اسم-المشروع.vercel.app/api/health`.
   - المفروض يظهر `{"ok":true,"db":"up"}`.
7. اربطي الدومين:
   - من **Settings → Domains** ضيفي دومينك.
   - Vercel هيقولك تضيفي إيه في الـ DNS. لو الدومين من Cloudflare، الإضافة بتبقى بدوسة.

> **ملحوظة:** على النسخة الحقيقية، وضع التجربة اللي بيظهر الكود على الشاشة **مقفول دايمًا**،
> حتى لو `AUTH_DEV_CODES` متحدد. ده عشان محدش يقدر يدخل بإيميل المدير.
> يعني الدخول هيشتغل بعد ما تخلّصي الخطوة 4.

## 4. إيميل كود الدخول (Resend)

1. ادخلي [resend.com](https://resend.com) واعملي حساب. الحساب المجاني بيبعت لحد 3000 إيميل في الشهر.
2. **Domains → Add Domain**، واكتبي دومينك.
3. Resend هيديكي كام سطر DNS:
   - ضيفيهم عند اللي اشتريتي منه الدومين.
   - استني لحد ما الدومين يبقى **Verified**. ممكن ياخد من دقايق لساعات.
4. **API Keys → Create API Key**:
   - اختاري صلاحية **Sending access** بس.
   - انسخي المفتاح.
5. ارجعي لـ Vercel، وفي **Settings → Environment Variables** ضيفي:
   - `RESEND_API_KEY` = المفتاح اللي نسختيه.
   - `EMAIL_FROM` = `سقف <login@دومينك>`.
6. من **Deployments**، اعملي **Redeploy** لآخر نسخة.
7. جرّبي:
   - ادخلي `/login` بإيميلك، والمفروض الكود يوصلك.
   - بعدها افتحي `/admin`.

## 5. تطبيق Android (Google Play)

### أ. الحسابات

1. **Expo:**
   - اعملي حساب على [expo.dev](https://expo.dev).
   - من **Account settings → Access tokens** اعملي token واحفظيه عندك.
2. **Google Play Console:**
   - اعملي حساب على [play.google.com/console](https://play.google.com/console). بيتكلف 25 دولار مرة واحدة، وبيطلب إثبات شخصية.
   - الحسابات الشخصية الجديدة لازم تعمل **closed testing** مع 12 شخص لمدة 14 يوم قبل ما تنشر للكل.
   - ده ممكن يبقى نفس الناس اللي هتجربي معاهم في #36.

### ب. عنوان الموقع جوه التطبيق

1. من صفحة المشروع على [expo.dev](https://expo.dev) ← **Environment variables**، ضيفي:
   - الاسم: `EXPO_PUBLIC_API_URL`.
   - القيمة: `https://دومينك`.
   - البيئات: **preview** و **production**.
2. ده اللي بيخلي التطبيق ياخد الأسعار الحقيقية، ويخلّي زرار "رأيك يهمنا" يشتغل.

### ج. البناء

على الكمبيوتر، في فولدر المشروع:

```bash
npm install
```

```bash
cd apps/mobile
```

```bash
npx eas-cli login
```

```bash
npx eas-cli build --platform android --profile preview
```

- البناء بيحصل على سيرفرات Expo، وبياخد حوالي 15 دقيقة.
- في الآخر هيديكي لينك لملف **APK** تنزّليه على أي موبايل Android وتجربيه على طول.

لما تبقي جاهزة لـ Google Play:

```bash
npx eas-cli build --platform android --profile production
```

- ده بيعمل ملف **AAB**.
- أول مرة: ارفعيه بإيدك في Play Console ← **Testing → Internal testing** (أو **Closed testing**).

> **قبل أول رفع:** اسم الباكدج في التطبيق `app.saqf`، ومش هينفع يتغير بعد أول رفع على Google Play.
> لو حابة يبقى زي دومينك (مثلاً `com.saqfalex.app`) قوليلي قبل الرفع.

### د. صفحة التطبيق في المتجر

Play Console هيطلب الحاجات دي:

- **سياسة الخصوصية:** `https://دومينك/privacy`.
- **الأيقونة:** موجودة في `apps/mobile/assets/icon.png`.
- **صور للشاشات:** صوّري من موبايلك وانتي بتجربي.

### هـ. زرار التحميل في الموقع

- لحد ما التطبيق ينزل، الزرار في الموقع مكتوب عليه **"تطبيق Android قريبًا"**.
- لما يبقى معاكي لينك (لينك ملف APK من `eas build`، أو لينك Google Play)، ضيفيه في Vercel ← **Environment Variables** باسم `ANDROID_APP_URL`، واعملي **Redeploy**.
- لينك Google Play هيبقى: `https://play.google.com/store/apps/details?id=app.saqf`.
- **Data safety:**
  - التطبيق بيبعت الرأي، ورقم أو إيميل اختياري، لو المستخدم كتبه.
  - كل حاجة تانية متخزنة على الموبايل بس.

---

## بعد النشر

- **المراقبة:**
  - `https://دومينك/api/health` لازم يرجّع `"db":"up"`.
  - تقدري تستخدمي [UptimeRobot](https://uptimerobot.com) مجانًا، عشان يبعتلك لو الموقع وقع.
- **التحديثات:**
  - أي رفع على main بيتنشر على Vercel لوحده. Vercel مش بيستنى الـ CI، فلو الـ CI فشل قوليلي على طول.
  - تحديثات التطبيق محتاجة بناء جديد بـ `eas build`.
- **النسخ الاحتياطي:** Neon بيحتفظ بتاريخ قاعدة البيانات. في الخطة المجانية بيبقى لمدة محدودة، شوفي المدة في إعدادات المشروع.
