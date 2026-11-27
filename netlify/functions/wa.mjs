/**
 * WhatsApp Cloud API auto-reply webhook (ORVNZA Studio, added 2026-11-28).
 * Incoming message with a Sheet keyword -> instant text reply with the rule's
 * message (link included). Same Google Sheet rules as Instagram/Facebook.
 *
 * Env: WA_PHONE_NUMBER_ID, WA_VERIFY_TOKEN, WA_TOKEN (falls back to FB_PAGE_TOKEN),
 *      SHEET_CSV_URL. Callback URL: https://orvnza-auto-dm.netlify.app/wa
 * NOTE: dormant until a WhatsApp number is registered on the app and the
 * webhook is subscribed — the code ships ready.
 */
import { getStore } from "@netlify/blobs";

const API = "https://graph.facebook.com/v21.0";
const MAX_SENDS_PER_HOUR = 60;

function normalizeText(text = "") {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

function parseCSV(csvText) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === ",") { row.push(field); field = ""; }
      else if (ch === "\r" && next === "\n") { row.push(field); rows.push(row); row = []; field = ""; i++; }
      else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) { row.push(field); rows.push(row); }
  return rows;
}

async function loadRules() {
  const url = process.env.SHEET_CSV_URL;
  if (!url) return [];
  const res = await fetch(url);
  if (!res.ok) return [];
  const rows = parseCSV(await res.text());
  const rules = [];
  for (let i = 1; i < rows.length; i++) {
    const [rawKeywords = "", rawMessage = "", rawActive = "YES"] = rows[i];
    const active = rawActive.trim().toUpperCase();
    if (active === "NO" || active === "FALSE" || active === "0") continue;
    const keywords = rawKeywords.split(/[,،\n]+/).map((k) => normalizeText(k)).filter(Boolean);
    const dmMessage = rawMessage.trim();
    if (keywords.length > 0 && dmMessage) rules.push({ keywords, dmMessage });
  }
  return rules;
}

function findRule(text, rules) {
  const norm = normalizeText(text);
  if (!norm) return null;
  for (const rule of rules) {
    if (rule.keywords.some((kw) => norm.includes(kw))) return rule;
  }
  return null;
}

export default async (req) => {
  const url = new URL(req.url);

  // Webhook verification handshake
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token && token === (process.env.WA_VERIFY_TOKEN || "")) {
      return new Response(challenge || "", { status: 200 });
    }
    return new Response("forbidden", { status: 403 });
  }

  if (req.method !== "POST") return new Response("ok", { status: 200 });

  const phoneId = (process.env.WA_PHONE_NUMBER_ID || "").trim();
  const token = (process.env.WA_TOKEN || process.env.FB_PAGE_TOKEN || "").trim();
  if (!phoneId || !token) return new Response("not configured", { status: 200 });

  let body;
  try { body = await req.json(); } catch { return new Response("bad json", { status: 200 }); }

  const store = getStore("ig-auto-dm-state");
  const state = (await store.get("wa-state", { type: "json" })) ?? { processed: [], sentTs: [] };
  const processed = new Set(state.processed || []);
  const nowSec = Math.floor(Date.now() / 1000);
  state.sentTs = (state.sentTs || []).filter((t) => t >= nowSec - 3600);

  const rules = await loadRules();
  let dirty = false;

  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      const messages = change?.value?.messages || [];
      for (const m of messages) {
        if (m.type !== "text") continue;
        const mid = String(m.id || "");
        const from = String(m.from || "");
        const text = m.text?.body || "";
        if (!mid || !from || processed.has(mid)) continue;
        processed.add(mid);
        state.processed = Array.from(processed).slice(-3000);
        dirty = true;

        if (state.sentTs.length >= MAX_SENDS_PER_HOUR) continue;
        const rule = findRule(text, rules);
        if (!rule) continue;

        try {
          const res = await fetch(`${API}/${phoneId}/messages`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: from,
              type: "text",
              text: { body: rule.dmMessage, preview_url: true },
            }),
          });
          if (res.ok) {
            state.sentTs.push(Math.floor(Date.now() / 1000));
            console.log("WA_REPLY_SENT:", from);
          } else {
            console.log("WA_REPLY_FAILED:", res.status, (await res.text()).slice(0, 200));
          }
        } catch (e) {
          console.log("WA_REPLY_ERROR:", e.message);
        }
      }
    }
  }

  if (dirty) await store.set("wa-state", JSON.stringify(state));
  return new Response("ok", { status: 200 });
};
