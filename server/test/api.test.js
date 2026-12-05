import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { address, startApp } from "./helpers.js";

let app, call, admin, user;
before(async () => {
  app = await startApp({ CORS_ORIGINS: "http://localhost:5173" });
  call = app.call;
  admin = (await call("POST", "/api/auth/login", { body: { email: "admin@shopnest.com", password: "admin123" } })).json.token;
  const r = await call("POST", "/api/auth/signup", { body: { name: "Rahul", email: "Rahul@Test.com", password: "password1" } });
  assert.equal(r.status, 201);
  user = r.json.token;
});
after(() => app.close());

const stockOf = async (id) => (await call("GET", `/api/products/${id}`)).json.product.stock;

test("health, 404 and 405", async () => {
  assert.equal((await call("GET", "/api/health")).status, 200);
  assert.equal((await call("GET", "/api/nope")).status, 404);
  assert.equal((await call("DELETE", "/api/health")).status, 405);
});

test("security and CORS headers", async () => {
  const r = await call("GET", "/api/health", { headers: { Origin: "http://localhost:5173" } });
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("access-control-allow-origin"), "http://localhost:5173");
  const bad = await call("GET", "/api/health", { headers: { Origin: "http://evil.example" } });
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
});

test("signup validation and duplicates", async () => {
  assert.equal((await call("POST", "/api/auth/signup", { body: { name: "A", email: "x", password: "password1" } })).status, 400);
  assert.equal((await call("POST", "/api/auth/signup", { body: { name: "Bob", email: "bob@test.com", password: "short" } })).status, 400);
  assert.equal((await call("POST", "/api/auth/signup", { body: { name: "Rahul", email: "rahul@test.com", password: "password1" } })).status, 409);
});

test("signup cannot choose a role and never returns the hash", async () => {
  const r = await call("POST", "/api/auth/signup", { body: { name: "Eve", email: "eve@test.com", password: "password1", role: "admin" } });
  assert.equal(r.json.user.role, "user");
  assert.ok(!JSON.stringify(r.json).includes("passwordHash"));
});

test("login works, wrong password and unknown email look the same", async () => {
  const ok = await call("POST", "/api/auth/login", { body: { email: "rahul@test.com", password: "password1" } });
  assert.equal(ok.status, 200);
  const a = await call("POST", "/api/auth/login", { body: { email: "rahul@test.com", password: "nope" } });
  const b = await call("POST", "/api/auth/login", { body: { email: "ghost@test.com", password: "nope" } });
  assert.equal(a.status, 401);
  assert.deepEqual(a.json, b.json);
});

test("/me needs a valid token", async () => {
  assert.equal((await call("GET", "/api/auth/me")).status, 401);
  assert.equal((await call("GET", "/api/auth/me", { token: "a.b.c" })).status, 401);
  assert.equal((await call("GET", "/api/auth/me", { token: user })).json.user.email, "rahul@test.com");
});

test("malformed and oversized bodies are rejected", async () => {
  assert.equal((await call("POST", "/api/auth/login", { body: "{not json" })).status, 400);
  assert.equal((await call("POST", "/api/auth/login", { body: "null" })).status, 400);
  assert.equal((await call("POST", "/api/auth/login", { body: JSON.stringify({ email: "a", password: "x".repeat(1_100_000) }) })).status, 413);
});

test("products: public read, admin-only write", async () => {
  const list = await call("GET", "/api/products");
  assert.equal(list.json.products.length, 16);
  assert.equal((await call("GET", "/api/products?category=Books")).json.products.every((p) => p.category === "Books"), true);
  assert.equal((await call("GET", "/api/products/9999")).status, 404);
  const body = { name: "Desk Lamp", category: "Home", price: 799, stock: 5, description: "Bright" };
  assert.equal((await call("POST", "/api/products", { body })).status, 401);
  assert.equal((await call("POST", "/api/products", { token: user, body })).status, 403);
  const made = await call("POST", "/api/products", { token: admin, body });
  assert.equal(made.status, 201);
  const id = made.json.product.id;
  const upd = await call("PUT", `/api/products/${id}`, { token: admin, body: { price: 699 } });
  assert.equal(upd.json.product.price, 699);
  assert.equal((await call("DELETE", `/api/products/${id}`, { token: admin })).status, 200);
  assert.equal((await call("GET", `/api/products/${id}`)).status, 404);
});

test("coupons list is public", async () => {
  assert.equal((await call("GET", "/api/coupons")).json.coupons.length, 4);
});

