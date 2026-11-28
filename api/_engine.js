/**
 * ORVNZA Auto DM — محرك الرد التلقائي (إنستجرام + فيسبوك)
 * =========================================================
 * كود ORVNZA Studio الأصلي بالكامل. يفحص تعليقات أحدث منشورات الحساب كل
 * ٥ دقائق (Scheduled Function)، ويطابقها مع قواعد Google Sheet:
 *  - تعليق يطابق قاعدة → رسالة القاعدة (إنستجرام: رسالة خاصة ببطاقة زر،
 *    فيسبوك: رد عام تحت التعليق لأن ميتا تحجب الرد الخاص خلف مراجعتها).
 *  - تعليق لا يطابق أي قاعدة → طبقة الذكاء الاصطناعي (_ai.mjs) ترد من
 *    كتالوج المنتجات الحقيقي أو تتركه بلا رد.
 *
 * حدود الأمان: ٥ إرسالات/دورة كحد أقصى، ٦٠/ساعة، تهدئة ١٥ دقيقة عند أي
 * حد لسرعة الطلبات من ميتا، وتذكُّر آخر ٣٠٠٠ تعليق مُعالج فلا يتكرر رد.
 *
 * متغيرات البيئة: IG_ACCESS_TOKEN · IG_USER_ID · OWN_USERNAME ·
 * SHEET_CSV_URL · ADMIN_SECRET · FB_PAGE_ID · FB_PAGE_TOKEN ·
 * AI_API_KEY (اختياري) · AI_MODEL (اختياري)
 * التخزين: STATE_KV من _env.js (Netlify Blobs أو Vercel Blob حسب المنصة) (مفتاحا "state" و"fb-state").
 */

import { aiReply } from "./_ai.js";

/* ------------------------------ الإعدادات ------------------------------ */

const GRAPH_VERSION = "v21.0";
const WINDOW_MS = (6 * 24 + 23) * 3600 * 1000; // نافذة ميتا للرد الخاص: ٧ أيام بهامش أمان

const LIMITS = {
  igMedia: 3,        // أحدث وسائط إنستجرام تُفحص كل دورة
  fbPosts: 5,        // أحدث منشورات فيسبوك تُفحص كل دورة
  perRun: 5,         // أقصى إرسالات في الدورة الواحدة
  perHour: 60,       // أقصى إرسالات في الساعة المتحركة
  igCommentPages: 4, // صفحات تعليقات لكل وسائط إنستجرام (١٠٠ في الصفحة)
  fbCommentPages: 2, // صفحات تعليقات لكل منشور فيسبوك
  cooldownMs: 15 * 60 * 1000,
  history: 3000,     // أقصى معرفات محفوظة في سجل المُعالجة
  callBudget: 44,    // سقف مكالمات API في الدورة (هامش تحت حدود المنصة)
};

// ردود عامة قصيرة تظهر تحت تعليق إنستجرام بعد وصول الرسالة الخاصة.
const ACK_REPLIES = [
  "تمام ✅ بعتلك التفاصيل على الخاص، شوف رسايلك",
  "وصلتك على الخاص دلوقتي 📩 بالتوفيق",
  "بعتلك اللي طلبته في الرسايل، أي سؤال أنا موجود 🙌",
  "شوف الإنبوكس عندك 👇 وصلك المطلوب",
  "تمام يا بطل، التفاصيل عندك في الخاص دلوقتي 🚀",
];
const CARD_BUTTON = "افتح من هنا 👇";

/* ------------------------------ أدوات نصية ------------------------------ */

// طيّ النص للمقارنة: إزالة التشكيل والتطويل وتوحيد الحروف المتشابهة.
const FOLD_MAP = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ة": "ه", "ى": "ي" };
function foldText(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱةى]/g, (ch) => FOLD_MAP[ch] || ch);
}

