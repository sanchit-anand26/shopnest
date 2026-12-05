import http from "node:http";
import { HttpError, createRouter, readJson, send } from "./lib/http.js";
import { createDb } from "./lib/db.js";
import { ensureSeed } from "./seed.js";
import { authRoutes } from "./routes/auth.js";
import { productRoutes } from "./routes/products.js";
import { couponRoutes } from "./routes/coupons.js";
import { orderRoutes } from "./routes/orders.js";
import { userRoutes } from "./routes/users.js";
import { createMailer } from "./lib/mailer.js";
import { paymentRoutes } from "./routes/payments.js";

export async function createApp(config, { fetchImpl = globalThis.fetch } = {}) {
  const db = createDb(config.dataFile);
  const mailer = createMailer(config, fetchImpl);
  await ensureSeed(db, config);

  const router = createRouter();
  authRoutes(router);
  productRoutes(router);
  couponRoutes(router);
  orderRoutes(router);
  userRoutes(router);
  paymentRoutes(router);
  router.get("/api/health", () => ({ ok: true }));

  const clientIp = (req) =>
    (config.trustProxy && String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()) || req.socket.remoteAddress || "unknown";

  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    // HTTPS-only for six months once the site is live (hosts terminate TLS in front of this server).
    const secure = config.production ? { "Strict-Transport-Security": "max-age=15552000" } : {};
    const cors = origin && config.corsOrigins.includes(origin)
      ? { "Access-Control-Allow-Origin": origin, Vary: "Origin", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", ...secure }
      : { ...secure };
    const started = Date.now();
    if (config.accessLog) {
      // Path only (no query string, no headers), so tokens never reach the logs.
      const path = String(req.url).split("?")[0];
      res.on("finish", () => console.log(`${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms`));
    }
    try {
      if (req.method === "OPTIONS") return send(res, 204, undefined, cors);
      const url = new URL(req.url, "http://localhost");
      const { route, params, pathMatched } = router.match(req.method, url.pathname);
      if (!route) throw new HttpError(pathMatched ? 405 : 404, pathMatched ? "Method not allowed." : "Not found.");

      const ctx = { req, res, params, query: Object.fromEntries(url.searchParams), body: {}, ip: clientIp(req), user: null, config, db, fetch: fetchImpl, mailer };
      const guards = route.handlers.slice(0, -1);
      const final = route.handlers.at(-1);
      for (const g of guards) await g(ctx);
      if (["POST", "PUT", "PATCH"].includes(req.method)) ctx.body = await readJson(req);
      if (ctx.body === null || typeof ctx.body !== "object" || Array.isArray(ctx.body)) throw new HttpError(400, "Request body must be a JSON object.");

      const out = await final(ctx);
      if (out && out.__status) return send(res, out.__status, out.body, cors);
      return send(res, 200, out, cors);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message }, { ...cors, ...e.headers });
      console.error(e); // never leak internals to the client
      return send(res, 500, { error: "Something went wrong." }, cors);
    }
  });
  return { server, db, mailer };
}
