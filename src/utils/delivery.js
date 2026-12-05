export const EXPRESS_FEE = 99;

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
