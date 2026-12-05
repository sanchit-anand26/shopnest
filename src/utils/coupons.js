import { coupons as defaults } from "../data/coupons.js";

export const findCoupon = (code, list = defaults) =>
  list.find((c) => c.code === String(code || "").trim().toUpperCase());

// A coupon is usable when switched on and not past its expiry date (inclusive).
export const isExpired = (c, now = new Date()) => !!c.expires && new Date(c.expires + "T23:59:59") < now;
export const isUsable = (c, now = new Date()) => c.active !== false && !isExpired(c, now);

export function discountFor(coupon, subtotal) {
  if (!coupon || subtotal < coupon.min) return 0;
  if (coupon.type === "percent") {
    return Math.min(Math.round((subtotal * coupon.value) / 100), coupon.max ?? Infinity);
  }
  if (coupon.type === "flat") return Math.min(coupon.value, subtotal);
  return 0;
}

// Returns { ok, coupon } or { ok: false, error }.
export function validateCoupon(code, subtotal, list = defaults) {
  const coupon = findCoupon(code, list);
  if (!coupon || coupon.active === false) return { ok: false, error: "That coupon code is not valid." };
  if (isExpired(coupon)) return { ok: false, error: `${coupon.code} has expired.` };
  if (subtotal < coupon.min) {
    return { ok: false, error: `Add items worth ₹${coupon.min - subtotal} more to use ${coupon.code}.` };
  }
  return { ok: true, coupon };
}
