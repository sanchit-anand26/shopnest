import { useState } from "react";
import { useAddresses } from "../../context/AddressContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import AddressForm from "../AddressForm/AddressForm.jsx";

export default function AddressBook() {
  const { addresses, addAddress, updateAddress, removeAddress, setDefault } = useAddresses();
  const { showToast } = useToast();
  // null = closed, "new" = adding, or an address id = editing that address
  const [editing, setEditing] = useState(null);

  const editingAddress = addresses.find((a) => a.id === editing);

  const onSubmit = (data) => {
    if (editing === "new") {
      addAddress(data);
      showToast("Address saved");
    } else {
      updateAddress(editing, data);
      showToast("Address updated");
    }
    setEditing(null);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold">My addresses</h2>
        {editing === null && (
          <button onClick={() => setEditing("new")} className="text-sm font-medium text-indigo-600 hover:underline">
            + Add new address
          </button>
        )}
      </div>

      {editing !== null && (
        <div className="mb-4 rounded-xl border border-slate-200 p-4">
          <AddressForm
            initial={editingAddress}
            onSubmit={onSubmit}
            onCancel={() => setEditing(null)}
            submitLabel={editing === "new" ? "Save address" : "Update address"}
          />
        </div>
      )}

      {addresses.length === 0 && editing === null && (
        <p className="text-sm text-slate-500">You have no saved addresses yet.</p>
      )}

      <div className="space-y-3">
        {addresses.map((a) => (
          <div key={a.id} className="rounded-xl border border-slate-200 p-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{a.name}</span>
              {a.isDefault && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700">Default</span>
              )}
            </div>
            <p className="mt-1 text-slate-600">{a.line}, {a.city} - {a.pin}</p>
            <p className="text-slate-500">Phone: {a.phone}</p>
            <div className="mt-2 flex gap-4 text-xs font-medium">
              <button onClick={() => setEditing(a.id)} className="text-indigo-600 hover:underline">Edit</button>
              {!a.isDefault && (
                <button onClick={() => setDefault(a.id)} className="text-indigo-600 hover:underline">Set as default</button>
              )}
              <button onClick={() => removeAddress(a.id)} className="text-rose-500 hover:underline">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
