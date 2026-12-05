import { createContext, useContext, useMemo } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { coupons as seed } from "../data/coupons.js";
import { isUsable } from "../utils/coupons.js";

const CouponContext = createContext(null);

export function CouponProvider({ children }) {
  const [coupons, setCoupons] = useLocalStorage("shopnest_coupons", seed);

  const addCoupon = (data) => {
    const code = data.code.trim().toUpperCase();
    if (!code) return { ok: false, error: "Enter a coupon code." };
    if (coupons.some((c) => c.code === code)) return { ok: false, error: "That code already exists." };
    setCoupons((prev) => [...prev, { ...data, code, active: true }]);
    return { ok: true };
  };

  const toggleCoupon = (code) =>
    setCoupons((prev) => prev.map((c) => (c.code === code ? { ...c, active: c.active === false } : c)));

  const deleteCoupon = (code) => setCoupons((prev) => prev.filter((c) => c.code !== code));

  const value = useMemo(
    () => ({ coupons, available: coupons.filter((c) => isUsable(c)), addCoupon, toggleCoupon, deleteCoupon }),
    [coupons]
  );
  return <CouponContext.Provider value={value}>{children}</CouponContext.Provider>;
}

export const useCoupons = () => useContext(CouponContext);
