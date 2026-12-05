import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiMinus, FiPlus, FiStar } from "react-icons/fi";
import { useProducts } from "../../context/ProductContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import ProductCard from "../../components/ProductCard/ProductCard.jsx";
import Badges from "../../components/Badges/Badges.jsx";
import Breadcrumb from "../../components/Breadcrumb/Breadcrumb.jsx";
import PinCheck from "../../components/PinCheck/PinCheck.jsx";
import ZoomImage from "../../components/ZoomImage/ZoomImage.jsx";
import ReviewSection from "../../components/ReviewSection/ReviewSection.jsx";
import RecentlyViewed from "../../components/RecentlyViewed/RecentlyViewed.jsx";
import useDocumentTitle from "../../hooks/useDocumentTitle.js";
import useRecentlyViewed from "../../hooks/useRecentlyViewed.js";
import { discountPercent, formatPrice } from "../../utils/format.js";
import { stockLabel, stockOf } from "../../utils/stock.js";

export default function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, badges, getProduct } = useProducts();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const product = getProduct(id);
  useDocumentTitle(product ? product.name : "Product not found");
  const { track } = useRecentlyViewed();

  // Remember this product, and start the quantity back at 1 for each product.
  useEffect(() => {
    if (product) track(product.id);
    setQty(1);
  }, [id]);

  if (!product) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-2xl font-bold">Product not found</h2>
        <Link to="/shop" className="mt-3 inline-block text-indigo-600 hover:underline">Back to shop</Link>
      </div>
    );
  }

  const stockCount = stockOf(product);
  const soldOut = stockCount <= 0;
  const stock = stockLabel(product);

  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  const handleAdd = () => {
    const r = addToCart(product, qty);
    if (r.added === 0) return showToast(`Only ${r.max} available. You already have them in your cart.`, "error");
    if (r.limited) showToast(`Only ${r.max} in stock. Added ${r.added}.`, "info");
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const buyNow = () => {
    addToCart(product, qty);
    navigate("/checkout");
  };

  return (
    <div>
      <Breadcrumb
        items={[
          { label: "Shop", to: "/shop" },
          { label: product.category, to: `/shop?category=${product.category}` },
          { label: product.name },
        ]}
      />

      <div className="grid gap-8 md:grid-cols-2">
        <ZoomImage className="h-80 rounded-3xl bg-gradient-to-br from-slate-100 to-slate-200 text-9xl">
          {product.emoji}
        </ZoomImage>

        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-500">{product.category}</span>
          <h1 className="mt-1 text-3xl font-bold">{product.name}</h1>
          <Badges tags={badges[product.id]} max={3} className="mt-2" />
          <div className="mt-2 flex items-center gap-1 text-amber-500">
            <FiStar className="fill-current" /> {product.rating}
            <span className="text-sm text-slate-400">({product.reviews} reviews)</span>
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold">{formatPrice(product.price)}</span>
            <span className="text-slate-400 line-through">{formatPrice(product.oldPrice)}</span>
            <span className="font-semibold text-emerald-600">{discountPercent(product.price, product.oldPrice)}% off</span>
          </div>
          <p className={`mt-3 text-sm font-semibold ${stock.tone}`}>{stock.text}</p>
          <p className="mt-3 text-slate-600">{product.description}</p>
          <PinCheck />

          <div className="mt-6 inline-flex items-center rounded-full border border-slate-300">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3" aria-label="Decrease"><FiMinus /></button>
            <span className="w-10 text-center font-semibold">{qty}</span>
            <button onClick={() => setQty((q) => Math.min(stockCount, q + 1))} className="p-3" aria-label="Increase"><FiPlus /></button>
          </div>

          <div className="mt-5 flex gap-3">
            <button onClick={handleAdd} disabled={soldOut} className="flex-1 rounded-xl border-2 border-indigo-600 py-3 font-semibold text-indigo-600 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400 disabled:hover:bg-transparent">
              {added ? "Added ✓" : "Add to cart"}
            </button>
            <button onClick={buyNow} disabled={soldOut} className="flex-1 rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:hover:bg-slate-300">
              Buy now
            </button>
          </div>
        </div>
      </div>

      <ReviewSection product={product} />

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-bold">Related products</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      <RecentlyViewed excludeId={product.id} />
    </div>
  );
}
