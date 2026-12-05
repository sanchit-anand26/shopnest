export const RETURN_DAYS = 7;
export const RETURN_REASONS = ["Damaged or defective", "Wrong item received", "Not as described", "Size or fit issue", "No longer needed"];

export function returnDeadline(order) {
  const d = new Date(order.deliveredAt ?? order.date);
  d.setDate(d.getDate() + RETURN_DAYS);
  return d;
}
