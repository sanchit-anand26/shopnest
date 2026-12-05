import { describe, it, expect } from "vitest";
import { salesByDay, bestSellers } from "../utils/analytics.js";
import { csvCell, ordersToCsv } from "../utils/csv.js";
import { canReturn } from "../utils/returns.js";
import { buildInvoiceHtml, invoiceTotals } from "../utils/invoice.js";
import { estimateRange, deliveryFee, deliveryOptions } from "../utils/delivery.js";

const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString();
const order = (o) => ({ id: "SN1", userEmail: "a@x.com", date: daysAgo(0), status: "Placed", total: 1000, items: [{ id: 1, name: "Tee", emoji: "x", price: 500, qty: 2 }], ...o });

describe("analytics", () => {
  it("builds one row per day and skips cancelled orders", () => {
    const rows = salesByDay([order({}), order({ status: "Cancelled", total: 999 })], 7);
    expect(rows.length).toBe(7);
    expect(rows[6].total).toBe(1000);
  });
  it("ranks best sellers by units", () => {
    const top = bestSellers([order({}), order({ items: [{ id: 2, name: "Cap", emoji: "y", price: 100, qty: 1 }] })]);
    expect(top[0].id).toBe(1);
    expect(top[0].units).toBe(2);
  });
});

describe("csv", () => {
  it("escapes quotes and commas", () => {
    expect(csvCell('a"b')).toBe('"a""b"');
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell("plain")).toBe("plain");
  });
  it("writes a header plus one line per order", () => {
    expect(ordersToCsv([order({}), order({ id: "SN2" })]).split("\r\n").length).toBe(3);
  });
});

describe("returns", () => {
  it("allows returns only for recently delivered orders", () => {
    expect(canReturn(order({ status: "Delivered", deliveredAt: daysAgo(2) }))).toBe(true);
    expect(canReturn(order({ status: "Delivered", deliveredAt: daysAgo(20), date: daysAgo(20) }))).toBe(false);
    expect(canReturn(order({ status: "Shipped" }))).toBe(false);
    expect(canReturn(order({ status: "Delivered", returnRequest: {} }))).toBe(false);
  });
});

describe("invoice", () => {
  it("derives totals including shipping", () => {
    const t = invoiceTotals(order({ total: 949, discount: 100 }));
    expect(t.subtotal).toBe(1000);
    expect(t.shipping).toBe(49);
  });
  it("escapes HTML in item names", () => {
    const html = buildInvoiceHtml(order({ items: [{ id: 1, name: "<script>", price: 1, qty: 1 }], total: 1 }));
    expect(html.includes("<script>")).toBe(false);
    expect(html.includes("&lt;script&gt;")).toBe(true);
  });
});

describe("delivery", () => {
  it("charges a flat fee for express and the cart shipping for standard", () => {
    const [standard, express] = deliveryOptions;
    expect(deliveryFee(standard, 49)).toBe(49);
    expect(deliveryFee(express, 0)).toBe(99);
  });
  it("returns a readable date range", () => {
    expect(estimateRange(deliveryOptions[0], new Date("2026-11-30T00:00:00")).includes("–")).toBe(true);
  });
});

describe("deliveryInfo", () => {
  it("uses saved label and estimate when present", async () => {
    const { deliveryInfo } = await import("../utils/delivery.js");
    expect(deliveryInfo({ delivery: { label: "Standard delivery", estimate: "Fri – Tue" } }).estimate).toBe("Fri – Tue");
  });
  it("rebuilds them from the delivery id for API orders", async () => {
    const { deliveryInfo } = await import("../utils/delivery.js");
    const info = deliveryInfo({ date: "2026-11-30T00:00:00", delivery: { id: "express", fee: 99 } });
    expect(info.label).toBe("Express delivery");
    expect(info.estimate.includes("–")).toBe(true);
    expect(deliveryInfo({})).toBe(null);
  });
});
