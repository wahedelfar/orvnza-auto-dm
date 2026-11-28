import { put, list } from "@vercel/blob";

// Vercel counterpart of the Netlify _env.mjs: builds the same `env` object
// the engine expects, with STATE_KV backed by a Vercel Blob store instead
// of Netlify Blobs. State keys stay identical ("state", "fb-state",
// "wa-state") so both hosts speak the same ledger format.
// Blobs are stored public-read under an unguessable store URL; the state
// holds processed comment IDs and counters only — no secrets, no content.
const PREFIX = "auto-dm-state/";

async function readBlobText(key) {
  const { blobs } = await list({ prefix: PREFIX + key, limit: 5 });
  const hit = (blobs || []).find((b) => b.pathname === PREFIX + key);
  if (!hit) return null;
  const res = await fetch(hit.url);
  if (!res.ok) return null;
  return await res.text();
}

async function writeBlobText(key, value) {
  await put(PREFIX + key, value, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

// Blobs-style store (get with {type:"json"} / set) — used by _wa.js,
// mirroring the Netlify Blobs surface it was written against.
export function makeStateStore() {
  return {
    async get(key, opts) {
      const raw = await readBlobText(key);
      if (raw == null) return null;
      if (opts && opts.type === "json") {
        try { return JSON.parse(raw); } catch { return null; }
      }
      return raw;
    },
    async set(key, value) {
      await writeBlobText(key, value);
    },
  };
}

export function makeEnv() {
  const store = makeStateStore();
  const STATE_KV = {
    async get(key, type) {
      return store.get(key, type === "json" ? { type: "json" } : undefined);
    },
    async put(key, value) {
      await store.set(key, value);
    },
  };
  return { ...process.env, STATE_KV };
}
