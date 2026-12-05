import test from "node:test";
import assert from "node:assert/strict";
import { signToken } from "../src/lib/jwt.js";
import { templates } from "../src/lib/emailTemplates.js";
import { address, startApp } from "./helpers.js";

const RESEND = { EMAIL_PROVIDER: "resend", RESEND_API_KEY: "re_secret", EMAIL_FROM: "ShopNest <shop@example.com>", FRONTEND_URL: "https://shop.example.com/" };

function fakeResend({ fail = false } = {}) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, auth: init.headers.Authorization, body: JSON.parse(init.body) });
    return { ok: !fail, status: fail ? 500 : 200, json: async () => ({}) };
  };
  return { fetchImpl, calls };
}

async function setup(env = RESEND, opts) {
  const rz = fakeResend(opts);
  const app = await startApp(env, { fetchImpl: rz.fetchImpl });
  const admin = (await app.call("POST", "/api/auth/login", { body: { email: "admin@shopnest.com", password: "admin123" } })).json.token;
  const signup = (await app.call("POST", "/api/auth/signup", { body: { name: "Rahul", email: "rahul@test.com", password: "password1" } })).json;
  return { app, rz, admin, user: signup.token };
}
const place = (app, token, extra = {}) =>
  app.call("POST", "/api/orders", { token, body: { items: [{ id: 4, qty: 1 }], address, payment: "Cash on Delivery", ...extra } });

test("COD order sends a confirmation through Resend with the key in the header only", async () => {
  const { app, rz, user } = await setup();
  const o = (await place(app, user)).json.order;
  await app.mailer.idle();
  assert.equal(rz.calls.length, 1);
  const c = rz.calls[0];
  assert.equal(c.url, "https://api.resend.com/emails");
  assert.equal(c.auth, "Bearer re_secret");
  assert.deepEqual(c.body.to, ["rahul@test.com"]);
  assert.equal(c.body.from, "ShopNest <shop@example.com>");
  assert.match(c.body.subject, new RegExp(o.id));
  assert.ok(!JSON.stringify(c.body).includes("re_secret"));
  await app.close();
});

test("status, tracking, cancel and return emails are sent; Packed is not", async () => {
  const { app, rz, admin, user } = await setup();
  const o = (await place(app, user)).json.order;
  const patch = (path, body) => app.call("PATCH", `/api/orders/${o.id}/${path}`, { token: admin, body });
  await patch("status", { status: "Confirmed" });
  await patch("status", { status: "Packed" });
  await patch("status", { status: "Shipped" });
  await patch("shipment", { courier: "Delhivery", trackingId: "DL1234567" });
  await patch("status", { status: "Delivered" });
  await app.call("POST", `/api/orders/${o.id}/return`, { token: user, body: { reason: "Wrong item received" } });
  await patch("return", { decision: "Approved" });
  await app.mailer.idle();
  const subjects = rz.calls.map((c) => c.body.subject);
  assert.deepEqual(subjects.length, 5); // placed, shipped, tracking, delivered, return
  assert.ok(subjects.some((s) => /Shipped/.test(s)));
  assert.ok(subjects.some((s) => /Tracking/.test(s)));
  assert.ok(subjects.some((s) => /Delivered/.test(s)));
  assert.ok(subjects.some((s) => /Return approved/.test(s)));
  assert.ok(!subjects.some((s) => /Packed/.test(s)));
  await app.close();
});

test("a failing email provider never breaks the order", async () => {
  const { app, user } = await setup(RESEND, { fail: true });
  const r = await place(app, user);
  assert.equal(r.status, 201);
  await app.mailer.idle();
  await app.close();
});

test("without a provider emails are only recorded, not sent", async () => {
  const { app, rz, user } = await setup({});
  await place(app, user);
  await app.mailer.idle();
  assert.equal(rz.calls.length, 0);
  assert.equal(app.mailer.outbox.length, 1);
  await app.close();
});

test("templates escape customer-controlled text", () => {
  const order = { id: "SN1", userEmail: "a@b.com", total: 10, payment: "UPI", items: [{ name: "<img src=x onerror=alert(1)>", qty: 1, price: 10 }], status: "Shipped" };
  assert.ok(!templates.orderPlaced(order).html.includes("<img"));
  const reset = templates.passwordReset({ email: "a@b.com", name: '"><script>', link: "https://x.com/?a=1&b=2", minutes: 30 });
  assert.ok(!reset.html.includes("<script>"));
});

