import { createHmac, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http.js";

export const razorpayEnabled = (config) => Boolean(config.razorpay.keyId && config.razorpay.keySecret);

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};

// Checkout signature: HMAC-SHA256 of "<razorpay_order_id>|<razorpay_payment_id>" with the key secret.
export const verifyPaymentSignature = (orderId, paymentId, signature, secret) =>
  typeof signature === "string" && safeEqual(createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex"), signature);

// Webhook signature: HMAC-SHA256 of the raw request body with the webhook secret.
export const verifyWebhookSignature = (rawBody, signature, secret) =>
  typeof signature === "string" && safeEqual(createHmac("sha256", secret).update(rawBody).digest("hex"), signature);

// Calls the Razorpay REST API. `fetchImpl` is injectable so tests never touch the network.
export async function razorpayRequest(ctx, method, path, body) {
  const { keyId, keySecret, baseUrl } = ctx.config.razorpay;
  let res;
  try {
    res = await ctx.fetch(`${baseUrl}${path}`, {
      method,
      headers: { Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"), "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new HttpError(502, "Could not reach the payment provider.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("Razorpay error", res.status, data?.error?.description); // never log credentials
    throw new HttpError(502, "The payment provider rejected the request.");
  }
  return data;
}
