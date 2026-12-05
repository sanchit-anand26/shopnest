// Demo delivery zones based on PIN prefixes. This is NOT real courier data:
// swap checkPincode for your courier's serviceability API in production.
export const ZONES = {
  metro: { label: "Metro city", standard: [2, 4], express: [1, 2], cod: true, expressAvailable: true },
  regional: { label: "Regional", standard: [3, 7], express: [2, 3], cod: true, expressAvailable: true },
  remote: { label: "Remote area", standard: [7, 10], express: null, cod: false, expressAvailable: false },
};

const METRO_PREFIXES = ["110", "400", "560", "600", "700", "500", "411", "380", "122", "201"];
const REMOTE_PREFIXES = ["18", "19", "78", "79", "744"];

// Returns { valid: false, error } or { valid: true, serviceable, zone, ... }.
export function checkPincode(pin) {
  const p = String(pin ?? "").trim();
  if (!/^\d{6}$/.test(p) || p[0] === "0") return { valid: false, error: "Enter a valid 6-digit PIN code." };
  if (p[0] === "9") return { valid: true, pin: p, serviceable: false, error: "We do not deliver to this PIN code yet." };
  const zone = METRO_PREFIXES.some((x) => p.startsWith(x)) ? "metro" : REMOTE_PREFIXES.some((x) => p.startsWith(x)) ? "remote" : "regional";
  const z = ZONES[zone];
  return { valid: true, pin: p, serviceable: true, zone, label: z.label, standard: z.standard, express: z.express, expressAvailable: z.expressAvailable, cod: z.cod };
}
