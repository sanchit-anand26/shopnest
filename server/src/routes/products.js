import { HttpError, created } from "../lib/http.js";
import { cleanProduct } from "../lib/validate.js";
import { requireAdmin } from "./auth.js";

export const CATEGORIES = ["Electronics", "Fashion", "Home", "Beauty", "Sports", "Books"];

export function productRoutes(router) {
  const find = (ctx) => {
    const p = ctx.db.data.products.find((x) => x.id === Number(ctx.params.id));
    if (!p) throw new HttpError(404, "Product not found.");
    return p;
  };

  router.get("/api/products", (ctx) => {
    const { category, q } = ctx.query;
    let list = ctx.db.data.products;
    if (category) list = list.filter((p) => p.category === category);
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(String(q).toLowerCase()));
    return { products: list };
  });

  router.get("/api/products/:id", (ctx) => ({ product: find(ctx) }));

  router.post("/api/products", requireAdmin, (ctx) => {
    const data = cleanProduct(ctx.body, CATEGORIES);
    const product = { ...data, id: ctx.db.nextId("products"), rating: 4, reviews: 0 };
    ctx.db.data.products.push(product);
    ctx.db.save();
    return created({ product });
  });

  router.put("/api/products/:id", requireAdmin, (ctx) => {
    const product = find(ctx);
    Object.assign(product, cleanProduct(ctx.body, CATEGORIES, true));
    ctx.db.save();
    return { product };
  });

  router.delete("/api/products/:id", requireAdmin, (ctx) => {
    const product = find(ctx);
    ctx.db.data.products = ctx.db.data.products.filter((p) => p !== product);
    ctx.db.save();
    return { ok: true };
  });
}
