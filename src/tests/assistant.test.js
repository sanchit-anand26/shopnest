import { describe, it, expect } from "vitest";
import { answer, parseQuery, findProducts } from "../utils/assistant.js";
import { products } from "../data/products.js";

const stocked = products.map((p) => ({ ...p, stock: 10 }));
const ids = (r) => (r.products || []).map((p) => p.id);
const ctx = { products: stocked };

describe("parseQuery", () => {
  it("reads budgets", () => {
    expect(parseQuery("shoes under 3,000").max).toBe(3000);
    expect(parseQuery("watch below ₹2k").max).toBe(2000);
    expect(parseQuery("above 1500").min).toBe(1500);
    const r = parseQuery("between 500 and 1000");
    expect([r.min, r.max]).toEqual([500, 1000]);
  });
  it("reads category and sort", () => {
    expect(parseQuery("cheapest electronics").category).toBe("Electronics");
    expect(parseQuery("cheapest electronics").sort).toBe("price-asc");
    expect(parseQuery("best rated books").sort).toBe("rating");
  });
});

describe("product search", () => {
  it("finds headphones by synonym and respects budget", () => {
    expect(ids(answer("earphones under 3000", ctx))[0]).toBe(1);
    expect(ids(answer("headphones under 1000", ctx)).length).toBe(0);
  });
  it("sorts cheapest and best rated", () => {
    expect(ids(answer("cheapest books", ctx))[0]).toBe(16);
    expect(ids(answer("best rated books", ctx))[0]).toBe(15);
  });
  it("hides out-of-stock products", () => {
    const soldOut = stocked.map((p) => (p.id === 1 ? { ...p, stock: 0 } : p));
    expect(ids(answer("headphones", { products: soldOut })).includes(1)).toBe(false);
  });
  it("matches whole words only", () => {
    expect(ids(answer("yoga mat", ctx))).toEqual([13]);
    expect(ids(answer("cricket", ctx))).toEqual([12]);
  });
  it("keeps results inside the category", () => {
    const r = findProducts(stocked, parseQuery("sports under 1000"));
    expect(r.every((p) => p.category === "Sports" && p.price <= 1000)).toBe(true);
  });
});

describe("orders and policies", () => {
  const user = { email: "a@x.com" };
  const orders = [
    { id: "SN12AB34CD", userEmail: "a@x.com", status: "Shipped", date: "2026-11-30T00:00:00", total: 999, items: [{ name: "Mug", qty: 1 }], delivery: { id: "standard" } },
    { id: "SN99999999", userEmail: "b@x.com", status: "Placed", date: "2026-11-30T00:00:00", total: 5, items: [] },
  ];
  it("answers return questions before order lookup", () => {
    expect(answer("I want to return my order", ctx).text.includes("7 days")).toBe(true);
  });
  it("asks guests to log in", () => {
    expect(answer("track my order", { orders }).text.includes("log in")).toBe(true);
  });
  it("reports the latest order and a specific id", () => {
    expect(answer("where is my order", { orders, user }).text.includes("Shipped")).toBe(true);
    expect(answer("status of SN12AB34CD", { orders, user }).text.includes("Shipped")).toBe(true);
  });
  it("never shows another customer's order", () => {
    expect(answer("track SN99999999", { orders, user }).text.includes("could not find")).toBe(true);
  });
  it("lists active coupons only", () => {
    const coupons = [{ code: "ON", label: "10% off", min: 0 }, { code: "OFF", label: "x", min: 0, active: false }];
    const t = answer("any coupons?", { coupons }).text;
    expect(t.includes("ON") && !t.includes("OFF:")).toBe(true);
  });
  it("answers policy questions", () => {
    expect(answer("what is the return policy", ctx).text.includes("7 days")).toBe(true);
    expect(answer("how long does delivery take", ctx).text.includes("3-7 days")).toBe(true);
  });
  it("falls back politely", () => {
    expect(answer("asdf qwer", ctx).text.includes("did not quite get") || ids(answer("asdf qwer", ctx)).length === 0).toBe(true);
    expect(answer("", ctx).text.length > 0).toBe(true);
  });
});
