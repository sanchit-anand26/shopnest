import { HttpError } from "../lib/http.js";
import { rateLimit } from "../lib/rateLimit.js";
import { razorpayEnabled, razorpayRequest, verifyPaymentSignature, verifyWebhookSignature } from "../lib/razorpay.js";
import { addEvent, expirePendingPayments } from "../lib/orderState.js";
import { notifyOrder } from "../lib/notify.js";
import { requireAuth } from "./auth.js";

const markPaid = (ctx, order, paymentId) => {
  if (order.paymentStatus === "Paid") return;
  order.paymentStatus = "Paid";
  order.razorpayPaymentId = paymentId;
  order.paidAt = new Date().toISOString();
  addEvent(order, order.status, "Payment received");
  ctx.db.save();
  notifyOrder(ctx, "orderPlaced", order);
};

// Refunds a paid order in full. Never throws: a failed refund is recorded so staff can retry by hand.
export async function refundIfPaid(ctx, order) {
  if (order.paymentStatus !== "Paid" || !order.razorpayPaymentId || order.refund) return;
  try {
    const r = await razorpayRequest(ctx, "POST", `/payments/${encodeURIComponent(order.razorpayPaymentId)}/refund`, { notes: { order: order.id } });
    order.refund = { id: r.id, status: "Initiated", date: new Date().toISOString() };
    order.paymentStatus = "Refunded";
    notifyOrder(ctx, "refundInitiated", order);
  } catch {
    order.refund = { status: "Failed", date: new Date().toISOString() };
  }
  ctx.db.save();
}

export function paymentRoutes(router) {
  const payLimit = rateLimit({ windowMs: 60 * 1000, max: 20, name: "pay" });

  // Public: tells the storefront whether to offer online payment (the key id is safe to expose).
  router.get("/api/payments/config", (ctx) => ({
    enabled: razorpayEnabled(ctx.config),
    keyId: razorpayEnabled(ctx.config) ? ctx.config.razorpay.keyId : null,
  }));

  const ownOrder = (ctx) => {
    expirePendingPayments(ctx);
    const o = ctx.db.data.orders.find((x) => x.id === ctx.params.id);
    if (!o || (ctx.user.role !== "admin" && o.userId !== ctx.user.id)) throw new HttpError(404, "Order not found.");
    return o;
  };

  // Step 1: create (or reuse) the Razorpay order for an unpaid order.
  router.post("/api/orders/:id/pay", requireAuth, payLimit, async (ctx) => {
    if (!razorpayEnabled(ctx.config)) throw new HttpError(503, "Online payments are not enabled.");
    const o = ownOrder(ctx);
    if (o.paymentStatus === "Paid") throw new HttpError(409, "This order is already paid.");
    if (o.paymentStatus !== "Pending" || o.status === "Cancelled") throw new HttpError(409, "This order cannot be paid online.");
    if (!o.razorpayOrderId) {
      const r = await razorpayRequest(ctx, "POST", "/orders", { amount: o.total * 100, currency: "INR", receipt: o.id });
      if (!r.id) throw new HttpError(502, "The payment provider returned an invalid response.");
      o.razorpayOrderId = r.id;
      ctx.db.save();
    }
    return { keyId: ctx.config.razorpay.keyId, razorpayOrderId: o.razorpayOrderId, amount: o.total * 100, currency: "INR", orderId: o.id };
  });

  // Step 2: the browser reports the result; we verify the signature before trusting it.
  router.post("/api/orders/:id/pay/verify", requireAuth, payLimit, (ctx) => {
    if (!razorpayEnabled(ctx.config)) throw new HttpError(503, "Online payments are not enabled.");
    const o = ownOrder(ctx);
    const { razorpay_order_id: rzpOrder, razorpay_payment_id: rzpPayment, razorpay_signature: sig } = ctx.body;
    if (o.paymentStatus === "Paid") return { order: o };
    if (!o.razorpayOrderId || rzpOrder !== o.razorpayOrderId || typeof rzpPayment !== "string" || !rzpPayment) throw new HttpError(400, "Payment details do not match this order.");
    if (!verifyPaymentSignature(rzpOrder, rzpPayment, sig, ctx.config.razorpay.keySecret)) throw new HttpError(400, "Payment verification failed.");
    if (o.status === "Cancelled") throw new HttpError(409, "This order was cancelled. If money was taken it will be refunded.");
    markPaid(ctx, o, rzpPayment);
    return { order: o };
  });

  // Razorpay calls this even if the customer closes the tab after paying.
  router.post("/api/payments/razorpay/webhook", async (ctx) => {
    const secret = ctx.config.razorpay.webhookSecret;
    if (!secret) throw new HttpError(503, "Webhook is not configured.");
    if (!verifyWebhookSignature(ctx.req.rawBody ?? "", ctx.req.headers["x-razorpay-signature"], secret)) throw new HttpError(400, "Invalid signature.");
    const payment = ctx.body?.payload?.payment?.entity;
    if (["payment.captured", "order.paid"].includes(ctx.body?.event) && payment?.order_id) {
      const o = ctx.db.data.orders.find((x) => x.razorpayOrderId === payment.order_id);
      if (o && o.status !== "Cancelled") markPaid(ctx, o, payment.id);
      // Paid after the order was cancelled or expired: take the money back.
      else if (o && o.paymentStatus !== "Refunded" && !o.razorpayPaymentId) {
        o.paymentStatus = "Paid";
        o.razorpayPaymentId = payment.id;
        await refundIfPaid(ctx, o);
      }
    }
    return { ok: true };
  });
}
