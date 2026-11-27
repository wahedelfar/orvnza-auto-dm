# ORVNZA Auto DM — رد تلقائي لـ٣ منصات: إنستجرام وفيسبوك وواتساب (24/7)

نظام **ORVNZA Studio** للرد التلقائي على **٣ منصات** من مكان واحد وبنفس قواعد **Google Sheets**: يفحص تعليقات **إنستجرام وفيسبوك** كل ٥ دقائق، ومن علّق بكلمة مفتاحية يصله **رد خاص** (DM في إنستجرام / Private Reply في فيسبوك) على هيئة **بطاقة بزر رسمي** + رد عام تحت تعليقه — ويستقبل رسائل **واتساب** عبر Webhook فوري فيرد عليها في نفس اللحظة. يعمل **24/7** على **Netlify** (بورت كامل من نسخة Cloudflare Workers الأصلية، المحفوظة في `worker.js`) و**Meta Graph API الرسمي**. بديل عملي مجاني لأدوات الرد المدفوعة.

## 🌐 المنصات الثلاث | Platforms

| المنصة | آلية العمل | التفعيل |
| :--- | :--- | :--- |
| **إنستجرام** | مسح كل ٥ دقائق لأحدث ٣ ريلز → DM بطاقة بزر + رد عام | `IG_ACCESS_TOKEN` + `IG_USER_ID` + `OWN_USERNAME` |
| **فيسبوك** | مسح كل ٥ دقائق لأحدث منشورات الصفحة → Private Reply + رد عام | `FB_PAGE_ID` + `FB_PAGE_TOKEN` |
| **واتساب** | Webhook فوري على `/wa` → رد نصي فوري على الرسائل الواردة | `WA_PHONE_NUMBER_ID` + `WA_VERIFY_TOKEN` (يُفعَّل عند ربط رقم واتساب أعمال) |

## ✨ المميزات الرئيسية | Key Features

- **مجاني 100% ($0 شهرياً):** يعمل على الخطة المجانية في Netlify (Functions + Blobs + Scheduled Functions) وGoogle Sheets.
- **فيسبوك كمان (امتداد ORVNZA Studio):** يفحص أحدث منشورات صفحتك (نافذة ٧ أيام) ويرد على التعليقات المطابقة بنفس القواعد والشيت، بحالة وسقوف أمان منفصلة عن إنستجرام. تُفعَّل بمتغيرين فقط: `FB_PAGE_ID` و`FB_PAGE_TOKEN`. (ملحوظة ميتا: الرد الخاص Private Reply على فيسبوك محجوب خلف «الوصول المتقدم» ومراجعة التطبيقات — لذلك يعمل فيسبوك بوضع **الرد العام** برسالة القاعدة نفسها تحت التعليق، بينما يبقى الرد الخاص يعمل في إنستجرام.)
- **🧠 طبقة رد بالذكاء الاصطناعي (امتداد ORVNZA Studio):** أي تعليق لا تطابقه أي قاعدة من الشيت يُعرض على نموذج ذكاء اصطناعي (Groq) متغذٍّ بكتالوج منتجات حقيقي مضمّن في الكود — فيرد حسب سؤال الزائر (أسعار/تفاصيل/ترشيحات) بنفس لغة التعليق، وبقواعد صارمة: ممنوع اختراع سعر أو منتج، والتعليقات خارج الموضوع تُترك بلا رد (SKIP). على إنستجرام يصل الرد رسالة خاصة، وعلى فيسبوك ردًا عامًا. تُفعَّل بمتغير واحد: `AI_API_KEY` (واختياريًا `AI_MODEL`) — ومن دونها يعمل النظام بالقواعد فقط كما كان.
- **واتساب كمان (امتداد ORVNZA Studio):** نقطة Webhook فورية على `/wa` لواجهة WhatsApp Cloud API — أي رسالة واردة فيها كلمة مفتاحية من نفس الشيت يُرد عليها فورًا بنفس الرسالة والرابط. الكود جاهز ونائم: يُفعَّل فقط عند ربط رقم واتساب أعمال بالتطبيق وضبط المتغيرات `WA_PHONE_NUMBER_ID` و`WA_VERIFY_TOKEN` (و`WA_TOKEN` أو يُستخدم `FB_PAGE_TOKEN` نفسه إن حمل أذونات واتساب) واشتراك الـ Webhook على `https://<your-site>/wa`.
- **رسمي وآمن تماماً:** مبني على **Meta Official Instagram Graph API (`v21.0`)** في وضع Development Mode لحسابك الشخصي أو التجاري — لا يطلب كلمة مرور حسابك ولا يستخدم أدوات أتمتة متصفح مخالفة.
- **بطاقة DM بزر رسمي (Button Card):** عند وجود رابط داخل الرسالة، يُرسل بطاقة تفاعلية بزر أنيق (`افتح الدليل الآن`) لتجنب فلاتر السبام للروابط النصية المجردة.
- **اكتشاف تلقائي لأحدث الريلز:** يفحص أحدث 3 ريلز خلال نافذة ميتا الرسمية (7 أيام) تلقائياً — **لا حاجة لـ `media_id`** مع كل منشور جديد.
- **حماية مضمونة ضد التكرار وسقف ميتا:**
  - يحفظ التعليقات المُعالَجة والمستخدمين لكل ريل داخل `STATE_KV` (تخزين حتى 3,000 معرف).
  - يتجاهل تلقائياً تعليقاتك الشخصية أو أي تعليق سبق أن رددت عليه يدوياً.
  - سقف أمان مضبوط: `5` إرسالات كحد أقصى في الدورة الواحدة، و`60` رسالة DM/ساعة، وتهدئة تلقائية لمدة `15` دقيقة (`Auto-Cooldown`) عند أي إشارة Rate Limit (`#4` / `#17` / `#32` / `#613`).
