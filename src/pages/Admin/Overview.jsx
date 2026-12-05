import { useMemo } from "react";
import { useProducts } from "../../context/ProductContext.jsx";
import { useOrders } from "../../context/OrderContext.jsx";
import SalesChart from "./SalesChart.jsx";
import { bestSellers, salesByDay } from "../../utils/analytics.js";
import { formatPrice } from "../../utils/format.js";

export default function Overview() {
  const { products } = useProducts();
  const { orders } = useOrders();
  const live = orders.filter((o) => o.status !== "Cancelled");
  const revenue = live.reduce((s, o) => s + o.total, 0);
  const daily = useMemo(() => salesByDay(orders, 7), [orders]);
  const top = useMemo(() => bestSellers(orders, 5), [orders]);

  const stats = [
    ["Products", products.length],
    ["Orders", orders.length],
    ["Revenue", formatPrice(revenue)],
    ["Avg. order", formatPrice(live.length ? Math.round(revenue / live.length) : 0)],
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-500">{l}</p><p className="text-2xl font-bold">{v}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Sales, last 7 days</h2>
        <SalesChart data={daily} />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-semibold">Best sellers</h2>
        {top.length === 0 ? <p className="text-sm text-slate-500">No sales yet.</p> : (
          <ol className="divide-y text-sm">
            {top.map((t, i) => (
              <li key={t.id} className="flex items-center justify-between py-2">
                <span>{i + 1}. {t.emoji} {t.name}</span>
                <span className="text-slate-500">{t.units} sold · {formatPrice(t.revenue)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
