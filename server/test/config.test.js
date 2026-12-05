import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

test("production refuses to start without secrets", () => {
  assert.throws(() => loadConfig({ NODE_ENV: "production" }), /JWT_SECRET/);
  assert.throws(() => loadConfig({ NODE_ENV: "production", JWT_SECRET: "x".repeat(32) }), /ADMIN_PASSWORD/);
});

test("production config reads the environment", () => {
  const c = loadConfig({
    NODE_ENV: "production", JWT_SECRET: "s".repeat(32), ADMIN_PASSWORD: "a-strong-password", DATA_FILE: "/var/data/db.json",
    CORS_ORIGINS: "https://shop.example.com, https://www.shop.example.com", TRUST_PROXY: "true", PORT: "10000",
  });
  assert.equal(c.production, true);
  assert.equal(c.port, 10000);
  assert.equal(c.dataFile, "/var/data/db.json");
  assert.equal(c.trustProxy, true);
  assert.deepEqual(c.corsOrigins, ["https://shop.example.com", "https://www.shop.example.com"]);
});

test("development falls back to safe defaults", () => {
  const c = loadConfig({});
  assert.equal(c.production, false);
  assert.equal(c.jwtSecret.length, 64);
  assert.notEqual(loadConfig({}).jwtSecret, c.jwtSecret); // random per start
  assert.equal(c.razorpay.keyId, "");
});

test("production rejects a weak JWT secret", () => {
  assert.throws(() => loadConfig({ NODE_ENV: "production", JWT_SECRET: "short", ADMIN_PASSWORD: "a-strong-password" }), /at least 32/);
});
