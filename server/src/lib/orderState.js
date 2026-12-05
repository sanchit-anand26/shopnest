// Shared helpers for order stock, history and payment bookkeeping.
export const restock = (db, items) => {
  for (const i of items) {
    const p = db.data.products.find((x) => x.id === i.id);
    if (p) p.stock += i.qty;
  }
};

export const addEvent = (order, status, note) => {
  (order.events ??= []).push({ status, ...(note ? { note } : {}), date: new Date().toISOString() });
};

// Online-payment orders that stay unpaid past the deadline are cancelled and their stock is released.
export function expirePendingPayments(ctx) {
  const limit = Date.now() - ctx.config.paymentExpiryMinutes * 60_000;
  let changed = false;
  for (const o of ctx.db.data.orders) {
    if (o.paymentStatus === "Pending" && o.status !== "Cancelled" && new Date(o.date).getTime() < limit) {
      o.status = "Cancelled";
      o.paymentStatus = "Expired";
      restock(ctx.db, o.items);
      addEvent(o, "Cancelled", "Payment not completed in time");
      changed = true;
    }
  }
  if (changed) ctx.db.save();
}
