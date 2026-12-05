import { useOrders } from "../../context/OrderContext.jsx";
import { useProducts } from "../../context/ProductContext.jsx";
import { statusColor } from "../Orders/Orders.jsx";
import { formatPrice } from "../../utils/format.js";
import { downloadCsv, ordersToCsv } from "../../utils/csv.js";

export default function OrdersPanel() {
  const { orders, updateStatus } = useOrders();
  const { reduceStock, restockItems } = useProducts();

  // Keeps stock in sync when an order moves into or out of Cancelled.
  const changeStatus = (o, status) => {
    if (status === "Cancelled" && o.status !== "Cancelled") restockItems(o.items);
    if (o.status === "Cancelled" && status !== "Cancelled") reduceStock(o.items);
    updateStatus(o.id, status);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Orders ({orders.length})</h2>
        <button
          disabled={orders.length === 0}
          onClick={() => downloadCsv(`shopnest-orders-${new Date().toISOString().slice(0, 10)}.csv`, ordersToCsv(orders))}
          className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
        >
          Export CSV
        </button>
      </div>
      {orders.length === 0 ? <p className="text-sm text-slate-500">No orders yet.</p> : (
        <div className="divide-y">
          {orders.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span>{o.id} · {o.userEmail} · {formatPrice(o.total)}</span>
              <select value={o.status} onChange={(e) => changeStatus(o, e.target.value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor[o.status]}`}>
                {Object.keys(statusColor).map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
