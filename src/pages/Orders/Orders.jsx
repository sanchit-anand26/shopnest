import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useOrders } from "../../context/OrderContext.jsx";
import { useProducts } from "../../context/ProductContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import OrderTimeline from "../../components/OrderTimeline/OrderTimeline.jsx";
import { formatPrice } from "../../utils/format.js";
import ShipmentTracker from "../../components/ShipmentTracker/ShipmentTracker.jsx";
import { apiEnabled } from "../../api/client.js";
import { paymentLabel } from "../../utils/shipment.js";
import { deliveryInfo } from "../../utils/delivery.js";
import { useToast } from "../../context/ToastContext.jsx";
import { downloadInvoice } from "../../utils/invoice.js";
import { RETURN_DAYS, canReturn, returnReasons } from "../../utils/returns.js";
import useDocumentTitle from "../../hooks/useDocumentTitle.js";

export const statusColor = {
  Placed: "bg-blue-100 text-blue-700",
  Confirmed: "bg-sky-100 text-sky-700",
  Packed: "bg-violet-100 text-violet-700",
  Shipped: "bg-amber-100 text-amber-700",
  "Out for Delivery": "bg-orange-100 text-orange-700",
  Delivered: "bg-emerald-100 text-emerald-700",
  Cancelled: "bg-rose-100 text-rose-700",
};

export default function Orders() {
  useDocumentTitle("My orders");
  const { orders, updateStatus, requestReturn, pay } = useOrders();
  const [paying, setPaying] = useState(null);
  const { showToast } = useToast();
  const [returning, setReturning] = useState(null);
  const [reason, setReason] = useState(returnReasons[0]);
  const { restockItems } = useProducts();
  const { user } = useAuth();
  const location = useLocation();
  const mine = orders.filter((o) => o.userEmail === user.email);

  return (
    <div>
      {location.state?.placed && (
        <div className="mb-4 rounded-xl bg-emerald-50 p-4 text-emerald-700">
          🎉 Order <b>{location.state.placed}</b> placed successfully!
        </div>
      )}
      {location.state?.payNote && (
        <div className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">{location.state.payNote}</div>
      )}
      <h1 className="mb-4 text-2xl font-bold">My orders</h1>
      {mine.length === 0 ? (
        <div className="py-16 text-center text-slate-500">
          No orders yet. <Link to="/shop" className="text-indigo-600 hover:underline">Start shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {mine.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">Order {o.id}</p>
                  <p className="text-xs text-slate-500">{new Date(o.date).toLocaleString("en-IN")}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColor[o.status]}`}>{o.status}</span>
              </div>
              <OrderTimeline status={o.status} />
              {deliveryInfo(o) && o.status !== "Delivered" && o.status !== "Cancelled" && (
                <p className="mt-3 text-sm text-slate-600">
                  {deliveryInfo(o).label}: arrives <b>{deliveryInfo(o).estimate}</b>
                </p>
              )}
              <ShipmentTracker order={o} />
              <p className="mt-3 text-sm text-slate-600">
                Payment: {o.payment}{paymentLabel(o) ? ` · ${paymentLabel(o)}` : ""}
                {apiEnabled && o.paymentStatus === "Pending" && o.status !== "Cancelled" && (
                  <button
                    disabled={paying === o.id}
                    onClick={async () => {
                      setPaying(o.id);
                      const r = await pay(o);
                      setPaying(null);
                      showToast(r.ok ? "Payment received" : r.error, r.ok ? "success" : "error");
                    }}
                    className="ml-3 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white disabled:opacity-60"
                  >
                    {paying === o.id ? "Opening..." : "Pay now"}
                  </button>
                )}
              </p>
              {o.refund && (
                <p className="mt-1 text-sm text-slate-600">
                  {o.refund.status === "Failed" ? "Your refund needs manual processing. Support will contact you." : "Refund initiated to your original payment method."}
                </p>
              )}
              <ul className="mt-3 space-y-1 text-sm">
                {o.items.map((i) => (
                  <li key={i.id}>{i.emoji} {i.name} × {i.qty} — {formatPrice(i.price * i.qty)}</li>
                ))}
              </ul>
              {o.returnRequest && (
                <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
                  Return {o.returnRequest.status.toLowerCase()} · {o.returnRequest.reason}
                </p>
              )}
              {returning === o.id && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Return reason" className="rounded-xl border border-slate-300 px-3 py-2">
                    {returnReasons.map((r) => <option key={r}>{r}</option>)}
                  </select>
                  <button onClick={async () => { const r = await requestReturn(o.id, reason); if (r?.ok === false) showToast(r.error, "error"); else setReturning(null); }} className="rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white">Submit return</button>
                  <button onClick={() => setReturning(null)} className="text-slate-500 hover:underline">Cancel</button>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t pt-3">
                <span className="font-bold">{formatPrice(o.total)}</span>
                <span className="flex items-center gap-4 text-sm">
                  <button onClick={() => downloadInvoice(o)} className="text-indigo-600 hover:underline">Download invoice</button>
                  {canReturn(o) && returning !== o.id && (
                    <button onClick={() => setReturning(o.id)} className="text-amber-600 hover:underline" title={`Within ${RETURN_DAYS} days of delivery`}>Return items</button>
                  )}
                </span>
                {["Placed", "Confirmed"].includes(o.status) && (
                  <button onClick={async () => { const r = await updateStatus(o.id, "Cancelled"); if (r?.ok === false) return showToast(r.error, "error"); restockItems(o.items); }} className="text-sm text-rose-500 hover:underline">
                    Cancel order
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
