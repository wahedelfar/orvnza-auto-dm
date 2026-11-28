// Privacy policy + data-deletion instructions for the ORVNZA Auto DM app.
// Served at /privacy via netlify.toml redirect. Static content, no state.
const HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>سياسة الخصوصية — ORVNZA Auto DM</title>
<style>
body{font-family:system-ui,Segoe UI,Tahoma,Arial,sans-serif;background:#f7f4ec;color:#1c2430;margin:0;padding:24px;line-height:1.9}
main{max-width:760px;margin:0 auto;background:#fff;border:1px solid #e5ddc8;border-radius:14px;padding:28px 30px}
h1{color:#0b3d2e;font-size:24px;margin:0 0 6px}
h2{color:#0b3d2e;font-size:18px;margin:26px 0 6px}
.en{direction:ltr;text-align:left;border-top:2px solid #c9a227;margin-top:36px;padding-top:10px}
small{color:#6b7280}
a{color:#0b3d2e}
</style>
</head>
<body>
<main>
<h1>سياسة الخصوصية — تطبيق ORVNZA Auto DM</h1>
<small>آخر تحديث: 28 نوفمبر 2026 · الجهة المشغّلة: ORVNZA Studio</small>

<h2>ما هذا التطبيق؟</h2>
<p>ORVNZA Auto DM أداة تديرها ORVNZA Studio للرد التلقائي على التعليقات العامة على صفحاتنا وحساباتنا الخاصة على فيسبوك وإنستجرام (صفحة «مكتبتك orvnza.studio» وحساب ‎@orvnza.studio)، باستخدام واجهات Meta الرسمية. عندما يكتب زائر تعليقًا عامًا يحتوي كلمات مثل «السعر» أو «شراء»، يرد التطبيق بمعلومات المنتج ورابط الشراء من متجرنا.</p>

<h2>ما البيانات التي نعالجها؟</h2>
<p>نعالج فقط: نص التعليق العام، واسم صاحب التعليق كما يظهر علنًا، ومعرّف التعليق. نحتفظ بمعرّفات التعليقات التي تم الرد عليها لمنع تكرار الرد على نفس التعليق، ولا نحتفظ بنصوص التعليقات بعد معالجتها. لا نجمع بيانات من صفحات أو حسابات لا نملكها، ولا نبيع أي بيانات ولا نشاركها مع أي طرف ثالث لأغراض تسويقية.</p>

<h2>حذف البيانات</h2>
<p>لحذف أي بيانات مرتبطة بك، أو للاعتراض على المعالجة، راسلنا على <a href="mailto:support@hotgpt.pro">support@hotgpt.pro</a> من نفس الحساب، وسنحذف المعرّفات المرتبطة بتعليقاتك خلال ٣٠ يومًا كحد أقصى. يمكنك أيضًا حذف تعليقك بنفسك في أي وقت من على المنشور، فيتوقف أي تعامل معه نهائيًا.</p>

<h2>التواصل</h2>
<p>لأي سؤال عن الخصوصية: <a href="mailto:support@hotgpt.pro">support@hotgpt.pro</a></p>

<div class="en">
<h1>Privacy Policy — ORVNZA Auto DM</h1>
<small>Last updated: 28 November 2026 · Operator: ORVNZA Studio</small>
<h2>What is this app?</h2>
<p>ORVNZA Auto DM is a tool operated by ORVNZA Studio that automatically replies to public comments on our own Facebook Page and Instagram account ("مكتبتك orvnza.studio" / @orvnza.studio) using Meta's official APIs. When a visitor posts a public comment containing words such as "price" or "buy", the app replies with product information and a link to our store.</p>
<h2>What data do we process?</h2>
<p>We process only: the public comment text, the commenter's publicly displayed name, and the comment ID. We retain the IDs of comments already answered solely to avoid replying twice to the same comment; comment text is not retained after processing. We do not collect data from Pages or accounts we do not own, and we never sell data or share it with third parties for marketing.</p>
<h2>Data deletion</h2>
<p>To request deletion of any data associated with you, email <a href="mailto:support@hotgpt.pro">support@hotgpt.pro</a> from the same account; we will delete the identifiers linked to your comments within 30 days. You may also delete your comment yourself at any time, which ends all processing of it.</p>
<h2>Contact</h2>
<p>Privacy questions: <a href="mailto:support@hotgpt.pro">support@hotgpt.pro</a></p>
</div>
</main>
</body>
</html>`;

export default async () => new Response(HTML, { headers: { "content-type": "text/html; charset=utf-8" } });
