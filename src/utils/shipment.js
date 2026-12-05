export const COURIERS = ["Delhivery", "Blue Dart", "DTDC", "India Post", "Ecom Express", "Xpressbees"];

export const validTrackingId = (id) => /^[A-Za-z0-9-]{6,30}$/.test(String(id ?? "").trim());

// Appends a history event to an order (returns a new order object).
export const withEvent = (order, status, note) => ({
  ...order,
  events: [...(order.events ?? []), { status, ...(note ? { note } : {}), date: new Date().toISOString() }],
});

// History shown to the customer, newest first. Orders without saved events get one built from their date.
export function trackingEvents(order) {
  const events = order.events?.length ? order.events : [{ status: order.status, date: order.date }];
  return [...events].reverse();
}

export const paymentLabel = (o) =>
  ({
    Paid: "Paid ✓",
    Pending: "Awaiting payment",
    COD: "Pay on delivery",
    Demo: "Demo (no real charge)",
    Refunded: "Refunded",
    Expired: "Payment expired",
    Cancelled: "Cancelled",
  }[o.paymentStatus] ?? null);
