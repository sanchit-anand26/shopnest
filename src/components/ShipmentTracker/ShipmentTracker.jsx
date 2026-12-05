import { useState } from "react";
import { trackingEvents } from "../../utils/shipment.js";

// Courier details plus an expandable history of order events.
export default function ShipmentTracker({ order }) {
  const [open, setOpen] = useState(false);
  const events = trackingEvents(order);
  if (order.status === "Cancelled" && !order.shipment) return null;

  return (
    <div className="mt-3 text-sm">
      {order.shipment && (
        <p className="text-slate-600">
          Shipped with <b>{order.shipment.courier}</b> · Tracking ID <b className="select-all">{order.shipment.trackingId}</b>
        </p>
      )}
      <button onClick={() => setOpen((v) => !v)} className="mt-1 text-indigo-600 hover:underline" aria-expanded={open}>
        {open ? "Hide tracking history" : "Track shipment"}
      </button>
      {open && (
        <ol className="mt-2 space-y-2 border-l-2 border-slate-200 pl-4">
          {events.map((e, i) => (
            <li key={i}>
              <p className="font-medium">{e.status}{e.note ? ` · ${e.note}` : ""}</p>
              <p className="text-xs text-slate-500">{new Date(e.date).toLocaleString("en-IN")}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
