import { useState } from "react";
import { useProducts } from "../../context/ProductContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import ProductForm from "./ProductForm.jsx";
import { formatPrice } from "../../utils/format.js";
import { stockOf } from "../../utils/stock.js";

export default function ProductsPanel() {
  const { products, addProduct, updateProduct, deleteProduct } = useProducts();
  const { showToast } = useToast();
  const [editingId, setEditingId] = useState(null);

  // Shows a success or error toast and passes the result through.
  const notify = (r, message) => {
    showToast(r.ok === false ? r.error : message, r.ok === false ? "error" : "success");
    return r;
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Add product</h2>
        <ProductForm onSubmit={async (d) => notify(await addProduct(d), "Product added")} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Products ({products.length})</h2>
        <div className="divide-y">
          {products.map((p) =>
            editingId === p.id ? (
              <div key={p.id} className="py-3">
                <ProductForm
                  product={p}
                  onSubmit={async (d) => { const r = await updateProduct(p.id, d); if (notify(r, "Product updated").ok) setEditingId(null); return r; }}
                  onCancel={() => setEditingId(null)}
                />
              </div>
            ) : (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>{p.emoji} {p.name} — {formatPrice(p.price)} · stock {stockOf(p)}</span>
                <span className="flex gap-4">
                  <button onClick={() => setEditingId(p.id)} className="text-indigo-600 hover:underline">Edit</button>
                  <button onClick={async () => notify(await deleteProduct(p.id), "Product deleted")} className="text-rose-500 hover:underline">Delete</button>
                </span>
              </div>
            )
          )}
        </div>
      </section>
    </div>
  );
}
