import { describe, it, expect } from "vitest";
import { passwordScore } from "../utils/password.js";
import { calcTotals, FREE_SHIPPING_MIN, SHIPPING_FEE } from "../utils/pricing.js";
import { discountFor, validateCoupon } from "../utils/coupons.js";
import { stockOf, stockLabel } from "../utils/stock.js";
import { formatPrice, discountPercent } from "../utils/format.js";
import { searchProducts } from "../utils/search.js";

describe("passwordScore", () => {
  it("rates empty and short passwords low", () => {
    expect(passwordScore("")).toBe(0);
    expect(passwordScore("Ab1!")).toBe(1);
  });
  it("rates a long mixed password as strong", () => {
    expect(passwordScore("Sup3r$ecret")).toBe(4);
  });
});

describe("coupons", () => {
  it("calculates percent discount with a cap", () => {
    expect(discountFor({ type: "percent", value: 10, max: 300, min: 0 }, 1000)).toBe(100);
    expect(discountFor({ type: "percent", value: 10, max: 300, min: 0 }, 9000)).toBe(300);
  });
  it("ignores coupons below the minimum", () => {
    expect(discountFor({ type: "flat", value: 100, min: 999 }, 500)).toBe(0);
  });
  it("rejects unknown, disabled and expired coupons", () => {
    const list = [
      { code: "OFF", type: "flat", value: 10, min: 0, active: false },
      { code: "OLD", type: "flat", value: 10, min: 0, expires: "2020-01-01" },
      { code: "OK", type: "flat", value: 10, min: 0 },
    ];
    expect(validateCoupon("nope", 100, list).ok).toBe(false);
    expect(validateCoupon("off", 100, list).ok).toBe(false);
    expect(validateCoupon("old", 100, list).ok).toBe(false);
    expect(validateCoupon("ok", 100, list).ok).toBe(true);
  });
});

describe("calcTotals", () => {
  it("charges shipping below the free-shipping minimum", () => {
    expect(calcTotals(500).shipping).toBe(SHIPPING_FEE);
  });
  it("is free at or above the minimum", () => {
    expect(calcTotals(FREE_SHIPPING_MIN).shipping).toBe(0);
  });
  it("applies a shipping coupon", () => {
    expect(calcTotals(500, { type: "shipping", min: 0 }).shipping).toBe(0);
  });
  it("subtracts the discount from the payable amount", () => {
    expect(calcTotals(1000, { type: "flat", value: 100, min: 0 }).payable).toBe(900);
  });
});

describe("stock", () => {
  it("reads explicit stock and falls back to a default", () => {
    expect(stockOf({ id: 99999, stock: 3 })).toBe(3);
    expect(stockOf({ id: 99999 })).toBe(25);
  });
  it("labels low and zero stock", () => {
    expect(stockLabel({ stock: 0 }).text).toBe("Out of stock");
    expect(stockLabel({ stock: 2 }).text).toBe("Only 2 left");
    expect(stockLabel({ stock: 50 }).text).toBe("In stock");
  });
});

describe("format", () => {
  it("formats rupees with Indian grouping", () => {
    expect(formatPrice(123456)).toBe("₹1,23,456");
  });
  it("computes discount percent", () => {
    expect(discountPercent(750, 1000)).toBe(25);
    expect(discountPercent(1000, 1000)).toBe(0);
  });
});

describe("searchProducts", () => {
  const items = [
    { id: 1, name: "Red Shirt", category: "Fashion", rating: 4 },
    { id: 2, name: "Shirt Box", category: "Home", rating: 5 },
    { id: 3, name: "Lamp", category: "Home", rating: 3 },
  ];
  it("returns nothing for an empty query", () => {
    expect(searchProducts(items, "  ")).toEqual([]);
  });
  it("ranks names that start with the query first", () => {
    expect(searchProducts(items, "shirt").map((p) => p.id)).toEqual([2, 1]);
  });
});
