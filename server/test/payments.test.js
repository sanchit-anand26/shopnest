import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { address, startApp } from "./helpers.js";

const ENV = { RAZORPAY_KEY_ID: "rzp_test_key", RAZORPAY_KEY_SECRET: "topsecret", RAZORPAY_WEBHOOK_SECRET: "hooksecret", CORS_ORIGINS: "http://localhost:5173" };
const sign = (secret, data) => createHmac("sha256", secret).update(data).digest("hex");

// A fake Razorpay: records calls, can be told to fail refunds.
function fakeRazorpay({ failRefund = false } = {}) {
  const calls = [];
  let n = 0;
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method, auth: init.headers.Authorization, body: init.body ? JSON.parse(init.body) : null });
    const json = (status, body) => ({ ok: status < 400, status, json: async () => body });
    if (url.endsWith("/orders")) return json(200, { id: `order_T${++n}` });
    if (url.includes("/refund")) return failRefund ? json(500, { error: { description: "boom" } }) : json(200, { id: "rfnd_1" });
    return json(404, {});
  };
  return { fetchImpl, calls };
}

async function setup(opts, env = ENV) {
  const rz = fakeRazorpay(opts);
  const app = await startApp(env, { fetchImpl: rz.fetchImpl });
  const login = (await app.call("POST", "/api/auth/login", { body: { email: "admin@shopnest.com", password: "admin123" } })).json;
  const signup = (await app.call("POST", "/api/auth/signup", { body: { name: "Rahul", email: "r@test.com", password: "password1" } })).json;
  const order = async (body = {}) =>
    (await app.call("POST", "/api/orders", { token: signup.token, body: { items: [{ id: 4, qty: 1 }], address, payment: "UPI", ...body } }));
  return { app, rz, admin: login.token, user: signup.token, order };
}
const stock = async (app, id) => (await app.call("GET", `/api/products/${id}`)).json.product.stock;

test("gateway is disabled without keys and orders stay demo", async () => {
  const app = await startApp();
  assert.deepEqual((await app.call("GET", "/api/payments/config")).json, { enabled: false, keyId: null });
  const u = (await app.call("POST", "/api/auth/signup", { body: { name: "Rahul", email: "r@test.com", password: "password1" } })).json.token;
  const o = (await app.call("POST", "/api/orders", { token: u, body: { items: [{ id: 4, qty: 1 }], address, payment: "UPI" } })).json.order;
  assert.equal(o.paymentStatus, "Demo");
  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay`, { token: u, body: {} })).status, 503);
  await app.close();
});

test("config exposes only the public key id", async () => {
  const { app } = await setup();
  const r = (await app.call("GET", "/api/payments/config")).json;
  assert.deepEqual(r, { enabled: true, keyId: "rzp_test_key" });
  assert.ok(!JSON.stringify(r).includes("topsecret"));
  await app.close();
});

test("online order is Pending; pay creates a gateway order once with the right amount", async () => {
  const { app, rz, user, order } = await setup();
  const o = (await order()).json.order;
  assert.equal(o.paymentStatus, "Pending");
  const p1 = await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} });
  const p2 = await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} });
  assert.equal(p1.json.amount, o.total * 100);
  assert.equal(p1.json.razorpayOrderId, p2.json.razorpayOrderId);
  assert.equal(rz.calls.filter((c) => c.url.endsWith("/orders")).length, 1);
  assert.equal(rz.calls[0].body.receipt, o.id);
  assert.equal(rz.calls[0].auth, "Basic " + Buffer.from("rzp_test_key:topsecret").toString("base64"));
  assert.ok(!JSON.stringify(p1.json).includes("topsecret"));
  await app.close();
});

test("COD orders skip the gateway", async () => {
  const { app, user, order } = await setup();
  const o = (await order({ payment: "Cash on Delivery" })).json.order;
  assert.equal(o.paymentStatus, "COD");
  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} })).status, 409);
  await app.close();
});

test("verify: bad signature, wrong order id and other users are rejected; good signature marks Paid", async () => {
  const { app, user, order } = await setup();
  const o = (await order()).json.order;
  const { razorpayOrderId } = (await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} })).json;
  const good = { razorpay_order_id: razorpayOrderId, razorpay_payment_id: "pay_1", razorpay_signature: sign("topsecret", `${razorpayOrderId}|pay_1`) };

  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay/verify`, { token: user, body: { ...good, razorpay_signature: "0".repeat(64) } })).status, 400);
  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay/verify`, { token: user, body: { ...good, razorpay_order_id: "order_OTHER" } })).status, 400);
  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay/verify`, { token: user, body: { ...good, razorpay_signature: sign("wrongsecret", `${razorpayOrderId}|pay_1`) } })).status, 400);
  const mallory = (await app.call("POST", "/api/auth/signup", { body: { name: "Mallory", email: "m@test.com", password: "password1" } })).json.token;
  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay/verify`, { token: mallory, body: good })).status, 404);

  const ok = await app.call("POST", `/api/orders/${o.id}/pay/verify`, { token: user, body: good });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.order.paymentStatus, "Paid");
  assert.equal(ok.json.order.razorpayPaymentId, "pay_1");
  // Replaying is harmless, and a paid order cannot start another payment.
  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay/verify`, { token: user, body: good })).status, 200);
  assert.equal((await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} })).status, 409);
  await app.close();
});

