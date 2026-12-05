import { stockOf } from "./stock.js";
import { brandOf } from "./brand.js";
import { formatPrice } from "./format.js";
import { deliveryInfo } from "./delivery.js";
import { isUsable } from "./coupons.js";
import { FREE_SHIPPING_MIN, SHIPPING_FEE } from "./pricing.js";
import { EXPRESS_FEE } from "./delivery.js";
import { RETURN_DAYS } from "./returns.js";

// A rule-based shopping assistant: no network and no API key, so it works offline.
// It understands product searches (budget, category, sorting), order tracking,
// coupons and the store policies. An LLM could replace answer() later via the server.

const STOPWORDS = new Set((
  "a an the i me my we you your is are was be to for of in on at by with and or any some show find get give want need " +
  "looking look search please can could would should have has do does it this that these those some something " +
  "under below over above less more than within upto up max maximum min minimum between from rs rupees rupee inr " +
  "best top good great nice cheap cheapest lowest expensive premium highest rated popular sasta saste " +
  "item items product products thing things option options one ones buy shop shopping suggest recommend gift"
).split(" "));

// Query word -> extra words that should match product text.
const SYNONYMS = {
  phone: ["headphones"], earphones: ["headphones"], earbuds: ["headphones"], headset: ["headphones"], audio: ["headphones"], music: ["headphones"],
  watch: ["band"], tracker: ["band"], fitness: ["band", "yoga"], charger: ["power", "bank"], battery: ["power", "bank"],
  tee: ["t-shirt", "shirt"], tshirt: ["t-shirt"], shirt: ["t-shirt"], jacket: ["jacket"], coat: ["jacket"], jeans: ["denim"],
  shoes: ["sneakers"], shoe: ["sneakers"], footwear: ["sneakers"], running: ["sneakers"],
  cup: ["mug"], coffee: ["mug"], light: ["lamp"], bulb: ["lamp"], study: ["lamp"],
  skin: ["serum", "face"], skincare: ["serum"], makeup: ["lipstick"], lips: ["lipstick"],
  cricket: ["bat"], exercise: ["yoga", "mat"], workout: ["yoga", "mat"], gym: ["yoga", "mat"], drink: ["bottle"], water: ["bottle"],
  read: ["atomic", "psychology"], reading: ["atomic", "psychology"], novel: ["atomic", "psychology"], finance: ["money"], habits: ["habit"],
};

const CATEGORY_WORDS = {
  Electronics: ["electronics", "electronic", "gadget", "gadgets"],
  Fashion: ["fashion", "clothes", "clothing", "apparel", "wear"],
  Home: ["home", "kitchen", "decor", "furniture"],
  Beauty: ["beauty", "cosmetics", "grooming"],
  Sports: ["sports", "sport"],
  Books: ["books", "book"],
};

const toNumber = (s) => {
  const m = String(s).replace(/,/g, "").match(/^(\d+(?:\.\d+)?)(k)?$/i);
  return m ? Math.round(Number(m[1]) * (m[2] ? 1000 : 1)) : null;
};
const NUM = "₹?\\s*(\\d[\\d,]*(?:\\.\\d+)?k?)";

