import { createContext, useContext, useEffect, useMemo, useState } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { coupons as seed } from "../data/coupons.js";
import { isUsable } from "../utils/coupons.js";
import { apiEnabled, attempt } from "../api/client.js";
import { couponsApi } from "../api/services.js";
import { useAuth } from "./AuthContext.jsx";

const CouponContext = createContext(null);

export function CouponProvider({ children }) {
  const [localCoupons, setLocalCoupons] = useLocalStorage("shopnest_coupons", seed);
  const [apiCoupons, setApiCoupons] = useState([]);
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const coupons = apiEnabled ? apiCoupons : localCoupons;

  // API mode: admins see every coupon, everyone else only the usable ones.
  const refresh = async () => {
    if (!apiEnabled) return;
    const r = await attempt(isAdmin ? couponsApi.listAll : couponsApi.listPublic);
    if (r.ok) setApiCoupons(r.data);
  };
  useEffect(() => { refresh(); }, [isAdmin]);

  const addCoupon = async (data) => {
    const code = data.code.trim().toUpperCase();
    if (!code) return { ok: false, error: "Enter a coupon code." };
    if (apiEnabled) {
      const r = await attempt(() => couponsApi.create({ ...data, code }));
      if (r.ok) await refresh();
      return r.ok ? { ok: true } : r;
    }
    if (localCoupons.some((c) => c.code === code)) return { ok: false, error: "That code already exists." };
    setLocalCoupons((prev) => [...prev, { ...data, code, active: true }]);
    return { ok: true };
  };

  const toggleCoupon = async (code) => {
    if (apiEnabled) {
      await attempt(() => couponsApi.toggle(code));
      return refresh();
    }
    setLocalCoupons((prev) => prev.map((c) => (c.code === code ? { ...c, active: c.active === false } : c)));
  };

  const deleteCoupon = async (code) => {
    if (apiEnabled) {
      await attempt(() => couponsApi.remove(code));
      return refresh();
    }
    setLocalCoupons((prev) => prev.filter((c) => c.code !== code));
  };

  const value = useMemo(
    () => ({ coupons, available: coupons.filter((c) => isUsable(c)), addCoupon, toggleCoupon, deleteCoupon }),
    [coupons]
  );
  return <CouponContext.Provider value={value}>{children}</CouponContext.Provider>;
}

export const useCoupons = () => useContext(CouponContext);
