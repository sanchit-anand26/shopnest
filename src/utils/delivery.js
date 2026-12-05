import { ZONES } from "./pincode.js";

export const EXPRESS_FEE = 99;
export const COD_LIMIT = 10000;

export const deliveryOptions = [
  { id: "standard", label: "Standard delivery", minDays: 3, maxDays: 7, note: "Free on orders of ₹999 and above" },
  { id: "express", label: "Express delivery", minDays: 1, maxDays: 2, note: `Flat ₹${EXPRESS_FEE}` },
];

// Standard uses the cart's normal shipping charge; express is a flat fee.
export const deliveryFee = (option, standardShipping) =>
  option.id === "express" ? EXPRESS_FEE : standardShipping;

const fmt = (d) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

// e.g. "Fri, 27 Nov – Tue, 1 Dec"
export function estimateRange(option, from = new Date()) {
  const add = (n) => {
    const d = new Date(from);
    d.setDate(d.getDate() + n);
    return d;
  };
  return `${fmt(add(option.minDays))} – ${fmt(add(option.maxDays))}`;
}

// Label and arrival estimate for a saved order. Orders placed through the API
// only store the delivery id, so the rest is rebuilt from the order date.
export function deliveryInfo(order) {
  const d = order.delivery;
  if (!d) return null;
  if (d.label && d.estimate) return { label: d.label, estimate: d.estimate };
  const option = deliveryOptions.find((o) => o.id === d.id);
  if (!option) return null;
  // API orders store the zone's day range; older ones fall back to the default range.
  const days = d.minDays != null ? { ...option, minDays: d.minDays, maxDays: d.maxDays } : option;
  return { label: option.label, estimate: estimateRange(days, new Date(order.date)) };
}

// Delivery options with the day ranges of a PIN zone. Express can be unavailable (remote areas).
export function optionsForZone(zone) {
  const z = ZONES[zone];
  return deliveryOptions.map((o) => {
    const days = z ? (o.id === "express" ? z.express : z.standard) : [o.minDays, o.maxDays];
    return days
      ? { ...o, minDays: days[0], maxDays: days[1], available: true }
      : { ...o, available: false, reason: "Not available for your PIN code" };
  });
}

// null when Cash on Delivery can be used, otherwise the reason it cannot.
export function codBlockReason(area, total) {
  if (area && area.serviceable && !area.cod) return "Not available for your PIN code";
  if (total > COD_LIMIT) return `Available up to ${"₹" + COD_LIMIT.toLocaleString("en-IN")}`;
  return null;
}