test("webhook needs a valid signature and marks the order Paid", async () => {
  const { app, user, order } = await setup();
  const o = (await order()).json.order;
  const { razorpayOrderId } = (await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} })).json;
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_W1", order_id: razorpayOrderId, status: "captured" } } } });

  const post = (sig) => fetch(`http://127.0.0.1:${new URL(app.base).port}/api/payments/razorpay/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "X-Razorpay-Signature": sig }, body });
  assert.equal((await post("bad")).status, 400);
  assert.equal((await post(sign("hooksecret", body))).status, 200);
  const mine = (await app.call("GET", "/api/orders", { token: user })).json.orders.find((x) => x.id === o.id);
  assert.equal(mine.paymentStatus, "Paid");
  assert.equal(mine.razorpayPaymentId, "pay_W1");
  await app.close();
});

test("unpaid online orders expire and release stock", async () => {
  const { app, user, order } = await setup();
  const before = await stock(app, 4);
  const o = (await order()).json.order;
  assert.equal(await stock(app, 4), before - 1);
  app.db.data.orders.find((x) => x.id === o.id).date = new Date(Date.now() - 31 * 60_000).toISOString();
  const list = (await app.call("GET", "/api/orders", { token: user })).json.orders;
  const mine = list.find((x) => x.id === o.id);
  assert.equal(mine.status, "Cancelled");
  assert.equal(mine.paymentStatus, "Expired");
  assert.equal(await stock(app, 4), before);
  await app.close();
});

test("cancelling a paid order refunds it; a failed refund is recorded, not fatal", async () => {
  for (const failRefund of [false, true]) {
    const { app, rz, user, order } = await setup({ failRefund });
    const o = (await order()).json.order;
    const { razorpayOrderId } = (await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} })).json;
    await app.call("POST", `/api/orders/${o.id}/pay/verify`, { token: user, body: { razorpay_order_id: razorpayOrderId, razorpay_payment_id: "pay_R", razorpay_signature: sign("topsecret", `${razorpayOrderId}|pay_R`) } });
    const c = await app.call("POST", `/api/orders/${o.id}/cancel`, { token: user, body: {} });
    assert.equal(c.status, 200);
    assert.equal(c.json.order.status, "Cancelled");
    assert.ok(rz.calls.some((x) => x.url.endsWith("/payments/pay_R/refund")));
    if (failRefund) { assert.equal(c.json.order.refund.status, "Failed"); assert.equal(c.json.order.paymentStatus, "Paid"); }
    else { assert.equal(c.json.order.paymentStatus, "Refunded"); assert.equal(c.json.order.refund.id, "rfnd_1"); }
    await app.close();
  }
});

test("a payment captured after the order expired is refunded", async () => {
  const { app, rz, user, order } = await setup();
  const o = (await order()).json.order;
  const { razorpayOrderId } = (await app.call("POST", `/api/orders/${o.id}/pay`, { token: user, body: {} })).json;
  app.db.data.orders.find((x) => x.id === o.id).date = new Date(Date.now() - 31 * 60_000).toISOString();
  await app.call("GET", "/api/orders", { token: user }); // triggers expiry
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_LATE", order_id: razorpayOrderId } } } });
  const res = await fetch(`http://127.0.0.1:${new URL(app.base).port}/api/payments/razorpay/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "X-Razorpay-Signature": sign("hooksecret", body) }, body });
  assert.equal(res.status, 200);
  assert.ok(rz.calls.some((x) => x.url.endsWith("/payments/pay_LATE/refund")));
  assert.equal(app.db.data.orders.find((x) => x.id === o.id).paymentStatus, "Refunded");
  await app.close();
});

test("delivery rules: unserviceable PIN, express, COD zone and COD limit", async () => {
  const { order, app } = await setup();
  assert.equal((await order({ address: { ...address, pin: "900001" } })).status, 400);
  assert.equal((await order({ address: { ...address, pin: "790001" }, delivery: "express" })).status, 400);
  assert.equal((await order({ address: { ...address, pin: "790001" }, payment: "Cash on Delivery" })).status, 400);
  const big = await order({ items: [{ id: 12, qty: 3 }], payment: "Cash on Delivery" }); // 3 x 3499 > 10,000
  assert.equal(big.status, 400);
  assert.match(big.json.error, /10,000/);
  const ok = await order({ address: { ...address, pin: "790001" } });
  assert.equal(ok.status, 201);
  assert.equal(ok.json.order.delivery.zone, "remote");
  assert.deepEqual([ok.json.order.delivery.minDays, ok.json.order.delivery.maxDays], [7, 10]);
  await app.close();
});

test("shipment tracking: admin only, validated, recorded in history", async () => {
  const { app, admin, user, order } = await setup();
  const o = (await order({ payment: "Cash on Delivery" })).json.order;
  assert.deepEqual(o.events.map((e) => e.status), ["Placed"]);
  const ship = (token, body) => app.call("PATCH", `/api/orders/${o.id}/shipment`, { token, body });
  assert.equal((await ship(user, { courier: "Delhivery", trackingId: "DL1234567" })).status, 403);
  assert.equal((await ship(admin, { courier: "Delhivery", trackingId: "DL1234567" })).status, 409); // still Placed
  await app.call("PATCH", `/api/orders/${o.id}/status`, { token: admin, body: { status: "Shipped" } });
  assert.equal((await ship(admin, { courier: "Pigeon Post", trackingId: "DL1234567" })).status, 400);
  assert.equal((await ship(admin, { courier: "Delhivery", trackingId: "a b" })).status, 400);
  const ok = await ship(admin, { courier: "Delhivery", trackingId: "dl1234567" });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.order.shipment.trackingId, "DL1234567");
  const events = ok.json.order.events;
  assert.deepEqual(events.map((e) => e.status), ["Placed", "Shipped", "Shipped"]);
  assert.match(events.at(-1).note, /Delhivery/);
  await app.close();
});
