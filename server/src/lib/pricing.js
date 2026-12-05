// Server-side copy of the storefront pricing rules. The server never trusts
// prices or totals sent by the browser.
export const FREE_SHIPPING_MIN = 999;
export const SHIPPING_FEE = 49;
export const EXPRESS_FEE = 99;

export const isExpired = (c, now = new Date()) => !!c.expires && new Date(c.expires + "T23:59:59") < now;

export function discountFor(coupon, subtotal) {
  if (!coupon || subtotal < coupon.min) return 0;
  if (coupon.type === "percent") return Math.min(Math.round((subtotal * coupon.value) / 100), coupon.max ?? Infinity);
  if (coupon.type === "flat") return Math.min(coupon.value, subtotal);
  return 0;
}

// Returns { coupon } or { error }.
export function findUsableCoupon(coupons, code, subtotal) {
  const c = coupons.find((x) => x.code === String(code || "").trim().toUpperCase());
  if (!c || c.active === false) return { error: "That coupon code is not valid." };
  if (isExpired(c)) return { error: `${c.code} has expired.` };
  if (subtotal < c.min) return { error: `Add items worth ₹${c.min - subtotal} more to use ${c.code}.` };
  return { coupon: c };
}

export function calcOrderTotal(subtotal, coupon, deliveryId) {
  const discount = discountFor(coupon, subtotal);
  const freeShip = subtotal >= FREE_SHIPPING_MIN || coupon?.type === "shipping";
  const standard = subtotal === 0 || freeShip ? 0 : SHIPPING_FEE;
  const delivery = deliveryId === "express" ? EXPRESS_FEE : standard;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery };
}
