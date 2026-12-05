import { HttpError } from "./http.js";

export const isEmail = (s) => typeof s === "string" && s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < 8) return "Password must be at least 8 characters.";
  if (pw.length > 128) return "Password is too long.";
  return null;
}

export function checkAddress(a) {
  if (!a || typeof a !== "object") return "Address is required.";
  const text = (v, min, max) => typeof v === "string" && v.trim().length >= min && v.trim().length <= max;
  if (!text(a.name, 2, 80)) return "Enter the recipient's name.";
  if (!/^\d{10}$/.test(a.phone)) return "Enter a valid 10-digit phone number.";
  if (!text(a.line, 5, 200)) return "Enter the street address.";
  if (!text(a.city, 2, 80)) return "Enter the city.";
  if (!/^\d{6}$/.test(a.pin)) return "Enter a valid 6-digit PIN code.";
  return null;
}

const str = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const num = (v) => typeof v === "number" && Number.isFinite(v);

// Validates and whitelists product fields. `partial` allows PUT with a subset.
export function cleanProduct(body, categories, partial = false) {
  const out = {};
  const bad = (m) => { throw new HttpError(400, m); };
  const has = (k) => body[k] !== undefined;
  const need = (k) => { if (!partial && !has(k)) bad(`${k} is required.`); return has(k); };

  if (need("name")) { if (!str(body.name, 120)) bad("Invalid name."); out.name = body.name.trim(); }
  if (need("category")) { if (!categories.includes(body.category)) bad("Invalid category."); out.category = body.category; }
  if (need("price")) { if (!num(body.price) || body.price <= 0) bad("Price must be a positive number."); out.price = Math.round(body.price); }
  if (has("oldPrice")) { if (!num(body.oldPrice) || body.oldPrice <= 0) bad("Invalid old price."); out.oldPrice = Math.round(body.oldPrice); }
  if (need("stock")) { if (!Number.isInteger(body.stock) || body.stock < 0) bad("Stock must be a whole number, 0 or more."); out.stock = body.stock; }
  if (need("description")) { if (!str(body.description, 1000)) bad("Invalid description."); out.description = body.description.trim(); }
  if (has("brand")) { if (!str(body.brand, 60)) bad("Invalid brand."); out.brand = body.brand.trim(); }
  if (has("emoji")) { if (!str(body.emoji, 8)) bad("Invalid emoji."); out.emoji = body.emoji; }
  if (!partial) { out.brand ??= "ShopNest"; out.emoji ??= "📦"; out.oldPrice ??= out.price; }
  return out;
}
