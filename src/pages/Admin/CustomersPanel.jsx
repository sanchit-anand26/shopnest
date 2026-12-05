import { useAuth } from "../../context/AuthContext.jsx";
import { useOrders } from "../../context/OrderContext.jsx";
import { formatPrice } from "../../utils/format.js";

export default function CustomersPanel() {
  const { users } = useAuth();
  const { orders } = useOrders();
  const customers = users.filter((u) => u.role !== "admin").map((u) => {
    const mine = orders.filter((o) => o.userEmail === u.email && o.status !== "Cancelled");
    return { ...u, count: mine.length, spent: mine.reduce((s, o) => s + o.total, 0) };
  });

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="mb-3 font-semibold">Customers ({customers.length})</h2>
      {customers.length === 0 ? <p className="text-sm text-slate-500">No customers yet.</p> : (
        <div className="divide-y text-sm">
          {customers.map((c) => (
            <div key={c.email} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span><b>{c.name}</b> · <span className="text-slate-500">{c.email}</span></span>
              <span className="text-slate-500">{c.count} orders · {formatPrice(c.spent)}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
