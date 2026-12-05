import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiMessageCircle, FiSend, FiX } from "react-icons/fi";
import { useProducts } from "../../context/ProductContext.jsx";
import { useOrders } from "../../context/OrderContext.jsx";
import { useCoupons } from "../../context/CouponContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { SUGGESTIONS, answer } from "../../utils/assistant.js";
import { formatPrice } from "../../utils/format.js";

const WELCOME = { from: "bot", text: "Hi! I'm the ShopNest assistant. Ask me for products by budget, order status, coupons or delivery." };

export default function Assistant() {
  const { products } = useProducts();
  const { orders } = useOrders();
  const { available } = useCoupons();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, open]);

  // Focus the message box when opened; Escape closes the chat.
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const send = (text) => {
    const q = text.trim();
    if (!q) return;
    const reply = answer(q, { products, orders, coupons: available, user });
    setMessages((m) => [...m, { from: "user", text: q }, { from: "bot", ...reply }]);
    setInput("");
  };

  const add = (p) => {
    const r = addToCart(p, 1);
    showToast(r.added ? `${p.name} added to cart` : `No more stock of ${p.name} to add`, r.added ? "success" : "error");
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} aria-label="Open shopping assistant"
        className="fixed bottom-20 right-5 z-40 rounded-full bg-indigo-600 p-4 text-xl text-white shadow-lg hover:bg-indigo-700">
        <FiMessageCircle />
      </button>
    );
  }

  return (
    <section role="dialog" aria-label="Shopping assistant"
      className="fixed bottom-5 right-5 z-40 flex h-[32rem] max-h-[80vh] w-[22rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
      <header className="flex items-center justify-between bg-indigo-600 px-4 py-3 text-white">
        <span className="font-semibold">Shopping assistant</span>
        <button onClick={() => setOpen(false)} aria-label="Close assistant"><FiX /></button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
        {messages.map((m, i) => (
          <div key={i} className={m.from === "user" ? "text-right" : ""}>
            <p className={`inline-block max-w-[90%] whitespace-pre-line rounded-2xl px-3 py-2 text-left ${m.from === "user" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-800"}`}>
              {m.text}
            </p>
            {m.products && (
              <ul className="mt-2 space-y-2 text-left">
                {m.products.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2">
                    <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-2xl">{p.emoji}</Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/product/${p.id}`} onClick={() => setOpen(false)} className="block truncate font-medium hover:text-indigo-600">{p.name}</Link>
                      <p className="text-xs text-slate-500">{formatPrice(p.price)} · ★ {p.rating}</p>
                    </div>
                    <button onClick={() => add(p)} className="text-xs font-semibold text-indigo-600 hover:underline">Add</button>
                  </li>
                ))}
              </ul>
            )}
            {m.actions && (
              <div className="mt-2 flex flex-wrap gap-2 text-left">
                {m.actions.map((a) => (
                  <Link key={a.to} to={a.to} onClick={() => setOpen(false)} className="rounded-full border border-indigo-200 px-3 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50">{a.label}</Link>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="flex flex-wrap gap-2 border-t px-3 pt-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} onClick={() => send(s)} className="rounded-full bg-slate-100 px-3 py-1 text-xs hover:bg-slate-200">{s}</button>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 p-3">
        <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about products, orders..." aria-label="Message"
          className="w-full rounded-full border border-slate-300 px-4 py-2 text-sm outline-none focus:border-indigo-500" />
        <button aria-label="Send" className="rounded-full bg-indigo-600 p-2.5 text-white hover:bg-indigo-700"><FiSend /></button>
      </form>
    </section>
  );
}
