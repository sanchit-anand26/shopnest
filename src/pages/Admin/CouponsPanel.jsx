import { useState } from "react";
import { useCoupons } from "../../context/CouponContext.jsx";
import { isExpired } from "../../utils/coupons.js";

const empty = { code: "", type: "percent", value: "10", max: "", min: "0", expires: "" };

const labelFor = (f) => {
  if (f.type === "percent") return `${f.value}% off${f.max ? `, up to ₹${f.max}` : ""}`;
  if (f.type === "flat") return `Flat ₹${f.value} off`;
  return "Free delivery";
};

export default function CouponsPanel() {
  const { coupons, addCoupon, toggleCoupon, deleteCoupon } = useCoupons();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const field = "rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500";

  const submit = async (e) => {
    e.preventDefault();
    const value = form.type === "shipping" ? 0 : Number(form.value);
    const res = await addCoupon({
      code: form.code,
      type: form.type,
      value,
      max: form.type === "percent" && form.max ? Number(form.max) : undefined,
      min: Number(form.min) || 0,
      expires: form.expires || null,
      label: labelFor({ ...form, value }),
    });
    setError(res.ok ? "" : res.error);
    if (res.ok) setForm(empty);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Create coupon</h2>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
          <input required placeholder="CODE" value={form.code} onChange={set("code")} className={`${field} uppercase`} />
          <select value={form.type} onChange={set("type")} className={field}>
            <option value="percent">Percent off</option>
            <option value="flat">Flat amount off</option>
            <option value="shipping">Free delivery</option>
          </select>
          {form.type !== "shipping" && (
            <input required type="number" min="1" placeholder={form.type === "percent" ? "Percent" : "Amount ₹"} value={form.value} onChange={set("value")} className={field} />
          )}
          {form.type === "percent" && <input type="number" min="1" placeholder="Max discount ₹" value={form.max} onChange={set("max")} className={field} />}
          <input type="number" min="0" placeholder="Minimum order ₹" value={form.min} onChange={set("min")} className={field} />
          <label className="flex items-center gap-2 text-xs text-slate-500">Expires <input type="date" value={form.expires} onChange={set("expires")} className={`${field} flex-1`} /></label>
          <button className="rounded-xl bg-indigo-600 py-2 font-semibold text-white sm:col-span-3">Create coupon</button>
        </form>
        {error && <p className="mt-2 text-sm text-rose-500">{error}</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Coupons ({coupons.length})</h2>
        <div className="divide-y text-sm">
          {coupons.map((c) => {
            const expired = isExpired(c);
            return (
              <div key={c.code} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <b>{c.code}</b> · {c.label} · min ₹{c.min}
                  {c.expires && <span className="text-slate-500"> · {expired ? "expired" : "expires"} {c.expires}</span>}
                </span>
                <span className="flex gap-4">
                  <button onClick={() => toggleCoupon(c.code)} className="text-indigo-600 hover:underline">
                    {c.active === false ? "Enable" : "Disable"}
                  </button>
                  <button onClick={() => deleteCoupon(c.code)} className="text-rose-500 hover:underline">Delete</button>
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