// هل الطابع الزمني داخل نافذة الرد المسموحة؟ (طابع مفقود/فاسد = داخل النافذة)
function insideWindow(ts) {
  if (!ts) return true;
  const iso = String(ts).endsWith("+0000") ? String(ts).slice(0, -5) + "+00:00" : String(ts);
  const ms = Date.parse(iso);
  return Number.isNaN(ms) || Date.now() - ms <= WINDOW_MS;
}

function firstUrl(text) {
  const m = String(text ?? "").match(/https?:\/\/[^\s]+/i);
  return m ? m[0].replace(/[),.،]+$/, "") : null;
}

function clampLine(text, max) {
  const s = String(text ?? "").trim();
  return s.length > max - 2 ? s.slice(0, max - 3).trim() + "…" : s;
}

/* ------------------------------ قارئ CSV ------------------------------ */
/* محلل CSV قياسي (RFC 4180): حقول مقتبسة قد تحمل فواصل وأسطرًا متعددة —
 * ضروري لأن رسائل الشيت عربية وطويلة. يُنفَّذ كمولّد يبثّ الصفوف صفًا صفًا. */

function* csvRows(text) {
  let row = [];
  let field = "";
  let quoted = false;
  const src = String(text ?? "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      yield row; row = [];
    } else field += ch;
  }
  if (field !== "" || row.length) { row.push(field); yield row; }
}

/* ------------------------------ كتاب القواعد ------------------------------ */
/* الشيت أعمدته: كلمات مفتاحية | نص الرسالة | مفعّلة؟ | معرّف وسائط (اختياري) */

function parseRuleBook(csvText) {
  const rows = [...csvRows(csvText)];
  const book = [];
  for (const cells of rows.slice(1)) {
    const [keysCell = "", message = "", activeCell = "YES", mediaCell = ""] = cells;
    const flag = String(activeCell).trim().toUpperCase();
    if (flag === "NO" || flag === "FALSE" || flag === "0") continue;
    const keys = String(keysCell).split(/[,،\n]+/).map(foldText).filter(Boolean);
    const text = String(message).trim();
    if (keys.length && text) book.push({ keys, text, media: String(mediaCell).trim() });
  }
  return book;
}

async function readRuleBook(env) {
  if (!env.SHEET_CSV_URL) return [];
  const res = await fetch(env.SHEET_CSV_URL);
  if (!res.ok) throw new Error(`Rule sheet fetch failed: HTTP ${res.status}`);
  return parseRuleBook(await res.text());
}

// نسخة متساهلة لمسار واتساب: أي فشل في الجلب = لا قواعد (الـ webhook يرد 200 دائمًا).
export async function readRulesFromCsvUrl(url) {
  if (!url) return [];
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    return parseRuleBook(await res.text());
  } catch {
    return [];
  }
}

// أول قاعدة تحتوي أيًّا من كلماتها داخل نص التعليق (مع احترام مرشح الوسائط).
export function matchRule(book, commentText, mediaId) {
  const folded = foldText(commentText);
  if (!folded) return null;
  for (const rule of book) {
    if (rule.media && rule.media !== mediaId) continue;
    if (rule.keys.some((k) => folded.includes(k))) return rule;
  }
  return null;
}

/* ------------------------------ عميل Graph ------------------------------ */

function graphBase(token) {
  return String(token).trim().startsWith("EA")
    ? `https://graph.facebook.com/${GRAPH_VERSION}`
    : `https://graph.instagram.com/${GRAPH_VERSION}`;
}

function looksRateLimited(message) {
  const s = String(message).toLowerCase();
  return ["(#4)", "(#17)", "(#32)", "(#613)", "request limit reached", "rate limit", "http 403", "http 429"]
    .some((needle) => s.includes(needle));
}

// عدّاد مكالمات لكل دورة؛ عند نفاده يتوقف المسح بأمان بدل تجاوز حدود المنصة.
function newCallMeter() {
  return { left: LIMITS.callBudget, spend(n = 1) { this.left -= n; }, get ok() { return this.left > 3; } };
}

