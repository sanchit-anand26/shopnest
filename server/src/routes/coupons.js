import { HttpError, created } from "../lib/http.js";
import { isExpired } from "../lib/pricing.js";
import { requireAdmin } from "./auth.js";

const TYPES = ["percent", "flat", "shipping"];

const labelFor = (c) => {
  if (c.type === "percent") return `${c.value}% off${c.max ? `, up to ₹${c.max}` : ""}`;
  if (c.type === "flat") return `Flat ₹${c.value} off`;
  return "Free delivery";
};

const posInt = (v) => Number.isInteger(v) && v > 0;

export function couponRoutes(router) {
  // Public list of coupons customers can currently use.
  router.get("/api/coupons", (ctx) => ({
    coupons: ctx.db.data.coupons.filter((c) => c.active !== false && !isExpired(c)),
  }));

  router.get("/api/coupons/all", requireAdmin, (ctx) => ({ coupons: ctx.db.data.coupons }));

  router.post("/api/coupons", requireAdmin, (ctx) => {
    const b = ctx.body;
    const code = String(b.code || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new HttpError(400, "Code must be 3-20 letters or digits.");
    if (!TYPES.includes(b.type)) throw new HttpError(400, "Invalid coupon type.");
    const value = b.type === "shipping" ? 0 : b.value;
    if (b.type !== "shipping" && !posInt(value)) throw new HttpError(400, "Value must be a positive whole number.");
    if (b.type === "percent" && value > 100) throw new HttpError(400, "Percent cannot exceed 100.");
    if (!Number.isInteger(b.min ?? 0) || (b.min ?? 0) < 0) throw new HttpError(400, "Invalid minimum order.");
    if (b.max !== undefined && b.max !== null && !posInt(b.max)) throw new HttpError(400, "Invalid max discount.");
    if (b.expires && !/^\d{4}-\d{2}-\d{2}$/.test(b.expires)) throw new HttpError(400, "Expiry must be YYYY-MM-DD.");
    if (ctx.db.data.coupons.some((c) => c.code === code)) throw new HttpError(409, "That code already exists.");

    const coupon = { code, type: b.type, value, min: b.min ?? 0, active: true, expires: b.expires || null };
    if (b.type === "percent" && b.max) coupon.max = b.max;
    coupon.label = labelFor(coupon);
    ctx.db.data.coupons.push(coupon);
    ctx.db.save();
    return created({ coupon });
  });

  const find = (ctx) => {
    const c = ctx.db.data.coupons.find((x) => x.code === ctx.params.code.toUpperCase());
    if (!c) throw new HttpError(404, "Coupon not found.");
    return c;
  };

  router.patch("/api/coupons/:code/toggle", requireAdmin, (ctx) => {
    const c = find(ctx);
    c.active = c.active === false;
    ctx.db.save();
    return { coupon: c };
  });

  router.delete("/api/coupons/:code", requireAdmin, (ctx) => {
    const c = find(ctx);
    ctx.db.data.coupons = ctx.db.data.coupons.filter((x) => x !== c);
    ctx.db.save();
    return { ok: true };
  });
}
