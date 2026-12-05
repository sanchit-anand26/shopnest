import { useState } from "react";
import Overview from "./Overview.jsx";
import ProductsPanel from "./ProductsPanel.jsx";
import OrdersPanel from "./OrdersPanel.jsx";
import CustomersPanel from "./CustomersPanel.jsx";
import CouponsPanel from "./CouponsPanel.jsx";
import useDocumentTitle from "../../hooks/useDocumentTitle.js";

const tabs = [
  ["Overview", Overview],
  ["Products", ProductsPanel],
  ["Orders", OrdersPanel],
  ["Customers", CustomersPanel],
  ["Coupons", CouponsPanel],
];

export default function Admin() {
  useDocumentTitle("Admin dashboard");
  const [tab, setTab] = useState("Overview");
  const Panel = tabs.find(([n]) => n === tab)[1];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin dashboard</h1>
      <div className="flex flex-wrap gap-2" role="tablist">
        {tabs.map(([n]) => (
          <button key={n} role="tab" aria-selected={tab === n} onClick={() => setTab(n)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === n ? "bg-indigo-600 text-white" : "border border-slate-300 hover:bg-slate-50"}`}>
            {n}
          </button>
        ))}
      </div>
      <Panel />
    </div>
  );
}