// Pulls a price range, category and sort order out of free text.
export function parseQuery(text) {
  const t = String(text).toLowerCase();
  const out = { min: null, max: null, category: null, sort: null, words: [] };

  let m = t.match(new RegExp(`between\\s*${NUM}\\s*(?:and|to|-)\\s*${NUM}`));
  if (m) [out.min, out.max] = [toNumber(m[1]), toNumber(m[2])].sort((a, b) => a - b);
  if (!m) {
    m = t.match(new RegExp(`(?:under|below|less than|within|upto|up to|max(?:imum)?|budget of|<)\\s*${NUM}`));
    if (m) out.max = toNumber(m[1]);
    m = t.match(new RegExp(`(?:above|over|more than|at least|min(?:imum)?|>)\\s*${NUM}`));
    if (m) out.min = toNumber(m[1]);
  }

  for (const [cat, words] of Object.entries(CATEGORY_WORDS)) {
    if (words.some((w) => new RegExp(`\\b${w}\\b`).test(t))) out.category = cat;
  }

  if (/\b(cheapest|cheap|lowest price|low price|sasta|saste|budget)\b/.test(t)) out.sort = "price-asc";
  else if (/\b(expensive|premium|costliest|highest price)\b/.test(t)) out.sort = "price-desc";
  else if (/\b(best|top rated|highest rated|popular|top)\b/.test(t)) out.sort = "rating";

  const categoryWords = new Set(Object.values(CATEGORY_WORDS).flat());
  out.words = t
    .replace(/₹?\s*\d[\d,]*(?:\.\d+)?k?/g, " ")
    .split(/[^a-z0-9-]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w) && !categoryWords.has(w));
  return out;
}

