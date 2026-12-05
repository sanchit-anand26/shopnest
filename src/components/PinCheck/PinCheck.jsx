import { useState } from "react";
import { FiMapPin } from "react-icons/fi";
import { checkPincode } from "../../utils/pincode.js";
import { estimateRange, optionsForZone } from "../../utils/delivery.js";

const KEY = "shopnest_pin";
const load = () => {
  try { return localStorage.getItem(KEY) || ""; } catch { return ""; }
};

// "Deliver to PIN code" box for the product page.
export default function PinCheck() {
  const [pin, setPin] = useState(load);
  const [result, setResult] = useState(() => (load() ? checkPincode(load()) : null));

  const check = (e) => {
    e.preventDefault();
    const r = checkPincode(pin);
    setResult(r);
    if (r.valid) {
      try { localStorage.setItem(KEY, r.pin); } catch { /* storage unavailable */ }
    }
  };

  const options = result?.serviceable ? optionsForZone(result.zone) : [];

  return (
    <div className="mt-4 rounded-xl border border-slate-200 p-3 text-sm">
      <form onSubmit={check} className="flex items-center gap-2">
        <FiMapPin className="text-slate-400" />
        <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="Enter PIN code" aria-label="PIN code"
          className="w-36 rounded-lg border border-slate-300 px-3 py-1.5 outline-none focus:border-indigo-500" />
        <button className="font-semibold text-indigo-600 hover:underline">Check</button>
      </form>
      {result && !result.valid && <p className="mt-2 text-rose-500">{result.error}</p>}
      {result?.valid && !result.serviceable && <p className="mt-2 text-rose-500">{result.error}</p>}
      {result?.serviceable && (
        <ul className="mt-2 space-y-1 text-slate-600">
          {options.map((o) => (
            <li key={o.id}>
              {o.available ? <>{o.label}: arrives <b>{estimateRange(o)}</b></> : <span className="text-slate-400">{o.label}: not available here</span>}
            </li>
          ))}
          <li className={result.cod ? "text-emerald-600" : "text-amber-600"}>
            {result.cod ? "Cash on Delivery available" : "Cash on Delivery not available here"}
          </li>
        </ul>
      )}
    </div>
  );
}
