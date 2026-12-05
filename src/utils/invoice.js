const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

// Pure: works out the invoice lines from a saved order.
export function invoiceTotals(order) {
  const subtotal = order.items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = order.discount || 0;
  const shipping = Math.max(0, order.total - (subtotal - discount));
  return { subtotal, discount, shipping, total: order.total };
}

export function buildInvoiceHtml(order) {
  const t = invoiceTotals(order);
  const a = order.address;
  const rows = order.items
    .map((i) => `<tr><td>${esc(i.name)}</td><td class="r">${i.qty}</td><td class="r">${inr(i.price)}</td><td class="r">${inr(i.price * i.qty)}</td></tr>`)
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${esc(order.id)}</title>
<style>body{font-family:Arial,sans-serif;max-width:720px;margin:32px auto;padding:0 16px;color:#1e293b}
h1{color:#4f46e5;margin:0}table{width:100%;border-collapse:collapse;margin-top:20px}
th,td{padding:8px;border-bottom:1px solid #e2e8f0;text-align:left}.r{text-align:right}
.tot td{border:0}.grand td{font-weight:bold;font-size:18px;border-top:2px solid #1e293b}
.muted{color:#64748b;font-size:13px}</style></head><body>
<h1>ShopNest</h1><p class="muted">Tax invoice (demo store)</p>
<p><b>Invoice:</b> ${esc(order.id)}<br><b>Date:</b> ${esc(new Date(order.date).toLocaleDateString("en-IN"))}<br><b>Payment:</b> ${esc(order.payment || "-")}</p>
${a ? `<p><b>Bill to:</b><br>${esc(a.name)}<br>${esc(a.line)}, ${esc(a.city)} - ${esc(a.pin)}<br>Phone: ${esc(a.phone)}</p>` : `<p><b>Bill to:</b> ${esc(order.userEmail)}</p>`}
<table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody>
<tfoot><tr class="tot"><td colspan="3" class="r">Subtotal</td><td class="r">${inr(t.subtotal)}</td></tr>
${t.discount ? `<tr class="tot"><td colspan="3" class="r">Discount${order.coupon ? ` (${esc(order.coupon)})` : ""}</td><td class="r">-${inr(t.discount)}</td></tr>` : ""}
<tr class="tot"><td colspan="3" class="r">Delivery</td><td class="r">${t.shipping ? inr(t.shipping) : "Free"}</td></tr>
<tr class="grand"><td colspan="3" class="r">Total</td><td class="r">${inr(t.total)}</td></tr></tfoot></table>
<p class="muted">Thank you for shopping with ShopNest. This is a demo store; no real payment was processed.</p></body></html>`;
}

export function downloadInvoice(order) {
  const url = URL.createObjectURL(new Blob([buildInvoiceHtml(order)], { type: "text/html;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `invoice-${order.id}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