- **ردود عامة متنوعة:** يختار رداً عاماً عشوائياً تحت التعليق من مصفوفة `PUBLIC_REPLIES`.

---

## 🗂️ هيكل المستودع | Repository Structure

```text
├── netlify/functions/
│   ├── _core.mjs             # المحرك العامل: مسح إنستجرام + مسح فيسبوك (نسخة ORVNZA Studio)
│   ├── _ai.mjs               # طبقة الرد بالذكاء الاصطناعي: كتالوج حقيقي + توليد الرد أو SKIP
│   ├── privacy.mjs           # صفحة سياسة الخصوصية وحذف البيانات (/privacy)
│   ├── _env.mjs              # طبقة التوافق: متغيرات Netlify + Blobs بديل STATE_KV
│   ├── run.mjs               # نقطة الدخول HTTP (/status و/run)
│   ├── cron.mjs              # جدولة كل ٥ دقائق (Scheduled Function)
│   └── wa.mjs                # Webhook واتساب الفوري (/wa) — يُفعَّل عند ربط رقم
├── netlify.toml              # إعدادات Netlify وإعادة التوجيه
├── worker.js                 # النسخة الأصلية لـ Cloudflare Workers (مرجع)
├── wrangler.jsonc            # ملف إعدادات Cloudflare Workers وCron وKV
├── ig_rules_template.csv     # قالب جدول القواعد الجاهز للاستيراد في Google Sheets
├── LICENSE                   # رخصة MIT — © ORVNZA Studio (التطوير الحالي) والمؤلف الأصلي للمحرك
├── .gitignore                # حماية ملفات الأسرار المحلية (.dev.vars / .wrangler)
└── README.md                 # دليل التشغيل والتوثيق
```

---

## 📊 أعمدة لوحة التحكم في Google Sheets (`ig_rules_template.csv`)

| العمود | الاسم | الوظيفة | مثال |
| :--- | :--- | :--- | :--- |
| **A** | `keywords` | الكلمات المفتاحية مفصولة بفاصلة إنجليزية أو عربية (يدعم تطبيع الهمزات والتاء المربوطة) | `"يوتيوب, youtube, yt"` |
| **B** | `dm_message` | نص الرسالة + الرابط (أول سطر عنوان البطاقة، السطر الثاني الوصف، والرابط يتحول لزر) | `"الدليل جاهز 👇\nhttps://example.com"` |
| **C** | `active` | تفعيل أو إيقاف القاعدة فوراً (`YES` / `NO`) | `YES` |
| **D** | `media_id` | اختياري — اتركه فارغاً ليعمل على أحدث الريلز تلقائياً | *(فارغ)* |

---

