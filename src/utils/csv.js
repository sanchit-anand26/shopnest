// Wraps a value in quotes when needed and escapes quotes.
export const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (header, rows) =>
  [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");

export function ordersToCsv(orders) {
  const header = ["Order ID", "Date", "Customer", "Status", "Items", "Coupon", "Discount", "Total", "Payment", "City"];
  const rows = orders.map((o) => [
    o.id,
    new Date(o.date).toISOString().slice(0, 10),
    o.userEmail,
    o.status,
    o.items.map((i) => `${i.name} x${i.qty}`).join("; "),
    o.coupon || "",
    o.discount || 0,
    o.total,
    o.payment || "",
    o.address?.city || "",
  ]);
  return toCsv(header, rows);
}

export function downloadCsv(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