test("orders require login and valid input", async () => {
  const order = { items: [{ id: 4, qty: 1 }], address, payment: "UPI" };
  assert.equal((await call("POST", "/api/orders", { body: order })).status, 401);
  assert.equal((await call("POST", "/api/orders", { token: user, body: { ...order, items: [] } })).status, 400);
  assert.equal((await call("POST", "/api/orders", { token: user, body: { ...order, items: [{ id: 4, qty: -1 }] } })).status, 400);
  assert.equal((await call("POST", "/api/orders", { token: user, body: { ...order, address: { ...address, pin: "1" } } })).status, 400);
  assert.equal((await call("POST", "/api/orders", { token: user, body: { ...order, payment: "Bitcoin" } })).status, 400);
});

test("server computes the total from DB prices and ignores client prices", async () => {
  const before = await stockOf(4);
  const price = (await call("GET", "/api/products/4")).json.product.price;
  const r = await call("POST", "/api/orders", { token: user, body: { items: [{ id: 4, qty: 2, price: 1, total: 1 }], address, payment: "Card", total: 1 } });
  assert.equal(r.status, 201);
  assert.equal(r.json.order.items[0].price, price);
  assert.equal(r.json.order.total, calcExpected(price * 2));
  assert.equal(await stockOf(4), before - 2);
});
const calcExpected = (subtotal) => subtotal + (subtotal >= 999 ? 0 : 49);

test("coupon applied server-side; invalid coupon rejected", async () => {
  const price = (await call("GET", "/api/products/1")).json.product.price; // 2499
  const bad = await call("POST", "/api/orders", { token: user, body: { items: [{ id: 1, qty: 1 }], address, payment: "UPI", coupon: "NOPE" } });
  assert.equal(bad.status, 400);
  const ok = await call("POST", "/api/orders", { token: user, body: { items: [{ id: 1, qty: 1 }], address, payment: "UPI", coupon: "save100" } });
  assert.equal(ok.json.order.discount, 100);
  assert.equal(ok.json.order.total, price - 100);
});

test("cannot oversell; stock is untouched on failure", async () => {
  const p = (await call("POST", "/api/products", { token: admin, body: { name: "Rare", category: "Home", price: 100, stock: 2, description: "d" } })).json.product;
  const r = await call("POST", "/api/orders", { token: user, body: { items: [{ id: p.id, qty: 3 }], address, payment: "UPI" } });
  assert.equal(r.status, 409);
  assert.equal(await stockOf(p.id), 2);
});

test("concurrent orders cannot oversell the last items", async () => {
  const p = (await call("POST", "/api/products", { token: admin, body: { name: "Last", category: "Home", price: 100, stock: 3, description: "d" } })).json.product;
  const place = () => call("POST", "/api/orders", { token: user, body: { items: [{ id: p.id, qty: 2 }], address, payment: "UPI" } });
  const results = await Promise.all([place(), place(), place()]);
  assert.equal(results.filter((r) => r.status === 201).length, 1);
  assert.equal(await stockOf(p.id), 1);
});

test("order visibility: owner and admin only", async () => {
  const mine = (await call("GET", "/api/orders", { token: user })).json.orders;
  assert.ok(mine.length >= 2);
  const other = (await call("POST", "/api/auth/signup", { body: { name: "Mallory", email: "m@test.com", password: "password1" } })).json.token;
  assert.equal((await call("GET", "/api/orders", { token: other })).json.orders.length, 0);
  assert.equal((await call("GET", `/api/orders/${mine[0].id}`, { token: other })).status, 404);
  assert.equal((await call("GET", `/api/orders/${mine[0].id}`, { token: admin })).status, 200);
});

test("cancel restocks once; status changes are admin-only", async () => {
  const placed = (await call("POST", "/api/orders", { token: user, body: { items: [{ id: 5, qty: 2 }], address, payment: "UPI" } })).json.order;
  const after = await stockOf(5);
  assert.equal((await call("PATCH", `/api/orders/${placed.id}/status`, { token: user, body: { status: "Delivered" } })).status, 403);
  assert.equal((await call("POST", `/api/orders/${placed.id}/cancel`, { token: user })).status, 200);
  assert.equal(await stockOf(5), after + 2);
  assert.equal((await call("POST", `/api/orders/${placed.id}/cancel`, { token: user })).status, 409);
  assert.equal(await stockOf(5), after + 2);
});

