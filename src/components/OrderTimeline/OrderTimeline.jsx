export const TRACK_STEPS = ["Placed", "Confirmed", "Packed", "Shipped", "Out for Delivery", "Delivered"];

export default function OrderTimeline({ status }) {
  if (status === "Cancelled") {
    return <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">This order was cancelled.</p>;
  }

  const current = Math.max(0, TRACK_STEPS.indexOf(status));

  return (
    <ol className="mt-4 flex" aria-label="Order progress">
      {TRACK_STEPS.map((label, i) => {
        const reached = i <= current;
        return (
          <li key={label} className="relative flex-1 text-center" aria-current={i === current ? "step" : undefined}>
            {i > 0 && (
              <span className={`absolute left-[-50%] right-[50%] top-3 h-0.5 ${reached ? "bg-emerald-500" : "bg-slate-200"}`} />
            )}
            <span
              className={`relative z-10 mx-auto flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                reached ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
              }`}
            >
              {reached ? "✓" : i + 1}
            </span>
            <span className={`mt-1 block text-[10px] leading-tight sm:text-xs ${i === current ? "font-semibold" : "text-slate-500"}`}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
