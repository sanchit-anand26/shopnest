import { FiCheck } from "react-icons/fi";

// steps: ["Address", "Delivery", ...], current: index of the active step
export default function Stepper({ steps, current }) {
  return (
    <ol className="mb-6 flex items-center">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                  done ? "bg-emerald-500 text-white" : active ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-500"
                }`}
              >
                {done ? <FiCheck /> : i + 1}
              </span>
              <span className={`hidden text-sm font-medium sm:block ${active ? "text-indigo-600" : "text-slate-500"}`}>{label}</span>
            </div>
            {i < steps.length - 1 && <span className={`mx-3 h-0.5 flex-1 ${done ? "bg-emerald-500" : "bg-slate-200"}`} />}
          </li>
        );
      })}
    </ol>
  );
}