// Whole-word match (plural allowed), so "mat" does not hit "matte" or "bat" hit "battery".
const hasWord = (text, w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:s|es)?([^a-z0-9]|$)`).test(text);

const haystack = (p) => ({
  name: p.name.toLowerCase(),
  rest: `${p.description} ${brandOf(p)} ${p.category}`.toLowerCase(),
});

// In-stock products matching the parsed query, best match first.
export function findProducts(products, q, limit = 4) {
  const expand = q.words.flatMap((w) => [w, ...(SYNONYMS[w] ?? [])]);
  const scored = products
    .filter((p) => stockOf(p) > 0)
    .filter((p) => (q.category ? p.category === q.category : true))
    .filter((p) => (q.max != null ? p.price <= q.max : true) && (q.min != null ? p.price >= q.min : true))
    .map((p) => {
      const h = haystack(p);
      let score = 0;
      for (const w of expand) {
        if (hasWord(h.name, w)) score += 3;
        else if (hasWord(h.rest, w)) score += 1;
      }
      return { p, score };
    })
    .filter((x) => q.words.length === 0 || x.score > 0);

  const by = {
    "price-asc": (a, b) => a.p.price - b.p.price,
    "price-desc": (a, b) => b.p.price - a.p.price,
    rating: (a, b) => b.p.rating - a.p.rating || b.score - a.score,
  }[q.sort] ?? ((a, b) => b.score - a.score || b.p.rating - a.p.rating);
  return scored.sort(by).slice(0, limit).map((x) => x.p);
}

const describe = (q) => {
  const bits = [];
  if (q.category) bits.push(`in ${q.category}`);
  if (q.min != null && q.max != null) bits.push(`between ${formatPrice(q.min)} and ${formatPrice(q.max)}`);
  else if (q.max != null) bits.push(`under ${formatPrice(q.max)}`);
  else if (q.min != null) bits.push(`above ${formatPrice(q.min)}`);
  return bits.join(" ");
};

export const SUGGESTIONS = ["Headphones under ₹3000", "Best rated books", "Any coupons?", "Track my order", "Return policy"];

const has = (t, re) => re.test(t);

function orderReply(t, text, { user, orders }) {
  const id = text.match(/\bSN[0-9A-Z]{6,10}\b/i)?.[0].toUpperCase();
  if (!user) return { text: "Please log in first and I can look up your orders.", actions: [{ label: "Log in", to: "/login" }] };
  const mine = orders.filter((o) => o.userEmail === user.email);
  if (mine.length === 0) return { text: "You have no orders yet.", actions: [{ label: "Start shopping", to: "/shop" }] };

  const o = id ? mine.find((x) => x.id === id) : [...mine].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  if (!o) return { text: `I could not find order ${id} on your account. Check the ID in My orders.`, actions: [{ label: "My orders", to: "/orders" }] };

  const info = deliveryInfo(o);
  const eta = info && !["Delivered", "Cancelled"].includes(o.status) ? ` ${info.label}: arrives ${info.estimate}.` : "";
  const items = o.items.map((i) => `${i.name} × ${i.qty}`).join(", ");
  return { text: `${id ? "" : "Your latest order is "}${o.id}: ${o.status}.${eta} Items: ${items}. Total ${formatPrice(o.total)}.`, actions: [{ label: "My orders", to: "/orders" }] };
}

// Returns { text, products?, actions? } for a user message.
export function answer(text, { products = [], orders = [], coupons = [], user = null } = {}) {
  const t = String(text).toLowerCase().trim();
  if (!t) return { text: "Ask me about products, orders, coupons or delivery." };

  if (has(t, /^(hi|hello|hey|namaste|hii+)\b/) && t.split(/\s+/).length <= 3)
    return { text: "Hi! I can find products by budget, track your orders and explain coupons or delivery. What are you looking for?" };
  if (has(t, /\bthank|thanks|thx\b/)) return { text: "Happy to help! Anything else?" };

  if (!has(t, /\bSN[0-9A-Z]{6,10}\b/i) && has(t, /\b(return|refund|exchange|replace)/))
    return { text: `You can return a delivered order within ${RETURN_DAYS} days. Open My orders and choose "Return items", then pick a reason. Once the store approves, the items go back into stock.`, actions: [{ label: "My orders", to: "/orders" }, { label: "Returns policy", to: "/returns" }] };
  if (!has(t, /\bSN[0-9A-Z]{6,10}\b/i) && has(t, /\bcancel/))
    return { text: "You can cancel an order from My orders while it is Placed or Confirmed.", actions: [{ label: "My orders", to: "/orders" }] };

  if (has(t, /\bSN[0-9A-Z]{6,10}\b/i) || (has(t, /\border/) && has(t, /\b(track|where|status|my|latest|last|recent)\b/)))
    return orderReply(t, text, { user, orders });

  if (has(t, /\b(shipping|delivery|deliver|ship|arrive|how long)\b/))
    return { text: `Standard delivery takes 3-7 days and costs ${formatPrice(SHIPPING_FEE)}, free on orders of ${formatPrice(FREE_SHIPPING_MIN)} and above. Express takes 1-2 days for a flat ${formatPrice(EXPRESS_FEE)}.`, actions: [{ label: "Shipping policy", to: "/shipping" }] };
  if (has(t, /\b(coupon|coupons|offer|offers|discount|promo|code|deal|deals)\b/)) {
    const live = coupons.filter((c) => isUsable(c));
    if (live.length === 0) return { text: "There are no active coupons right now." };
    return { text: "Active coupons:\n" + live.map((c) => `${c.code}: ${c.label} (min order ${formatPrice(c.min)})`).join("\n") + "\nApply one in your cart." , actions: [{ label: "Open cart", to: "/cart" }] };
  }
  if (has(t, /\b(payment|pay|cod|upi|card)\b/))
    return { text: "You can pay with Cash on Delivery, UPI or Card at checkout. This is a demo store, so no real payment is taken." };
  if (has(t, /\b(contact|support|human|agent|complaint)\b/))
    return { text: "You can reach the team from the contact page.", actions: [{ label: "Contact us", to: "/contact" }] };

  const q = parseQuery(text);
  const looksLikeSearch = q.words.length > 0 || q.category || q.min != null || q.max != null || q.sort || /\bgift\b/.test(t);
  if (!looksLikeSearch) return { text: "I did not quite get that. Try something like \"yoga mat under 1000\", \"best rated books\" or \"track my order\"." };

  const found = findProducts(products, q);
  const where = describe(q);
  if (found.length === 0) {
    return { text: `I could not find ${q.words.join(" ") || "products"}${where ? " " + where : ""} in stock. Try a higher budget or browse the shop.`, actions: [{ label: "Browse shop", to: "/shop" }] };
  }
  const lead = q.sort === "price-asc" ? "Cheapest" : q.sort === "rating" ? "Top rated" : q.sort === "price-desc" ? "Premium" : "Here are some";
  return { text: `${lead} matches${where ? " " + where : ""}:`, products: found };
}
