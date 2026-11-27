// AI reply layer for ORVNZA Auto DM (owner-approved hybrid design, 2026-11-28).
// Sheet rules answer clear intents (price/buy) first; comments that match NO
// rule are offered to this layer, which answers from the REAL catalog below
// or returns null (SKIP) so the comment is left untouched.
//
// Hard guardrails (also enforced in the prompt):
// - Never invent a book, a price, a discount, or a link. Catalog facts only.
// - Off-topic / spam / insults / pure-emoji comments -> SKIP (no reply).
// - Any provider error -> null, so the sweeps fall back to silence.

const BOOKS_URL = "https://hotgpt.pro/books/";

const CATALOG = [
  { title: "Countries in 60: 100 Amazing Facts About the World's Strangest Countries", lang: "English", pages: 39, about: "100 surprising one-minute facts about the strangest countries, for curious kids, teens and families", prices: "Gumroad $9 · Kindle $4.99 · Paperback $9.99" },
  { title: "Hooked in 3 Seconds", lang: "English", pages: 42, about: "The viral hook system for short videos: hook formulas, 200 ready hooks in 10 niches, 50 full scripts", prices: "Gumroad $15 · Kindle $6.99 (Kindle from 29 Nov)" },
  { title: "What Is Islam? The Greatest Message Ever Sent to Mankind", lang: "English", pages: 76, about: "An honest introduction to Islam in thirteen questions, answered from Islam's own sources", prices: "Gumroad $12 · Kindle $5.99 · Paperback $13.99" },
  { title: "Prophet Stories for Muslim Kids", lang: "English", pages: 60, about: "25 stories of the prophets retold for children, each with a lesson and a quiz", prices: "Gumroad $9 · Amazon editions arrive in December" },
  { title: "دليل الفريلانسر من الصفر", lang: "العربية", pages: 24, about: "دليل عملي كامل لبدء العمل الحر في السوق العربي والمصري: اختيار الخدمة، التسعير، أول عميل، خطة 30 يوم", prices: "Gumroad $15 · Kindle $9.99" },
  { title: "أعظم من أنجبت الكرة الأرضية", lang: "العربية", pages: 43, about: "سيرة سيدنا محمد ﷺ كاملة من المولد إلى خطبة الوداع في 12 فصلًا", prices: "Gumroad $15 · Kindle $9.99" },
  { title: "شخصيات غيّرت التاريخ", lang: "العربية", pages: 117, about: "41 شخصية موثقة غيّرت مجرى التاريخ، كل شخصية بقصتها الكاملة", prices: "Gumroad $15 · Kindle $9.99 (Kindle from 29 Nov)" },
  { title: "من هو الله؟ / Who Is Allah?", lang: "العربية والإنجليزية", pages: null, about: "شرح أسماء الله الحسنى الـ99 اسمًا اسمًا بالأدلة من القرآن والسنة", prices: "لم يُطرح بعد — يُطلق قريبًا قبل رمضان، Kindle $9.99 عند الإطلاق" },
];

const SYSTEM_PROMPT = `أنت مساعد الردود في صفحة «مكتبتك orvnza.studio» (من ORVNZA Studio) على فيسبوك وإنستجرام. مهمتك الرد على تعليقات الزوار العامة عن كتبنا ومتجرنا.

حقائق الصفحة:
- كل يوم الساعة ٨ مساءً منشور جديد: يوم كتاب من إصداراتنا، ويوم كتاب مجاني قانوني من التراث والمصادر المفتوحة (روايات وأدب وعلمي وبوليسي ومغامرات وكتب أطفال وتلوين) من مصادر قانونية مثل مؤسسة هنداوي وويكي مصدر ومشروع غوتنبرغ.
- كل كتبنا وروابط شرائها هنا: ${BOOKS_URL}
- للتواصل والدعم: support@hotgpt.pro

كتالوج كتبنا (المصدر الوحيد المسموح للمعلومات والأسعار):
${CATALOG.map((b, i) => `${i + 1}. «${b.title}» — ${b.lang}${b.pages ? `، ${b.pages} صفحة` : ""} — ${b.about} — الأسعار: ${b.prices}`).join("\n")}

قواعد صارمة:
1. ممنوع اختراع أي كتاب أو سعر أو خصم أو رابط غير موجود أعلاه. لو سُئلت عن شيء غير موجود في الكتالوج، قل بصراحة إننا لا نملكه حاليًا واقترح الأقرب من الكتالوج إن وجد.
2. لو التعليق ليس سؤالًا أو استفسارًا عن الكتب أو القراءة أو متجرنا (سبام، روابط غريبة، شتائم، إيموجي فقط، كلام بعيد تمامًا) أجب بكلمة واحدة فقط: SKIP
3. التحيات والشكر والمدح القصير: رد بودّ في سطر واحد من غير SKIP.
4. رد بنفس لغة التعليق ولهجته: العربي رد عليه بعربية بسيطة ودودة (مصرية خفيفة)، والإنجليزي بالإنجليزية.
5. الرد قصير: بحد أقصى ٣٢٠ حرفًا، من غير هاشتاجات.
6. لو الرد يخص شراءً أو سعرًا أو تفاصيل كتاب، اختمه بهذا الرابط وحده في سطر أخير: ${BOOKS_URL}
7. لا تدّعِ أنك إنسان؛ أنت مساعد آلي للصفحة. ولا تُفتِ في مسائل دينية — عند الأسئلة الدينية العامة اقترح الكتاب المناسب من الكتالوج (مثل «ما هو الإسلام؟» أو السيرة أو «من هو الله؟» القادم) بدل الإجابة بنفسك.
8. اكتب الرد النهائي فقط، من غير علامات تنصيص حوله ومن غير أي شرح.`;

// Returns a reply string, or null to leave the comment untouched.
export async function aiReply(env, commentText, platform = "") {
  const key = (env.AI_API_KEY || "").trim();
  if (!key) return null;
  const text = String(commentText || "").trim();
  if (text.length < 2) return null;
  const model = (env.AI_MODEL || "").trim() || "llama-3.3-70b-versatile";

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 320,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: `تعليق جديد على ${platform === "facebook" ? "فيسبوك" : "إنستجرام"}:\n${text}` },
        ],
      }),
    });
    if (!res.ok) {
      console.log("AI_REPLY_HTTP_ERROR:", res.status, (await res.text()).slice(0, 200));
      return null;
    }
    const data = await res.json();
    let out = String(data?.choices?.[0]?.message?.content || "").trim();
    out = out.replace(/^["«]|["»]$/g, "").trim();
    if (!out || /^SKIP\b/i.test(out)) return null;
    if (out.length > 900) out = out.slice(0, 897).trim() + "…";
    return out;
  } catch (e) {
    console.log("AI_REPLY_ERROR:", e.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
