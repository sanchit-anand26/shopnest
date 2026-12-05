import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import StarRating from "../StarRating/StarRating.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useOrders } from "../../context/OrderContext.jsx";
import { useReviews } from "../../context/ReviewContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { sampleReviews } from "../../data/products.js";

const sorters = {
  newest: (a, b) => new Date(b.date) - new Date(a.date),
  high: (a, b) => b.rating - a.rating,
  low: (a, b) => a.rating - b.rating,
};

export default function ReviewSection({ product }) {
  const { user } = useAuth();
  const { orders } = useOrders();
  const { reviews, saveReview, removeReview } = useReviews();
  const { showToast } = useToast();
  const location = useLocation();

  const [sort, setSort] = useState("newest");
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const list = reviews.filter((r) => r.productId === product.id).sort(sorters[sort]);
  const mine = user ? list.find((r) => r.userEmail === user.email) : null;
  const average = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;
  const showForm = user && (!mine || editing);

  // A review is "verified" if its author bought this product and did not cancel the order.
  const verified = (r) =>
    orders.some(
      (o) => o.userEmail === r.userEmail && o.status !== "Cancelled" && o.items.some((i) => i.id === product.id)
    );

  const startEdit = () => {
    setRating(mine.rating);
    setText(mine.text);
    setEditing(true);
  };

  const submit = (e) => {
    e.preventDefault();
    if (rating < 1) return setError("Please choose a star rating.");
    if (text.trim().length < 10) return setError("Please write at least 10 characters.");
    saveReview({ productId: product.id, rating, text: text.trim() });
    showToast(mine ? "Review updated" : "Thanks for your review!");
    setRating(0);
    setText("");
    setError("");
    setEditing(false);
  };

  return (
    <section className="mt-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-bold">Customer reviews</h2>
        {list.length > 0 && (
          <div className="flex items-center gap-3 text-sm">
            <span className="flex items-center gap-1">
              <StarRating value={Math.round(average)} /> <b>{average.toFixed(1)}</b>
              <span className="text-slate-500">({list.length})</span>
            </span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort reviews"
              className="rounded-lg border border-slate-300 p-1.5 text-sm">
              <option value="newest">Newest</option>
              <option value="high">Highest rated</option>
              <option value="low">Lowest rated</option>
            </select>
          </div>
        )}
      </div>

      {showForm && (
        <form onSubmit={submit} className="mb-4 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <h3 className="font-semibold">{mine ? "Edit your review" : "Write a review"}</h3>
          <StarRating value={rating} onChange={setRating} size="text-2xl" />
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What did you like or dislike?"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500"
          />
          {error && <p className="text-sm text-rose-500">{error}</p>}
          <div className="flex gap-2">
            <button className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {mine ? "Update review" : "Submit review"}
            </button>
            {editing && (
              <button type="button" onClick={() => { setEditing(false); setError(""); }}
                className="rounded-xl border border-slate-300 px-5 py-2 text-sm font-semibold hover:bg-slate-50">
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {!user && (
        <p className="mb-4 text-sm text-slate-500">
          <Link to="/login" state={{ from: location.pathname }} className="font-medium text-indigo-600 hover:underline">Log in</Link>{" "}
          to write a review.
        </p>
      )}

      <div className="space-y-3">
        {list.map((r) => (
          <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold">
                {r.name}
                {verified(r) && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Verified purchase</span>
                )}
              </span>
              <StarRating value={r.rating} size="text-base" />
            </div>
            <p className="mt-1 text-sm text-slate-600">{r.text}</p>
            <p className="mt-1 text-xs text-slate-400">{new Date(r.date).toLocaleDateString("en-IN")}</p>
            {user && r.userEmail === user.email && !editing && (
              <div className="mt-2 flex gap-4 text-xs font-medium">
                <button onClick={startEdit} className="text-indigo-600 hover:underline">Edit</button>
                <button onClick={() => removeReview(r.id)} className="text-rose-500 hover:underline">Delete</button>
              </div>
            )}
          </div>
        ))}

        {list.length === 0 && (
          <>
            <p className="text-sm text-slate-500">No reviews yet. Here are a few sample reviews:</p>
            {sampleReviews.map((r) => (
              <div key={r.name} className="rounded-2xl border border-slate-200 bg-white p-4 opacity-80">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{r.name}</span>
                  <StarRating value={r.rating} size="text-base" />
                </div>
                <p className="mt-1 text-sm text-slate-600">{r.text}</p>
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
