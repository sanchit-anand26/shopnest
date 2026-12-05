import { formatPrice } from "../../utils/format.js";

// Simple dependency-free bar chart of daily revenue.
export default function SalesChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  return (
    <div>
      <div className="flex h-44 items-end gap-2">
        {data.map((d) => (
          <div key={d.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${d.label}: ${formatPrice(d.total)} · ${d.orders} orders`}>
            <span className="text-[10px] text-slate-500">{d.total ? formatPrice(d.total) : ""}</span>
            <div className="w-full rounded-t-md bg-indigo-500" style={{ height: `${(d.total / max) * 100}%`, minHeight: d.total ? 4 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2">
        {data.map((d) => <span key={d.key} className="flex-1 text-center text-[10px] text-slate-500">{d.label}</span>)}
      </div>
    </div>
  );
}
