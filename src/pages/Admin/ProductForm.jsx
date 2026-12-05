import { useState } from "react";
import { categories } from "../../data/products.js";
import { stockOf } from "../../utils/stock.js";
import { brandOf } from "../../utils/brand.js";

const empty = { name: "", category: "Electronics", price: "", oldPrice: "", stock: "20", brand: "", emoji: "📦", description: "" };

const fromProduct = (p) => ({
  name: p.name, category: p.category, price: String(p.price), oldPrice: String(p.oldPrice ?? ""),
  stock: String(stockOf(p)), brand: brandOf(p), emoji: p.emoji, description: p.description,
});

// Used for both adding (no `product`) and editing (`product` given).
export default function ProductForm({ product, onSubmit, onCancel }) {
  const [form, setForm] = useState(product ? fromProduct(product) : empty);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const field = "rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500";

  const submit = async (e) => {
    e.preventDefault();
    const price = Number(form.price);
    const result = await onSubmit({
      ...form,
      name: form.name.trim(),
      price,
      oldPrice: Number(form.oldPrice) || price,
      stock: Math.max(0, Number(form.stock) || 0),
      brand: form.brand.trim() || "ShopNest",
    });
    if (!product && result?.ok !== false) setForm(empty);
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
      <input required placeholder="Name" value={form.name} onChange={set("name")} className={field} />
      <select value={form.category} onChange={set("category")} className={field}>
        {categories.map((c) => <option key={c.name}>{c.name}</option>)}
      </select>
      <input placeholder="Brand" value={form.brand} onChange={set("brand")} className={field} />
      <input required type="number" min="0" placeholder="Stock" value={form.stock} onChange={set("stock")} className={field} />
      <input placeholder="Emoji" value={form.emoji} onChange={set("emoji")} className={field} />
      <input required type="number" min="1" placeholder="Price" value={form.price} onChange={set("price")} className={field} />
      <input type="number" min="1" placeholder="Old price" value={form.oldPrice} onChange={set("oldPrice")} className={field} />
      <input required placeholder="Description" value={form.description} onChange={set("description")} className={`${field} sm:col-span-2`} />
      <div className="flex gap-3 sm:col-span-3">
        <button className="flex-1 rounded-xl bg-indigo-600 py-2 font-semibold text-white">{product ? "Save changes" : "Add product"}</button>
        {onCancel && <button type="button" onClick={onCancel} className="rounded-xl border border-slate-300 px-5 py-2 font-semibold">Cancel</button>}
      </div>
    </form>
  );
}
