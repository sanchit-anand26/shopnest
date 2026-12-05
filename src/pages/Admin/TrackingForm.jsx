import { useState } from "react";
import { COURIERS, validTrackingId } from "../../utils/shipment.js";

// Small inline form for adding courier and tracking ID to an order.
export default function TrackingForm({ order, onSave }) {
  const [open, setOpen] = useState(false);
  const [courier, setCourier] = useState(order.shipment?.courier ?? COURIERS[0]);
  const [trackingId, setTrackingId] = useState(order.shipment?.trackingId ?? "");
  const [error, setError] = useState("");

  if (["Placed", "Cancelled"].includes(order.status)) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!validTrackingId(trackingId)) return setError("Tracking ID must be 6-30 letters, digits or dashes.");
    const r = await onSave(order.id, { courier, trackingId });
    if (r?.ok === false) return setError(r.error);
    setError("");
    setOpen(false);
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-xs font-semibold text-indigo-600 hover:underline">
        {order.shipment ? `${order.shipment.courier} · ${order.shipment.trackingId} (edit)` : "Add tracking"}
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2 text-xs">
      <select value={courier} onChange={(e) => setCourier(e.target.value)} aria-label="Courier" className="rounded-lg border border-slate-300 px-2 py-1">
        {COURIERS.map((c) => <option key={c}>{c}</option>)}
      </select>
      <input value={trackingId} onChange={(e) => setTrackingId(e.target.value)} placeholder="Tracking ID" aria-label="Tracking ID" className="w-36 rounded-lg border border-slate-300 px-2 py-1" />
      <button className="rounded-lg bg-indigo-600 px-3 py-1 font-semibold text-white">Save</button>
      <button type="button" onClick={() => setOpen(false)} className="text-slate-500 hover:underline">Cancel</button>
      {error && <span className="w-full text-rose-500">{error}</span>}
    </form>
  );
}
