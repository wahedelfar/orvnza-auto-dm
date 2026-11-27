import { getStore } from "@netlify/blobs";

// Builds the Cloudflare-style `env` object the core worker expects,
// backed by Netlify environment variables + a Blobs store as STATE_KV.
export function makeEnv() {
  const store = getStore("ig-auto-dm-state");
  const STATE_KV = {
    async get(key, type) {
      if (type === "json") return (await store.get(key, { type: "json" })) ?? null;
      return (await store.get(key)) ?? null;
    },
    async put(key, value) {
      await store.set(key, value);
    },
  };
  return { ...process.env, STATE_KV };
}
