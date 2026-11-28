import worker from "./_engine.mjs";
import { makeEnv } from "./_env.mjs";

export default async (req) => {
  // Normalize the path: strip the /.netlify/functions/run prefix so the
  // core router sees /status, /run, / exactly as on Cloudflare.
  const url = new URL(req.url);
  const prefix = "/.netlify/functions/run";
  if (url.pathname.startsWith(prefix)) {
    url.pathname = url.pathname.slice(prefix.length) || "/";
    req = new Request(url.toString(), req);
  }
  return worker.fetch(req, makeEnv(), {});
};
