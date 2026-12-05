export const RETURN_DAYS = 7;

export const returnReasons = ["Damaged or defective", "Wrong item received", "Not as described", "Size or fit issue", "No longer needed"];

// Returnable: delivered, within the return window, and no request filed yet.
export function returnDeadline(order) {
  const d = new Date(order.deliveredAt ?? order.date);
  d.setDate(d.getDate() + RETURN_DAYS);
  return d;
}

export const canReturn = (order, now = new Date()) =>
  order.status === "Delivered" && !order.returnRequest && now <= returnDeadline(order);
