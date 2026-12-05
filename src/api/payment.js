import { attempt } from "./client.js";
import { paymentsApi } from "./services.js";

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

function loadCheckoutScript() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection."));
    document.body.appendChild(s);
  });
}

// Opens Razorpay's checkout window. Resolves with the payment result, rejects if the customer closes it.
function openRazorpay(options) {
  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay({ ...options, handler: resolve, modal: { ondismiss: () => reject(new Error("Payment cancelled.")) } });
    rzp.open();
  });
}

// Full payment flow for an unpaid order. Returns { ok } or { ok: false, error, cancelled? }.
// The browser only reports the result; the server verifies the signature before marking the order paid.
export async function payOrder(order, user) {
  const created = await attempt(() => paymentsApi.create(order.id));
  if (!created.ok) return created;
  const p = created.data;

  let result;
  try {
    await loadCheckoutScript();
    result = await openRazorpay({
      key: p.keyId,
      amount: p.amount,
      currency: p.currency,
      order_id: p.razorpayOrderId,
      name: "ShopNest",
      description: `Order ${order.id}`,
      prefill: { name: user?.name, email: user?.email },
      theme: { color: "#4f46e5" },
    });
  } catch (e) {
    return { ok: false, cancelled: true, error: e.message };
  }
  const verified = await attempt(() => paymentsApi.verify(order.id, result));
  return verified.ok ? { ok: true } : verified;
}