test("admin status flow keeps stock in sync", async () => {
  const placed = (await call("POST", "/api/orders", { token: user, body: { items: [{ id: 6, qty: 1 }], address, payment: "UPI" } })).json.order;
  const s0 = await stockOf(6);
  assert.equal((await call("PATCH", `/api/orders/${placed.id}/status`, { token: admin, body: { status: "Bogus" } })).status, 400);
  await call("PATCH", `/api/orders/${placed.id}/status`, { token: admin, body: { status: "Cancelled" } });
  assert.equal(await stockOf(6), s0 + 1);
  await call("PATCH", `/api/orders/${placed.id}/status`, { token: admin, body: { status: "Packed" } });
  assert.equal(await stockOf(6), s0);
  const d = await call("PATCH", `/api/orders/${placed.id}/status`, { token: admin, body: { status: "Delivered" } });
  assert.ok(d.json.order.deliveredAt);
});

test("admin users list hides hashes and needs admin", async () => {
  assert.equal((await call("GET", "/api/users", { token: user })).status, 403);
  const r = await call("GET", "/api/users", { token: admin });
  assert.ok(r.json.users.length >= 2);
  assert.ok(!JSON.stringify(r.json).includes("passwordHash"));
});

test("coupon admin: create, validate, toggle, delete", async () => {
  const body = { code: "mega20", type: "percent", value: 20, max: 400, min: 500 };
  assert.equal((await call("POST", "/api/coupons", { token: user, body })).status, 403);
  assert.equal((await call("POST", "/api/coupons", { token: admin, body: { ...body, value: 150 } })).status, 400);
  assert.equal((await call("POST", "/api/coupons", { token: admin, body: { ...body, code: "a b" } })).status, 400);
  const made = await call("POST", "/api/coupons", { token: admin, body });
  assert.equal(made.status, 201);
  assert.equal(made.json.coupon.code, "MEGA20");
  assert.equal(made.json.coupon.label, "20% off, up to ₹400");
  assert.equal((await call("POST", "/api/coupons", { token: admin, body })).status, 409);
  assert.ok((await call("GET", "/api/coupons")).json.coupons.some((c) => c.code === "MEGA20"));
  const order = { items: [{ id: 1, qty: 1 }], address, payment: "UPI", coupon: "MEGA20" };
  const used = await call("POST", "/api/orders", { token: user, body: order });
  assert.equal(used.json.order.discount, 400);
  await call("PATCH", "/api/coupons/MEGA20/toggle", { token: admin });
  assert.ok(!(await call("GET", "/api/coupons")).json.coupons.some((c) => c.code === "MEGA20"));
  assert.equal((await call("POST", "/api/orders", { token: user, body: order })).status, 400);
  assert.equal((await call("DELETE", "/api/coupons/MEGA20", { token: admin })).status, 200);
  assert.equal((await call("DELETE", "/api/coupons/MEGA20", { token: admin })).status, 404);
});

test("returns: window, one request, admin approval restocks", async () => {
  const placed = (await call("POST", "/api/orders", { token: user, body: { items: [{ id: 7, qty: 1 }], address, payment: "UPI" } })).json.order;
  const ret = (reason) => call("POST", `/api/orders/${placed.id}/return`, { token: user, body: { reason } });
  assert.equal((await ret("Damaged or defective")).status, 409); // not delivered yet
  await call("PATCH", `/api/orders/${placed.id}/status`, { token: admin, body: { status: "Delivered" } });
  assert.equal((await ret("because")).status, 400);
  assert.equal((await ret("Wrong item received")).status, 200);
  assert.equal((await ret("Wrong item received")).status, 409);
  const s0 = await stockOf(7);
  assert.equal((await call("PATCH", `/api/orders/${placed.id}/return`, { token: user, body: { decision: "Approved" } })).status, 403);
  assert.equal((await call("PATCH", `/api/orders/${placed.id}/return`, { token: admin, body: { decision: "Maybe" } })).status, 400);
  const ok = await call("PATCH", `/api/orders/${placed.id}/return`, { token: admin, body: { decision: "Approved" } });
  assert.equal(ok.json.order.returnRequest.status, "Approved");
  assert.equal(await stockOf(7), s0 + 1);
  assert.equal((await call("PATCH", `/api/orders/${placed.id}/return`, { token: admin, body: { decision: "Approved" } })).status, 409);
});

test("return window closes after 7 days", async () => {
  const placed = (await call("POST", "/api/orders", { token: user, body: { items: [{ id: 2, qty: 1 }], address, payment: "UPI" } })).json.order;
  await call("PATCH", `/api/orders/${placed.id}/status`, { token: admin, body: { status: "Delivered" } });
  const o = app.db.data.orders.find((x) => x.id === placed.id);
  o.deliveredAt = new Date(Date.now() - 8 * 864e5).toISOString();
  const r = await call("POST", `/api/orders/${placed.id}/return`, { token: user, body: { reason: "Wrong item received" } });
  assert.equal(r.status, 409);
  assert.match(r.json.error, /window/);
});
