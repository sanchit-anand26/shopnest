import { useState } from "react";

const empty = { name: "", phone: "", line: "", city: "", pin: "", isDefault: false };

export function validateAddress(a) {
  if (!a.name.trim()) return "Please enter a name.";
  if (!/^\d{10}$/.test(a.phone)) return "Enter a valid 10-digit phone number.";
  if (!a.line.trim()) return "Please enter the address line.";
  if (!a.city.trim()) return "Please enter the city.";
  if (!/^\d{6}$/.test(a.pin)) return "Enter a valid 6-digit PIN code.";
  return "";
}

export default function AddressForm({ initial, onSubmit, onCancel, submitLabel = "Save address" }) {
  const [form, setForm] = useState({ ...empty, ...initial });
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const field = "w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500";

  const submit = (e) => {
    e.preventDefault();
    const problem = validateAddress(form);
    if (problem) return setError(problem);
    setError("");
    onSubmit(form);
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <input placeholder="Full name" value={form.name} onChange={set("name")} className={field} />
      <input placeholder="Phone (10 digits)" value={form.phone} onChange={set("phone")} className={field} />
      <input placeholder="Address line" value={form.line} onChange={set("line")} className={`${field} sm:col-span-2`} />
      <input placeholder="City" value={form.city} onChange={set("city")} className={field} />
      <input placeholder="PIN code" value={form.pin} onChange={set("pin")} className={field} />
      <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
        <input
          type="checkbox"
          checked={form.isDefault}
          onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
          className="accent-indigo-600"
        />
        Make this my default address
      </label>
      {error && <p className="text-sm text-rose-500 sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700">{submitLabel}</button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-xl border border-slate-300 px-5 py-2 font-semibold hover:bg-slate-50">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