test("forgot password: same answer for known and unknown emails, link emailed", async () => {
  const { app, rz } = await setup();
  const known = await app.call("POST", "/api/auth/forgot", { body: { email: "RAHUL@test.com" } });
  const unknown = await app.call("POST", "/api/auth/forgot", { body: { email: "ghost@test.com" } });
  assert.equal(known.status, 200);
  assert.deepEqual(known.json, unknown.json);
  await app.mailer.idle();
  assert.equal(rz.calls.length, 1);
  assert.match(rz.calls[0].body.text, /https:\/\/shop\.example\.com\/reset-password\?token=[0-9a-f]{64}&email=rahul%40test\.com/);
  assert.equal((await app.call("POST", "/api/auth/forgot", { body: { email: "nope" } })).status, 400);
  await app.close();
});

const tokenFrom = (rz) => rz.calls.at(-1).body.text.match(/token=([0-9a-f]{64})/)[1];

test("reset: works once, stores only a hash, changes the password", async () => {
  const { app, rz } = await setup();
  await app.call("POST", "/api/auth/forgot", { body: { email: "rahul@test.com" } });
  await app.mailer.idle();
  const token = tokenFrom(rz);
  assert.ok(!JSON.stringify(app.db.data.users).includes(token));

  assert.equal((await app.call("POST", "/api/auth/reset", { body: { email: "rahul@test.com", token, password: "short" } })).status, 400);
  assert.equal((await app.call("POST", "/api/auth/reset", { body: { email: "rahul@test.com", token: "0".repeat(64), password: "newpassword1" } })).status, 400);
  assert.equal((await app.call("POST", "/api/auth/reset", { body: { email: "ghost@test.com", token, password: "newpassword1" } })).status, 400);

  assert.equal((await app.call("POST", "/api/auth/reset", { body: { email: "rahul@test.com", token, password: "newpassword1" } })).status, 200);
  assert.equal((await app.call("POST", "/api/auth/reset", { body: { email: "rahul@test.com", token, password: "another-pass1" } })).status, 400); // single use
  assert.equal((await app.call("POST", "/api/auth/login", { body: { email: "rahul@test.com", password: "password1" } })).status, 401);
  assert.equal((await app.call("POST", "/api/auth/login", { body: { email: "rahul@test.com", password: "newpassword1" } })).status, 200);
  await app.close();
});

test("reset link expires after 30 minutes", async () => {
  const { app, rz } = await setup();
  await app.call("POST", "/api/auth/forgot", { body: { email: "rahul@test.com" } });
  await app.mailer.idle();
  const token = tokenFrom(rz);
  app.db.data.users.find((u) => u.email === "rahul@test.com").reset.expires = Date.now() - 1000;
  assert.equal((await app.call("POST", "/api/auth/reset", { body: { email: "rahul@test.com", token, password: "newpassword1" } })).status, 400);
  await app.close();
});

test("a reset logs out older sessions but not new ones", async () => {
  const { app, rz } = await setup();
  const config = app.config;
  const user = app.db.data.users.find((u) => u.email === "rahul@test.com");
  const old = signToken({ sub: user.id, role: "user" }, config.jwtSecret, 3600, Date.now() - 60_000);
  assert.equal((await app.call("GET", "/api/auth/me", { token: old })).status, 200);
  await app.call("POST", "/api/auth/forgot", { body: { email: "rahul@test.com" } });
  await app.mailer.idle();
  await app.call("POST", "/api/auth/reset", { body: { email: "rahul@test.com", token: tokenFrom(rz), password: "newpassword1" } });
  assert.equal((await app.call("GET", "/api/auth/me", { token: old })).status, 401);
  const fresh = (await app.call("POST", "/api/auth/login", { body: { email: "rahul@test.com", password: "newpassword1" } })).json.token;
  assert.equal((await app.call("GET", "/api/auth/me", { token: fresh })).status, 200);
  await app.close();
});

test("forgot password is rate limited", async () => {
  const { app } = await setup();
  let last;
  for (let i = 0; i < 6; i++) last = await app.call("POST", "/api/auth/forgot", { body: { email: "rahul@test.com" } });
  assert.equal(last.status, 429);
  await app.close();
});
