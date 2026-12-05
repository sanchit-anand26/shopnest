import { randomBytes } from "node:crypto";
import { HttpError, created } from "../lib/http.js";
import { calcOrderTotal, findUsableCoupon } from "../lib/pricing.js";
import { checkAddress } from "../lib/validate.js";
import { rateLimit } from "../lib/rateLimit.js";
import { RETURN_REASONS, returnDeadline } from "../lib/returns.js";
import { requireAdmin, requireAuth } from "./auth.js";

export const STATUSES = ["Placed", "Confirmed", "Packed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
const PAYMENTS = ["Cash on Delivery", "UPI", "Card"];
const DELIVERY = ["standard", "express"];
const MAX_LINES = 50;
const MAX_QTY = 20;

const restock = (db, items) => {
  for (const i of items) {
    const p = db.data.products.find((x) => x.id === i.id);
    if (p) p.stock += i.qty;
  }
};

export function orderRoutes(router) {
  const placeLimit = rateLimit({ windowMs: 60 * 1000, max: 20, name: "order" });

  router.post("/api/orders", requireAuth, placeLimit, (ctx) => {
    const { items, address, payment, delivery = "standard", coupon: couponCode } = ctx.body;
    if (!Array.isArray(items) || items.length === 0 || items.length > MAX_LINES) throw new HttpError(400, "Your cart is empty.");
    const addrError = checkAddress(address);
    if (addrError) throw new HttpError(400, addrError);
    if (!PAYMENTS.includes(payment)) throw new HttpError(400, "Choose a valid payment method.");
    if (!DELIVERY.includes(delivery)) throw new HttpError(400, "Choose a valid delivery option.");

    // Merge duplicate lines and validate against live stock. Prices come from the DB.
    const wanted = new Map();
    for (const it of items) {
      if (!it || !Number.isInteger(it.id) || !Number.isInteger(it.qty) || it.qty < 1 || it.qty > MAX_QTY) throw new HttpError(400, "Invalid cart item.");
      wanted.set(it.id, (wanted.get(it.id) ?? 0) + it.qty);
    }
    const lines = [];
    for (const [id, qty] of wanted) {
      const p = ctx.db.data.products.find((x) => x.id === id);
      if (!p) throw new HttpError(400, "A product in your cart no longer exists.");
      if (qty > p.stock) throw new HttpError(409, p.stock === 0 ? `${p.name} is out of stock.` : `Only ${p.stock} of ${p.name} available.`);
      lines.push({ id, name: p.name, emoji: p.emoji, price: p.price, qty });
    }

    const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
    let coupon = null;
    if (couponCode) {
      const res = findUsableCoupon(ctx.db.data.coupons, couponCode, subtotal);
      if (res.error) throw new HttpError(400, res.error);
      coupon = res.coupon;
    }
    const totals = calcOrderTotal(subtotal, coupon, delivery);

    // Everything below is synchronous: stock check and decrement cannot interleave with another order.
    for (const l of lines) ctx.db.data.products.find((x) => x.id === l.id).stock -= l.qty;
    const { name, phone, line, city, pin } = address;
    const order = {
      id: "SN" + randomBytes(4).toString("hex").toUpperCase(),
      userId: ctx.user.id,
      userEmail: ctx.user.email,
      items: lines,
      coupon: coupon?.code ?? null,
      discount: totals.discount,
      delivery: { id: delivery, fee: totals.delivery },
      total: totals.total,
      address: { name: name.trim(), phone, line: line.trim(), city: city.trim(), pin },
      payment,
      status: "Placed",
      date: new Date().toISOString(),
    };
    ctx.db.data.orders.unshift(order);
    ctx.db.save();
    return created({ order });
  });

  router.get("/api/orders", requireAuth, (ctx) => ({
    orders: ctx.user.role === "admin" ? ctx.db.data.orders : ctx.db.data.orders.filter((o) => o.userId === ctx.user.id),
  }));

  const findOrder = (ctx) => {
    const o = ctx.db.data.orders.find((x) => x.id === ctx.params.id);
    // Same 404 for "not yours" so order ids can't be probed.
    if (!o || (ctx.user.role !== "admin" && o.userId !== ctx.user.id)) throw new HttpError(404, "Order not found.");
    return o;
  };

  router.get("/api/orders/:id", requireAuth, (ctx) => ({ order: findOrder(ctx) }));

  router.post("/api/orders/:id/cancel", requireAuth, (ctx) => {
    const o = findOrder(ctx);
    if (!["Placed", "Confirmed"].includes(o.status)) throw new HttpError(409, "This order can no longer be cancelled.");
    o.status = "Cancelled";
    restock(ctx.db, o.items);
    ctx.db.save();
    return { order: o };
  });

  router.post("/api/orders/:id/return", requireAuth, (ctx) => {
    const o = findOrder(ctx);
    if (o.status !== "Delivered") throw new HttpError(409, "Only delivered orders can be returned.");
    if (o.returnRequest) throw new HttpError(409, "A return was already requested for this order.");
    if (new Date() > returnDeadline(o)) throw new HttpError(409, "The return window for this order has closed.");
    if (!RETURN_REASONS.includes(ctx.body.reason)) throw new HttpError(400, "Choose a valid return reason.");
    o.returnRequest = { reason: ctx.body.reason, date: new Date().toISOString(), status: "Requested" };
    ctx.db.save();
    return { order: o };
  });

  router.patch("/api/orders/:id/return", requireAdmin, (ctx) => {
    const o = findOrder(ctx);
    const { decision } = ctx.body;
    if (!["Approved", "Rejected"].includes(decision)) throw new HttpError(400, "Decision must be Approved or Rejected.");
    if (o.returnRequest?.status !== "Requested") throw new HttpError(409, "There is no pending return for this order.");
    if (decision === "Approved") restock(ctx.db, o.items);
    o.returnRequest.status = decision;
    ctx.db.save();
    return { order: o };
  });

  router.patch("/api/orders/:id/status", requireAdmin, (ctx) => {
    const o = findOrder(ctx);
    const { status } = ctx.body;
    if (!STATUSES.includes(status)) throw new HttpError(400, "Invalid status.");
    if (status === "Cancelled" && o.status !== "Cancelled") restock(ctx.db, o.items);
    if (o.status === "Cancelled" && status !== "Cancelled") {
      // Un-cancelling needs the stock back; refuse if it has since sold out.
      const short = o.items.find((i) => (ctx.db.data.products.find((p) => p.id === i.id)?.stock ?? 0) < i.qty);
      if (short) throw new HttpError(409, `Not enough stock of ${short.name} to reinstate this order.`);
      for (const i of o.items) ctx.db.data.products.find((p) => p.id === i.id).stock -= i.qty;
    }
    o.status = status;
    if (status === "Delivered") o.deliveredAt = new Date().toISOString();
    ctx.db.save();
    return { order: o };
  });
}
