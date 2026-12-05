import { Link } from "react-router-dom";
import ProductCard from "../../components/ProductCard/ProductCard.jsx";
import { useProducts } from "../../context/ProductContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { stockOf } from "../../utils/stock.js";
import { useWishlist } from "../../context/WishlistContext.jsx";
import useDocumentTitle from "../../hooks/useDocumentTitle.js";

export default function Wishlist() {
  useDocumentTitle("Wishlist");
  const { products } = useProducts();
  const { ids, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const saved = products.filter((p) => ids.includes(p.id));

  const inStock = saved.filter((p) => stockOf(p) > 0);

  const moveOne = (p) => {
    const r = addToCart(p, 1);
    if (r.added === 0) return showToast(`${p.name} has no more stock to add.`, "error");
    toggleWishlist(p.id);
    showToast("Moved to cart", "success");
  };

  const moveAll = () => {
    let moved = 0;
    inStock.forEach((p) => {
      if (addToCart(p, 1).added > 0) {
        toggleWishlist(p.id);
        moved++;
      }
    });
    showToast(moved ? `${moved} item${moved > 1 ? "s" : ""} moved to cart` : "Nothing could be added", moved ? "success" : "error");
  };

  if (saved.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-6xl">💜</p>
        <h2 className="mt-4 text-2xl font-bold">Your wishlist is empty</h2>
        <Link to="/shop" className="mt-4 inline-block text-indigo-600 hover:underline">Browse products</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">My wishlist ({saved.length})</h1>
        <button onClick={moveAll} disabled={inStock.length === 0} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300">
          Move all in-stock to cart
        </button>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {saved.map((p) => (
          <div key={p.id} className="flex flex-col gap-2">
            <ProductCard product={p} />
            <button onClick={() => moveOne(p)} disabled={stockOf(p) <= 0} className="rounded-xl border-2 border-indigo-600 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400 disabled:hover:bg-transparent">
              {stockOf(p) <= 0 ? "Out of stock" : "Move to cart"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
