const dayKey = (d) => new Date(d).toISOString().slice(0, 10);

// Revenue per day for the last `days` days (cancelled orders are ignored).
export function salesByDay(orders, days = 7, today = new Date()) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    out.push({ key: dayKey(d), label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), total: 0, orders: 0 });
  }
  const byKey = Object.fromEntries(out.map((r) => [r.key, r]));
  orders.forEach((o) => {
    if (o.status === "Cancelled") return;
    const row = byKey[dayKey(o.date)];
    if (row) {
      row.total += o.total;
      row.orders += 1;
    }
  });
  return out;
}

// Top products by units sold (cancelled orders are ignored).
export function bestSellers(orders, limit = 5) {
  const map = new Map();
  orders.forEach((o) => {
    if (o.status === "Cancelled") return;
    o.items.forEach((i) => {
      const row = map.get(i.id) ?? { id: i.id, name: i.name, emoji: i.emoji, units: 0, revenue: 0 };
      row.units += i.qty;
      row.revenue += i.qty * i.price;
      map.set(i.id, row);
    });
  });
  return [...map.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, limit);
}