## 🚀 خطوات التثبيت السريعة (15 دقيقة)

### 1) إعداد تطبيق Meta الرسمي
1. افتح [Meta for Developers](https://developers.facebook.com/apps/) وأنشئ تطبيقاً جديداً.
2. اختر Use Case: **`Manage messaging & content on Instagram`** ثم ادخل إلى **`API setup with Unified login`** (مع ربط Business Portfolio).
3. أنشئ **Permanent System-User Access Token** مع صلاحيات:
   - `instagram_business_basic`
   - `instagram_business_manage_comments`
   - `instagram_business_manage_messages`
4. احتفظ برقم حسابك **`IG_USER_ID`** واسم المستخدم **`OWN_USERNAME`**.

### 2) تجهيز Google Sheet ونشره كـ CSV
1. أنشئ جدولاً جديداً في Google Sheets واستورد `ig_rules_template.csv` (أو اكتب الأعمدة الأربعة: `keywords`, `dm_message`, `active`, `media_id`).
2. من القائمة العلوية: **File → Share → Publish to web**.
3. اختر الورقة (`Sheet1`)، وغير الصيغة إلى **`Comma-separated values (.csv)`**، ثم انسخ الرابط الناتج (`SHEET_CSV_URL`).

### 3) إنشاء Workers KV ونشر الـ Worker على Cloudflare
يمكنك النشر عبر لوحة تحكم Cloudflare مباشرة أو عبر Wrangler CLI:

```bash
# 1. إنشاء مساحة تخزين KV
npx wrangler kv namespace create STATE_KV

# 2. ضع رقم الـ KV ID في wrangler.jsonc ثم أضف المتغيرات السرية:
npx wrangler secret put IG_ACCESS_TOKEN
npx wrangler secret put ADMIN_SECRET

# 3. النشر الفوري
npx wrangler deploy
```

> **عند النشر عبر لوحة Cloudflare Dashboard:**
> - أنشئ Namespace باسم `ig_auto_dm_state` من **Storage & databases → KV**.
> - أنشئ Worker باسم `orvnza-auto-dm`، والصق محتوى `worker.js` ثم اضغط **Deploy**.
> - من **Settings → Bindings** اربط `STATE_KV` بـ `ig_auto_dm_state`.
> - من **Settings → Variables and Secrets** أضف:
>   - `IG_ACCESS_TOKEN` *(Secret)*
>   - `ADMIN_SECRET` *(Secret)*
>   - `IG_USER_ID` *(Text)*
>   - `OWN_USERNAME` *(Text)*
>   - `SHEET_CSV_URL` *(Text)*
> - من **Settings → Trigger Events → Cron Triggers** أضف الجدول: `*/5 * * * *`.

### 4) الفحص والاختبار الآمن قبل الإطلاق
افتح الروابط التالية في متصفحك بعد استبدال نطاق الـ Worker وكلمة السر:

1. **فحص الاتصال والقواعد (`0` رسائل مرسلة):**
   `https://orvnza-auto-dm.<your-subdomain>.workers.dev/status?secret=YOUR_ADMIN_SECRET`
2. **محاكاة جافة (`Dry-Run` — بدون إرسال فعلي):**
   `https://orvnza-auto-dm.<your-subdomain>.workers.dev/run?dry=1&secret=YOUR_ADMIN_SECRET`
3. **اختبار حقيقي لرسالة واحدة فقط:**
   `https://orvnza-auto-dm.<your-subdomain>.workers.dev/run?max=1&secret=YOUR_ADMIN_SECRET`

---

## 🔒 تنبيه أمان مهم
**لا ترفع أبداً** التوكن (`IG_ACCESS_TOKEN`) أو كلمة سر الإدارة (`ADMIN_SECRET`) إلى أي مستودع عام على GitHub. استخدم دائماً Cloudflare Secrets.

## 📄 الرخصة والحقوق
© **ORVNZA Studio** — بورت Netlify وامتداد فيسبوك والتطوير الجاري. مبني على محرك إنستجرام الأصلي مفتوح المصدر، والحقوق محفوظة لأصحابها كما في ملف `LICENSE`.
مفتوح المصدر برخصة **MIT** — يمكنك التعديل والاستخدام بحرية لحساباتك ومشاريعك.
