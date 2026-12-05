const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

const wrap = (title, bodyHtml) => `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#1e293b;max-width:560px;margin:auto;padding:16px">
<h2 style="color:#4f46e5;margin:0 0 12px">ShopNest</h2><h3>${esc(title)}</h3>${bodyHtml}
<p style="color:#64748b;font-size:12px;margin-top:24px">This is an automated message from a demo store.</p></body></html>`;

const itemsTable = (o) =>
  `<table style="width:100%;border-collapse:collapse;font-size:14px">${o.items
    .map((i) => `<tr><td style="padding:4px 0">${esc(i.name)} × ${i.qty}</td><td style="text-align:right">${inr(i.price * i.qty)}</td></tr>`)
    .join("")}<tr><td style="padding-top:8px"><b>Total</b></td><td style="text-align:right;padding-top:8px"><b>${inr(o.total)}</b></td></tr></table>`;

const itemsText = (o) => o.items.map((i) => `- ${i.name} x ${i.qty}: ${inr(i.price * i.qty)}`).join("\n") + `\nTotal: ${inr(o.total)}`;

const make = (to, subject, title, html, text) => ({ to, subject, html: wrap(title, html), text: `${title}\n\n${text}` });

export const templates = {
  orderPlaced: (o) =>
    make(o.userEmail, `Order ${o.id} confirmed`, "Thanks for your order!",
      `<p>Order <b>${esc(o.id)}</b> has been placed${o.paymentStatus === "Paid" ? " and paid" : ""}.</p>${itemsTable(o)}<p>Payment: ${esc(o.payment)}</p>`,
      `Order ${o.id} has been placed${o.paymentStatus === "Paid" ? " and paid" : ""}.\n${itemsText(o)}\nPayment: ${o.payment}`),

  paymentReceived: (o) =>
    make(o.userEmail, `Payment received for order ${o.id}`, "Payment received",
      `<p>We received your payment of <b>${inr(o.total)}</b> for order <b>${esc(o.id)}</b>.</p>${itemsTable(o)}`,
      `We received your payment of ${inr(o.total)} for order ${o.id}.\n${itemsText(o)}`),

  statusUpdate: (o) => {
    const track = o.shipment ? ` Courier: ${o.shipment.courier}, tracking ID ${o.shipment.trackingId}.` : "";
    const lines = {
      Shipped: `Your order ${o.id} is on its way.${track}`,
      "Out for Delivery": `Your order ${o.id} is out for delivery today.${track}`,
      Delivered: `Your order ${o.id} was delivered. You can request a return within 7 days from My orders.`,
      Cancelled: `Your order ${o.id} was cancelled.${o.paymentStatus === "Paid" ? " A refund will be started." : ""}`,
    };
    const msg = lines[o.status] ?? `Your order ${o.id} is now ${o.status}.`;
    return make(o.userEmail, `Order ${o.id}: ${o.status}`, `Order ${o.status.toLowerCase()}`, `<p>${esc(msg)}</p>`, msg);
  },

  trackingAdded: (o) => {
    const msg = `Tracking for order ${o.id}: ${o.shipment.courier}, ID ${o.shipment.trackingId}.`;
    return make(o.userEmail, `Tracking details for order ${o.id}`, "Tracking added", `<p>${esc(msg)}</p>`, msg);
  },

  refundInitiated: (o) => {
    const msg = `A refund of ${inr(o.total)} for order ${o.id} has been started. It usually reaches your account in 5-7 working days.`;
    return make(o.userEmail, `Refund started for order ${o.id}`, "Refund started", `<p>${esc(msg)}</p>`, msg);
  },

  returnDecision: (o) => {
    const ok = o.returnRequest.status === "Approved";
    const msg = ok ? `Your return for order ${o.id} was approved.` : `Your return request for order ${o.id} was not approved.`;
    return make(o.userEmail, `Return ${o.returnRequest.status.toLowerCase()} for order ${o.id}`, `Return ${o.returnRequest.status.toLowerCase()}`, `<p>${esc(msg)}</p>`, msg);
  },

  passwordReset: ({ email, name, link, minutes }) =>
    make(email, "Reset your ShopNest password", "Reset your password",
      `<p>Hi ${esc(name)},</p><p>Use the button below to choose a new password. The link works once and expires in ${minutes} minutes.</p>
<p><a href="${esc(link)}" style="background:#4f46e5;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Choose a new password</a></p>
<p style="font-size:12px;color:#64748b">If you did not ask for this, you can ignore this email: your password stays the same.</p>`,
      `Hi ${name},\n\nChoose a new password (works once, expires in ${minutes} minutes):\n${link}\n\nIf you did not ask for this, ignore this email.`),
};
