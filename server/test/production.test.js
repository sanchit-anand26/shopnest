import test from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

const PROD = { NODE_ENV: "production", JWT_SECRET: "s".repeat(40), ADMIN_PASSWORD: "a-strong-password" };

test("production sends HSTS and development does not", async () => {
  const prod = await startApp(PROD);
  assert.match((await prod.call("GET", "/api/health")).headers.get("strict-transport-security"), /max-age=/);
  await prod.close();
  const dev = await startApp();
  assert.equal((await dev.call("GET", "/api/health")).headers.get("strict-transport-security"), null);
  await dev.close();
});

test("access log records method, path and status but never the query or token", async () => {
  const lines = [];
  const original = console.log;
  console.log = (...a) => lines.push(a.join(" "));
  try {
    const app = await startApp(PROD);
    await app.call("GET", "/api/products?q=secret-search", { token: "Bearer-should-not-appear" });
    await new Promise((r) => setTimeout(r, 50));
    await app.close();
  } finally {
    console.log = original;
  }
  const log = lines.find((l) => l.startsWith("GET /api/products"));
  assert.ok(log, "expected an access log line");
  assert.match(log, /GET \/api\/products 200 \d+ms/);
  assert.ok(!log.includes("secret-search") && !log.includes("Bearer"));
});