async function graph(meter, token, url, { method = "GET", body = null } = {}) {
  meter.spend();
  const init = { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } };
  if (body !== null) init.body = JSON.stringify(body);
  const res = await fetch(url, init);
  const raw = await res.text();
  let json = {};
  try { json = raw ? JSON.parse(raw) : {}; } catch { json = { raw }; }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${raw.slice(0, 300)}`);
  return json;
}

// جلب كل صفحات التعليقات لعنصر واحد (وسائط أو منشور) حتى حد الصفحات.
async function collectComments(meter, token, firstUrl, maxPages) {
  const all = [];
  let url = firstUrl;
  for (let page = 0; url && page < maxPages && meter.ok; page++) {
    const res = await graph(meter, token, url);
    all.push(...(res.data || []));
    url = res.paging?.next || null;
  }
  return all;
}

const byTimeAsc = (a, b) => String(a ?? "").localeCompare(String(b ?? ""));

/* ------------------------------ سجل الحالة ------------------------------ */
/* شكل موحّد للمنصتين: { processed:[], actors:{scopeId:[userKey]}, sentTs:[], cooldownUntil }
 * عند القراءة تُستوعب الحقول القديمة (usersByMedia / usersByPost) داخل actors
 * تلقائيًا، فلا تضيع أي ذاكرة معالجة سابقة عند أي تحديث للمحرك. */

function blankLedger() {
  return { processed: [], actors: {}, sentTs: [], cooldownUntil: 0 };
}

async function openLedger(env, key) {
  const ledger = blankLedger();
  if (!env.STATE_KV) return ledger;
  const raw = await env.STATE_KV.get(key, "json");
  if (!raw) return ledger;
  ledger.processed = Array.isArray(raw.processed) ? raw.processed : [];
  const actors = raw.actors || raw.usersByMedia || raw.usersByPost;
  ledger.actors = actors && typeof actors === "object" ? actors : {};
  ledger.sentTs = Array.isArray(raw.sentTs) ? raw.sentTs : [];
  ledger.cooldownUntil = Number(raw.cooldownUntil || 0);
  return ledger;
}

async function commitLedger(env, key, ledger) {
  if (!env.STATE_KV) return;
  if (ledger.processed.length > LIMITS.history) {
    ledger.processed = ledger.processed.slice(-LIMITS.history);
  }
  await env.STATE_KV.put(key, JSON.stringify(ledger));
}

// بوابة ما قبل المسح: تهدئة نشطة أو سقف الساعة ممتلئ → توقف بلا أي مكالمة.
function gateCheck(ledger, dryRun) {
  const now = Math.floor(Date.now() / 1000);
  ledger.sentTs = ledger.sentTs.filter((t) => t >= now - 3600);
  if (dryRun) return null;
  if (ledger.cooldownUntil && now < ledger.cooldownUntil) {
    return { paused: true, reason: `cooldown ${Math.ceil((ledger.cooldownUntil - now) / 60)} min left`, sentThisRun: 0, sentLastHour: ledger.sentTs.length };
  }
  if (ledger.sentTs.length >= LIMITS.perHour) {
    return { paused: true, reason: `hourly cap reached (${ledger.sentTs.length}/${LIMITS.perHour})`, sentThisRun: 0, sentLastHour: ledger.sentTs.length };
  }
  return null;
}

function tripCooldown(ledger) {
  ledger.cooldownUntil = Math.floor(Date.now() / 1000) + LIMITS.cooldownMs / 1000;
}

/* ------------------------------ حمولة الرسالة ------------------------------ */
/* رسالة فيها رابط → بطاقة زر رسمية (أقل عرضة لفلاتر السبام من رابط نصي)؛
 * من دون رابط → رسالة نصية عادية. حدود البطاقة: عنوان/وصف ≤ ٨٠ حرفًا. */

function dmPayload(commentId, message) {
  const url = firstUrl(message);
  if (!url) return { recipient: { comment_id: commentId }, message: { text: message } };
  const lines = String(message).replace(url, "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const title = clampLine(lines[0] || "اللي طلبته جاهز 👇", 80);
  const subtitle = clampLine(lines.slice(1).join(" ") || "اضغط الزر تحت وهيفتح على طول", 80);
  return {
    recipient: { comment_id: commentId },
    message: {
      attachment: {
        type: "template",
        payload: {
          template_type: "generic",
          elements: [{ title, subtitle, buttons: [{ type: "web_url", url, title: CARD_BUTTON }] }],
        },
      },
    },
  };
}

/* ------------------------------ مسح إنستجرام ------------------------------ */

function ownerRepliedAlready(comment, ownUser) {
  if (!ownUser) return false;
  return (comment?.replies?.data || []).some((r) =>
    String(r.username || r.from?.username || "").trim().toLowerCase() === ownUser);
}

async function sweepInstagram(env, { dryRun = false, maxOverride = 0 } = {}) {
  const token = String(env.IG_ACCESS_TOKEN || "").trim();
  if (!token) throw new Error("Missing IG_ACCESS_TOKEN secret");
  const accountId = String(env.IG_USER_ID || "me").trim();
  const ownUser = String(env.OWN_USERNAME || "").trim().toLowerCase().replace(/^@/, "");
  const runCap = maxOverride > 0 ? Math.min(maxOverride, LIMITS.perRun) : LIMITS.perRun;

  const ledger = await openLedger(env, "state");
  const gate = gateCheck(ledger, dryRun);
  if (gate) return { ok: true, ...gate };

  const book = await readRuleBook(env);
  if (!book.length) return { ok: true, message: "No active rules found in Google Sheet.", sentThisRun: 0 };

  const meter = newCallMeter();
  const base = graphBase(token);
  let mediaList;
  try {
    const res = await graph(meter, token,
      `${base}/${accountId}/media?fields=id,timestamp,media_product_type&limit=${LIMITS.igMedia}`);
    mediaList = (res.data || []).filter((m) => insideWindow(m.timestamp));
  } catch (err) {
    if (!dryRun && looksRateLimited(err.message)) {
      tripCooldown(ledger);
      await commitLedger(env, "state", ledger);
      return { ok: true, paused: true, reason: `Meta rate limit on media fetch — cooling down 15 min: ${err.message}`, sentThisRun: 0 };
    }
    throw err;
  }

  const seen = new Set(ledger.processed);
  const report = { sent: 0, scanned: 0, skippedOwner: 0, rateLimited: false, actions: [] };
  let dirty = false;

  for (const media of mediaList) {
    if (report.rateLimited || report.sent >= runCap || !meter.ok) break;
    const mediaId = String(media.id);
    const actedHere = new Set(ledger.actors[mediaId] || []);

    const fields = encodeURIComponent("id,text,username,timestamp,from,replies{id,username,from}");
    let comments;
    try {
      comments = await collectComments(meter, token,
        `${base}/${mediaId}/comments?fields=${fields}&limit=100`, LIMITS.igCommentPages);
    } catch (err) {
      if (!dryRun && looksRateLimited(err.message)) {
        report.rateLimited = true; tripCooldown(ledger); dirty = true;
        report.actions.push({ rateLimited: true, error: err.message });
        break;
      }
      throw err;
    }
    comments.sort((a, b) => byTimeAsc(a.timestamp, b.timestamp));
    report.scanned += comments.length;

    for (const c of comments) {
      if (report.rateLimited || report.sent >= runCap || !meter.ok) break;
      if (!dryRun && ledger.sentTs.length >= LIMITS.perHour) break;

      const cid = String(c.id || "");
      const text = c.text || "";
      const username = String(c.username || c.from?.username || "").trim();
      const userKey = username.toLowerCase() || String(c.from?.id || cid);
      if (!cid || seen.has(cid)) continue;
      if (ownUser && username.toLowerCase() === ownUser) continue;
      if (!insideWindow(c.timestamp)) continue;
      if (ownerRepliedAlready(c, ownUser)) { report.skippedOwner++; actedHere.add(userKey); continue; }
      if (actedHere.has(userKey)) continue;

      const rule = matchRule(book, text, mediaId);
      let aiText = null;
      if (!rule) {
        aiText = await aiReply(env, text, "instagram");
        if (!aiText) continue;
      }
      const ack = ACK_REPLIES[Math.floor(Math.random() * ACK_REPLIES.length)];

      if (dryRun) {
        report.actions.push({ dryRun: true, ai: !!aiText, mediaId, user: `@${username}`, comment: text.slice(0, 40), publicReply: ack, replyPreview: aiText ? aiText.slice(0, 80) : undefined });
        actedHere.add(userKey);
        report.sent++;
        continue;
      }

      try {
        const payload = rule
          ? dmPayload(cid, rule.text)
          : { recipient: { comment_id: cid }, message: { text: aiText } };
        await graph(meter, token, `${base}/${accountId}/messages`, { method: "POST", body: payload });
        try {
          await graph(meter, token, `${base}/${cid}/replies`, { method: "POST", body: { message: ack } });
        } catch (ackErr) {
          report.actions.push({ warn: `Public reply failed for ${cid}: ${ackErr.message}` });
          if (looksRateLimited(ackErr.message)) { report.rateLimited = true; tripCooldown(ledger); }
        }
        seen.add(cid);
        ledger.processed.push(cid);
        actedHere.add(userKey);
        ledger.actors[mediaId] = [...actedHere];
        ledger.sentTs.push(Math.floor(Date.now() / 1000));
        ledger.cooldownUntil = 0;
        dirty = true;
        report.sent++;
        report.actions.push({ sent: true, ai: !!aiText, mediaId, user: `@${username}`, publicReply: ack });
      } catch (dmErr) {
        report.actions.push({ error: `DM failed for @${username} (${cid}): ${dmErr.message}` });
        if (looksRateLimited(dmErr.message)) {
          report.rateLimited = true; tripCooldown(ledger); dirty = true;
          break;
        }
      }
    }
  }

  if (!dryRun && dirty) await commitLedger(env, "state", ledger);
  return {
    ok: true, dryRun, rateLimited: report.rateLimited, activeRules: book.length,
    reelsScanned: mediaList.length, commentsScanned: report.scanned,
    skippedOwnerReplied: report.skippedOwner, sentThisRun: report.sent,
    sentLastHour: ledger.sentTs.length, hourlyCap: LIMITS.perHour, actions: report.actions,
  };
}

/* ------------------------------ مسح فيسبوك ------------------------------ */
/* نفس القواعد والحدود، سجل منفصل ("fb-state"). الرد على فيسبوك عام دائمًا:
 * ميتا تحجب الرد الخاص (private_replies) خلف «الوصول المتقدم» ومراجعة
 * التطبيقات — مُثبت تجريبيًا 2026-11-28 (خطأ 100/33 بتوكن صفحة سليم،
 * بينما الرد العام ينجح). قواعد بمرشح وسائط لا تنطبق هنا أبدًا. */

async function sweepFacebook(env, { dryRun = false, maxOverride = 0 } = {}) {
  const token = String(env.FB_PAGE_TOKEN || "").trim();
  const pageId = String(env.FB_PAGE_ID || "").trim();
  if (!token || !pageId) return { configured: false };
  const runCap = maxOverride > 0 ? Math.min(maxOverride, LIMITS.perRun) : LIMITS.perRun;
  const api = `https://graph.facebook.com/${GRAPH_VERSION}`;

  const ledger = await openLedger(env, "fb-state");
  const gate = gateCheck(ledger, dryRun);
  if (gate) return { configured: true, ok: true, ...gate };

  const book = await readRuleBook(env);
  if (!book.length) return { configured: true, ok: true, message: "No active rules.", sentThisRun: 0 };

  const meter = newCallMeter();
  let posts;
  try {
    const res = await graph(meter, token, `${api}/${pageId}/posts?fields=id,created_time&limit=${LIMITS.fbPosts}`);
    posts = (res.data || []).filter((p) => insideWindow(p.created_time));
  } catch (err) {
    if (!dryRun && looksRateLimited(err.message)) {
      tripCooldown(ledger);
      await commitLedger(env, "fb-state", ledger);
      return { configured: true, ok: true, paused: true, reason: `FB rate limit on posts fetch: ${err.message}`, sentThisRun: 0 };
    }
    throw err;
  }

  const seen = new Set(ledger.processed);
  const report = { sent: 0, scanned: 0, rateLimited: false, actions: [] };
  let dirty = false;

  for (const post of posts) {
    if (report.rateLimited || report.sent >= runCap || !meter.ok) break;
    const postId = String(post.id);
    const actedHere = new Set(ledger.actors[postId] || []);

    const fields = encodeURIComponent("id,message,from{id,name},created_time");
    let comments;
    try {
      comments = await collectComments(meter, token,
        `${api}/${postId}/comments?fields=${fields}&limit=100`, LIMITS.fbCommentPages);
    } catch (err) {
      if (!dryRun && looksRateLimited(err.message)) {
        report.rateLimited = true; tripCooldown(ledger); dirty = true;
        report.actions.push({ rateLimited: true, error: err.message });
        break;
      }
      throw err;
    }
    comments.sort((a, b) => byTimeAsc(a.created_time, b.created_time));
    report.scanned += comments.length;

    for (const c of comments) {
      if (report.rateLimited || report.sent >= runCap || !meter.ok) break;
      if (!dryRun && ledger.sentTs.length >= LIMITS.perHour) break;

      const cid = String(c.id || "");
      const text = c.message || "";
      const fromId = String(c.from?.id || "");
      const fromName = c.from?.name || "";
      if (!cid || seen.has(cid)) continue;
      if (fromId && fromId === pageId) continue; // تعليقات الصفحة نفسها
      if (!insideWindow(c.created_time)) continue;
      const userKey = fromId || cid;
      if (actedHere.has(userKey)) continue;

      const rule = matchRule(book, text, "");
      let aiText = null;
      if (!rule) {
        aiText = await aiReply(env, text, "facebook");
        if (!aiText) continue;
      }
      const replyText = rule ? rule.text : aiText;

      if (dryRun) {
        report.actions.push({ dryRun: true, mode: "public", ai: !!aiText, postId, user: fromName, comment: text.slice(0, 40), reply: replyText.slice(0, 60) });
        actedHere.add(userKey);
        report.sent++;
        continue;
      }

      try {
        await graph(meter, token, `${api}/${cid}/comments`, { method: "POST", body: { message: replyText } });
        seen.add(cid);
        ledger.processed.push(cid);
        actedHere.add(userKey);
        ledger.actors[postId] = [...actedHere];
        ledger.sentTs.push(Math.floor(Date.now() / 1000));
        ledger.cooldownUntil = 0;
        dirty = true;
        report.sent++;
        report.actions.push({ sent: true, mode: "public", ai: !!aiText, postId, user: fromName });
      } catch (err) {
        report.actions.push({ error: `FB public reply failed for ${fromName} (${cid}): ${err.message}` });
        if (looksRateLimited(err.message)) {
          report.rateLimited = true; tripCooldown(ledger); dirty = true;
          break;
        }
      }
    }
  }

  if (!dryRun && dirty) await commitLedger(env, "fb-state", ledger);
  return {
    configured: true, ok: true, dryRun, rateLimited: report.rateLimited, activeRules: book.length,
    postsScanned: posts.length, commentsScanned: report.scanned, sentThisRun: report.sent,
    sentLastHour: ledger.sentTs.length, hourlyCap: LIMITS.perHour, actions: report.actions,
  };
}

