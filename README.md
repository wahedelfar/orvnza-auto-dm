![ORVNZA Auto DM](docs/social-preview.png)

# ORVNZA Auto DM — رد تلقائي لـ٣ منصات: إنستجرام وفيسبوك وواتساب (24/7)

[![Stars](https://img.shields.io/github/stars/wahedelfar/orvnza-auto-dm?style=social)](https://github.com/wahedelfar/orvnza-auto-dm/stargazers)
[![Forks](https://img.shields.io/github/forks/wahedelfar/orvnza-auto-dm?style=social)](https://github.com/wahedelfar/orvnza-auto-dm/forks)
[![License: MIT](https://img.shields.io/github/license/wahedelfar/orvnza-auto-dm)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/wahedelfar/orvnza-auto-dm)](https://github.com/wahedelfar/orvnza-auto-dm/commits/main)

نظام **ORVNZA Studio** للرد التلقائي على **٣ منصات** من مكان واحد وبنفس قواعد **Google Sheets**: يفحص تعليقات **إنستجرام وفيسبوك** كل ٥ دقائق، ومن علّق بكلمة مفتاحية يصله الرد (DM خاص ببطاقة زر في إنستجرام / رد عام في فيسبوك — لأن ميتا تحجب الرد الخاص هناك خلف مراجعة التطبيقات)، وأي تعليق خارج القواعد تتولاه **طبقة ذكاء اصطناعي** ترد من كتالوج منتجاتك الحقيقي أو تتركه بلا رد — ويستقبل رسائل **واتساب** عبر Webhook فوري فيرد عليها في نفس اللحظة. يعمل **24/7** على **Netlify** وبـ **Meta Graph API الرسمي**. بديل عملي مجاني لأدوات الرد المدفوعة، ومكتوب من الصفر بواسطة ORVNZA Studio.

> ⭐ **لو المشروع فادك، نجمة على GitHub بتفرق معانا وبتساعد غيرك يوصله.**

## In English

**ORVNZA Auto DM** is a free, open-source auto-reply engine for **Instagram, Facebook Pages and WhatsApp**, built by ORVNZA Studio and running 24/7 on Netlify's free tier. Every 5 minutes it scans your latest posts' comments and matches them against keyword rules you control from a **Google Sheet** — no dashboard to learn, edit a row from your phone and the bot follows. Matched comments get your rule's message (a button-card DM on Instagram, a public reply on Facebook — Meta gates private replies there behind App Review). Comments that match **no** rule go to an **AI reply layer** (Groq) fed with your real product catalog: it answers price/detail questions in the commenter's language, and stays silent on anything off-topic. WhatsApp replies instantly through a Cloud API webhook. A practical, zero-cost alternative to paid tools like ManyChat for small pages and stores.

- Keyword rules in Google Sheets (Arabic-aware text matching) · Button-card DMs · AI fallback with a real catalog, never invented prices · Safety caps: 5 sends/run, 60/hour, 15-min rate-limit cooldown, 3,000-comment memory · Deploy: import this repo into Netlify, set env vars, done (see the Arabic install steps below).

## 🌐 المنصات الثلاث | Platforms

| المنصة | آلية العمل | التفعيل |
| :--- | :--- | :--- |
| **إنستجرام** | مسح كل ٥ دقائق لأحدث ٣ ريلز → DM بطاقة بزر + رد عام | `IG_ACCESS_TOKEN` + `IG_USER_ID` + `OWN_USERNAME` |
| **فيسبوك** | مسح كل ٥ دقائق لأحدث منشورات الصفحة → رد عام برسالة القاعدة (الخاص محجوب من ميتا خلف المراجعة) | `FB_PAGE_ID` + `FB_PAGE_TOKEN` |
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
│   ├── _engine.mjs           # المحرك (كود ORVNZA Studio من الصفر): مسح إنستجرام + فيسبوك + القواعد والحالة
│   ├── _ai.mjs               # طبقة الرد بالذكاء الاصطناعي: كتالوج حقيقي + توليد الرد أو SKIP
│   ├── privacy.mjs           # صفحة سياسة الخصوصية وحذف البيانات (/privacy)
│   ├── _env.mjs              # طبقة التوافق: متغيرات Netlify + Blobs بديل STATE_KV
│   ├── run.mjs               # نقطة الدخول HTTP (/status و/run)
│   ├── cron.mjs              # جدولة كل ٥ دقائق (Scheduled Function)
│   └── wa.mjs                # Webhook واتساب الفوري (/wa) — يُفعَّل عند ربط رقم
├── netlify.toml              # إعدادات Netlify وإعادة التوجيه
├── ig_rules_template.csv     # قالب جدول القواعد الجاهز للاستيراد في Google Sheets
├── LICENSE                   # رخصة MIT — © ORVNZA Studio
├── .gitignore                # حماية ملفات الأسرار المحلية من الرفع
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

### 3) النشر على Netlify
1. اربط هذا المستودع بموقع جديد على [Netlify](https://app.netlify.com) (Import from Git) — الإعدادات جاهزة في `netlify.toml`، والتخزين يعمل تلقائيًا عبر **Netlify Blobs** بلا أي إعداد إضافي.
2. من **Site configuration → Environment variables** أضف:
   - `IG_ACCESS_TOKEN` *(سري)*
   - `ADMIN_SECRET` *(سري — أي كلمة قوية تختارها لروابط الفحص)*
   - `IG_USER_ID` · `OWN_USERNAME` · `SHEET_CSV_URL`
   - اختياري لفيسبوك: `FB_PAGE_ID` · `FB_PAGE_TOKEN`
   - اختياري للذكاء الاصطناعي: `AI_API_KEY` (مفتاح Groq) · `AI_MODEL`
3. أعد النشر (Deploys → Trigger deploy) — الجدولة كل ٥ دقائق تعمل تلقائيًا عبر Scheduled Function في `cron.mjs`.

### 4) الفحص والاختبار الآمن قبل الإطلاق
افتح الروابط التالية في متصفحك بعد استبدال نطاق موقعك وكلمة السر:

1. **فحص الاتصال والقواعد (`0` رسائل مرسلة):**
   `https://<your-site>.netlify.app/status?secret=YOUR_ADMIN_SECRET`
2. **محاكاة جافة (`Dry-Run` — بدون إرسال فعلي):**
   `https://<your-site>.netlify.app/run?dry=1&secret=YOUR_ADMIN_SECRET`
3. **اختبار حقيقي لرسالة واحدة فقط:**
   `https://<your-site>.netlify.app/run?max=1&secret=YOUR_ADMIN_SECRET`
4. **اختبار طبقة الذكاء الاصطناعي بسؤال:**
   `https://<your-site>.netlify.app/ai-test?secret=YOUR_ADMIN_SECRET&q=عندكم حاجة للأطفال؟`

---

## 🔒 تنبيه أمان مهم
**لا ترفع أبداً** أي توكن أو مفتاح (`IG_ACCESS_TOKEN` / `FB_PAGE_TOKEN` / `AI_API_KEY` / `ADMIN_SECRET`) إلى أي مستودع عام على GitHub. مكانها الوحيد هو متغيرات بيئة Netlify.

## 📄 الرخصة والحقوق
© **ORVNZA Studio** — كل كود هذا المستودع من تطوير ORVNZA Studio.
مفتوح المصدر برخصة **MIT** — يمكنك التعديل والاستخدام بحرية لحساباتك ومشاريعك.
