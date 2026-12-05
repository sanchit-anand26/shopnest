import test from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

test("login is rate limited and sends Retry-After", async () => {
  const app = await startApp();
  let last;
  for (let i = 0; i < 11; i++) last = await app.call("POST", "/api/auth/login", { body: { email: "a@b.com", password: "wrongpass" } });
  assert.equal(last.status, 429);
  assert.ok(Number(last.headers.get("retry-after")) > 0);
  await app.close();
});