/* ------------------------------ الواجهة ------------------------------ */

function cooldownLeft(ledger) {
  const now = Math.floor(Date.now() / 1000);
  return ledger.cooldownUntil && now < ledger.cooldownUntil
    ? Math.ceil((ledger.cooldownUntil - now) / 60)
    : 0;
}

function hourCount(ledger) {
  const now = Math.floor(Date.now() / 1000);
  return ledger.sentTs.filter((t) => t >= now - 3600).length;
}

export default {
  // التشغيل المجدول كل ٥ دقائق: إنستجرام ثم فيسبوك، كلٌّ بسجله وحدوده.
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      try {
        console.log("CRON_IG_RESULT:", JSON.stringify(await sweepInstagram(env)));
      } catch (e) {
        console.log("CRON_IG_ERROR:", e.message);
      }
      try {
        console.log("CRON_FB_RESULT:", JSON.stringify(await sweepFacebook(env)));
      } catch (e) {
        console.log("CRON_FB_ERROR:", e.message);
      }
    })());
  },

  // نقاط الفحص اليدوي (محمية بسر الإدارة): /status و/run و/ai-test
  async fetch(request, env) {
    const url = new URL(request.url);
    const adminSecret = String(env.ADMIN_SECRET || "").trim();
    if (!adminSecret || (url.searchParams.get("secret") || "") !== adminSecret) {
      return new Response("ORVNZA Auto DM Worker is running.", { status: 200 });
    }
    try {
      if (url.pathname === "/status") {
        const ig = await openLedger(env, "state");
        const fb = await openLedger(env, "fb-state");
        const book = await readRuleBook(env);
        return Response.json({
          ok: true,
          activeRules: book.length,
          rulesPreview: book.map((r) => ({ keywords: r.keys, hasMediaFilter: !!r.media })),
          totalProcessedComments: ig.processed.length,
          sentLastHour: hourCount(ig),
          hourlyCap: LIMITS.perHour,
          cooldownMinutesRemaining: cooldownLeft(ig),
          ai: { configured: !!String(env.AI_API_KEY || "").trim(), model: String(env.AI_MODEL || "").trim() || "qwen/qwen3.8-27b" },
          facebook: {
            configured: !!(String(env.FB_PAGE_TOKEN || "").trim() && String(env.FB_PAGE_ID || "").trim()),
            pageId: String(env.FB_PAGE_ID || "").trim() || null,
            totalProcessedComments: fb.processed.length,
            sentLastHour: hourCount(fb),
            cooldownMinutesRemaining: cooldownLeft(fb),
          },
        });
      }
      if (url.pathname === "/run") {
        const opts = {
          dryRun: url.searchParams.get("dry") === "1",
          maxOverride: parseInt(url.searchParams.get("max") || "0", 10) || 0,
        };
        const platform = (url.searchParams.get("platform") || "all").toLowerCase();
        if (platform === "ig") return Response.json(await sweepInstagram(env, opts));
        if (platform === "fb") return Response.json(await sweepFacebook(env, opts));
        return Response.json({ ok: true, instagram: await sweepInstagram(env, opts), facebook: await sweepFacebook(env, opts) });
      }
      if (url.pathname === "/ai-test") {
        const q = url.searchParams.get("q") || "";
        const platform = (url.searchParams.get("platform") || "facebook").toLowerCase();
        const reply = await aiReply(env, q, platform);
        return Response.json({ ok: true, aiConfigured: !!String(env.AI_API_KEY || "").trim(), question: q, reply });
      }
      return Response.json({
        ok: true,
        endpoints: ["/status?secret=YOUR_SECRET", "/run?dry=1&secret=YOUR_SECRET", "/run?secret=YOUR_SECRET"],
      });
    } catch (err) {
      return Response.json({ ok: false, error: err.message }, { status: 500 });
    }
  },
};
