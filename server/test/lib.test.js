import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/password.js";
import { signToken, verifyToken } from "../src/lib/jwt.js";
import { calcOrderTotal, findUsableCoupon } from "../src/lib/pricing.js";
import { cleanProduct } from "../src/lib/validate.js";

test("password hashes verify and are salted", async () => {
  const a = await hashPassword("correct horse");
  const b = await hashPassword("correct horse");
  assert.notEqual(a, b);
  assert.equal(await verifyPassword("correct horse", a), true);
  assert.equal(await verifyPassword("wrong", a), false);
  assert.equal(await verifyPassword("x", "garbage"), false);
});

test("jwt round trip, tamper, expiry and alg=none", () => {
  const now = Date.now();
  const t = signToken({ sub: 1 }, "s", 60, now);
  assert.equal(verifyToken(t, "s", now).sub, 1);
  assert.equal(verifyToken(t, "other", now), null);
  assert.equal(verifyToken(t, "s", now + 61_000), null);
  const [h, p, sig] = t.split(".");
  const forged = Buffer.from(JSON.stringify({ sub: 2, exp: 9999999999 })).toString("base64url");
  assert.equal(verifyToken(`${h}.${forged}.${sig}`, "s", now), null);
  const none = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  assert.equal(verifyToken(`${none}.${p}.`, "s", now), null);
});

test("order totals match the storefront rules", () => {
  assert.deepEqual(calcOrderTotal(500, null, "standard"), { subtotal: 500, discount: 0, delivery: 49, total: 549 });
  assert.equal(calcOrderTotal(999, null, "standard").delivery, 0);
  assert.equal(calcOrderTotal(999, null, "express").delivery, 99);
  assert.equal(calcOrderTotal(1000, { type: "flat", value: 100, min: 0 }, "standard").total, 900);
});

test("coupon checks", () => {
  const list = [{ code: "A", type: "flat", value: 5, min: 100 }, { code: "B", type: "flat", value: 5, min: 0, active: false }, { code: "C", type: "flat", value: 5, min: 0, expires: "2020-01-01" }];
  assert.ok(findUsableCoupon(list, "a", 100).coupon);
  assert.ok(findUsableCoupon(list, "a", 50).error);
  assert.ok(findUsableCoupon(list, "b", 500).error);
  assert.match(findUsableCoupon(list, "c", 500).error, /expired/);
});

test("cleanProduct whitelists and validates", () => {
  const cats = ["Home"];
  const p = cleanProduct({ name: " Lamp ", category: "Home", price: 99.6, stock: 3, description: "d", isAdmin: true }, cats);
  assert.equal(p.name, "Lamp");
  assert.equal(p.price, 100);
  assert.equal(p.isAdmin, undefined);
  assert.throws(() => cleanProduct({ name: "x", category: "Nope", price: 1, stock: 1, description: "d" }, cats));
  assert.throws(() => cleanProduct({ name: "x", category: "Home", price: -1, stock: 1, description: "d" }, cats));
  assert.throws(() => cleanProduct({ name: "x", category: "Home", price: 1, stock: 1.5, description: "d" }, cats));
});
