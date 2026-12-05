import { isExpired } from "../lib/pricing.js";

export function couponRoutes(router) {
  // Public list of coupons customers can currently use.
  router.get("/api/coupons", (ctx) => ({
    coupons: ctx.db.data.coupons.filter((c) => c.active !== false && !isExpired(c)),
  }));
}
