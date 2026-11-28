// Bridges Vercel's Node-style (req, res) serverless functions to the
// engine's Web-style handlers: (Request) => Response. `forcedPath` pins
// the canonical route the engine's router expects ("/run", "/status", …)
// while the original query string is preserved.
export function adapt(handler, forcedPath) {
  return async (req, res) => {
    try {
      const proto = req.headers["x-forwarded-proto"] || "https";
      const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
      const orig = new URL(req.url || "/", `${proto}://${host}`);
      const url = new URL(forcedPath || orig.pathname, `${proto}://${host}`);
      url.search = orig.search;

      let body;
      if (req.method !== "GET" && req.method !== "HEAD") {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        if (chunks.length) body = Buffer.concat(chunks);
      }

      const webReq = new Request(url.toString(), {
        method: req.method,
        headers: req.headers,
        body,
      });
      const response = await handler(webReq);
      res.statusCode = response.status;
      response.headers.forEach((value, key) => {
        try { res.setHeader(key, value); } catch { /* ignore bad headers */ }
      });
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (err) {
      console.error("ADAPTER_ERROR:", err && err.message);
      if (!res.headersSent) res.statusCode = 500;
      res.end("internal error");
    }
  };
}
