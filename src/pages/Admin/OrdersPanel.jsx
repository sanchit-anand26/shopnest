import { useToast } from "../../context/ToastContext.jsx";
import { useOrders } from "../../context/OrderContext.jsx";
import { useProducts } from "../../context/ProductContext.jsx";
import { statusColor } from "../Orders/Orders.jsx";
import TrackingForm from "./TrackingForm.jsx";
import { paymentLabel } from "../../utils/shipment.js";
import { formatPrice } from "../../utils/format.js";
import { downloadCsv, ordersToCsv } from "../../utils/csv.js";

export default function OrdersPanel() {
  const { orders, updateStatus, resolveReturn, setShipment } = useOrders();
  const { reduceStock, restockItems } = useProducts();
  const { showToast } = useToast();
  const report = (r) => r?.ok === false && showToast(r.error, "error");

  // Keeps stock in sync when an order moves into or out of Cancelled.
  const changeStatus = async (o, status) => {
    const r = await updateStatus(o.id, status);
    if (r?.ok === false) return report(r);
    if (status === "Cancelled" && o.status !== "Cancelled") restockItems(o.items);
    if (o.status === "Cancelled" && status !== "Cancelled") reduceStock(o.items);
  };

  // Approving a return puts the items back in stock.
  const decide = async (o, decision) => {
    const r = await resolveReturn(o.id, decision);
    if (r?.ok === false) return report(r);
    if (decision === "Approved") restockItems(o.items);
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
            <div key={o.id} className="py-2 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{o.id} · {o.userEmail} · {formatPrice(o.total)}</span>
                <select value={o.status} onChange={(e) => changeStatus(o, e.target.value)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor[o.status]}`}>
                  {Object.keys(statusColor).map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>{o.payment}{paymentLabel(o) ? ` · ${paymentLabel(o)}` : ""}</span>
                {o.refund && <span className={o.refund.status === "Failed" ? "text-rose-500" : "text-emerald-600"}>Refund {o.refund.status.toLowerCase()}{o.refund.status === "Failed" ? ": refund manually in Razorpay" : ""}</span>}
                <TrackingForm order={o} onSave={setShipment} />
              </div>
              {o.returnRequest && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  <span>Return {o.returnRequest.status.toLowerCase()}: {o.returnRequest.reason}</span>
                  {o.returnRequest.status === "Requested" && (
                    <span className="flex gap-3 font-semibold">
                      <button onClick={() => decide(o, "Approved")} className="text-emerald-600 hover:underline">Approve</button>
                      <button onClick={() => decide(o, "Rejected")} className="text-rose-500 hover:underline">Reject</button>
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
