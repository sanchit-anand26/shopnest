import { api } from "./client.js";

const enc = encodeURIComponent;

export const authApi = {
  login: (email, password) => api("/api/auth/login", { method: "POST", body: { email, password } }),
  signup: (name, email, password) => api("/api/auth/signup", { method: "POST", body: { name, email, password } }),
  me: () => api("/api/auth/me"),
  forgot: (email) => api("/api/auth/forgot", { method: "POST", body: { email } }),
  reset: (email, token, password) => api("/api/auth/reset", { method: "POST", body: { email, token, password } }),
};

export const usersApi = { list: () => api("/api/users").then((r) => r.users) };

export const productsApi = {
  list: () => api("/api/products").then((r) => r.products),
  create: (data) => api("/api/products", { method: "POST", body: data }).then((r) => r.product),
  update: (id, data) => api(`/api/products/${id}`, { method: "PUT", body: data }).then((r) => r.product),
  remove: (id) => api(`/api/products/${id}`, { method: "DELETE" }),
};

// Only the fields the server accepts (it ignores or rejects the rest).
export const productPayload = (p) => ({
  name: p.name, category: p.category, price: p.price, oldPrice: p.oldPrice,
  stock: p.stock, brand: p.brand, emoji: p.emoji, description: p.description,
});

export const ordersApi = {
  list: () => api("/api/orders").then((r) => r.orders),
  // Prices and totals are decided by the server; only ids and quantities are sent.
  create: ({ items, address, payment, delivery, coupon }) =>
    api("/api/orders", {
      method: "POST",
      body: { items: items.map((i) => ({ id: i.id, qty: i.qty })), address, payment, delivery: delivery?.id ?? "standard", ...(coupon ? { coupon } : {}) },
    }).then((r) => r.order),
  cancel: (id) => api(`/api/orders/${enc(id)}/cancel`, { method: "POST", body: {} }).then((r) => r.order),
  setStatus: (id, status) => api(`/api/orders/${enc(id)}/status`, { method: "PATCH", body: { status } }).then((r) => r.order),
  requestReturn: (id, reason) => api(`/api/orders/${enc(id)}/return`, { method: "POST", body: { reason } }).then((r) => r.order),
  setShipment: (id, shipment) => api(`/api/orders/${enc(id)}/shipment`, { method: "PATCH", body: shipment }).then((r) => r.order),
  resolveReturn: (id, decision) => api(`/api/orders/${enc(id)}/return`, { method: "PATCH", body: { decision } }).then((r) => r.order),
};

export const paymentsApi = {
  config: () => api("/api/payments/config"),
  create: (orderId) => api(`/api/orders/${enc(orderId)}/pay`, { method: "POST", body: {} }),
  verify: (orderId, result) => api(`/api/orders/${enc(orderId)}/pay/verify`, { method: "POST", body: result }),
};

export const couponsApi = {
  listPublic: () => api("/api/coupons").then((r) => r.coupons),
  listAll: () => api("/api/coupons/all").then((r) => r.coupons),
  create: (data) => api("/api/coupons", { method: "POST", body: data }).then((r) => r.coupon),
  toggle: (code) => api(`/api/coupons/${enc(code)}/toggle`, { method: "PATCH", body: {} }).then((r) => r.coupon),
  remove: (code) => api(`/api/coupons/${enc(code)}`, { method: "DELETE" }),
};
