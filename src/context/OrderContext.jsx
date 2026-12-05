import { createContext, useContext, useEffect, useMemo, useState } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { apiEnabled, attempt } from "../api/client.js";
import { ordersApi } from "../api/services.js";
import { useAuth } from "./AuthContext.jsx";
import { useProducts } from "./ProductContext.jsx";
import { payOrder } from "../api/payment.js";
import { withEvent } from "../utils/shipment.js";

const OrderContext = createContext(null);

export function OrderProvider({ children }) {
  const [localOrders, setLocalOrders] = useLocalStorage("shopnest_orders", []);
  const [apiOrders, setApiOrders] = useState([]);
  const { user } = useAuth();
  const { refresh: refreshProducts } = useProducts();
  const orders = apiEnabled ? apiOrders : localOrders;

  // API mode: load this user's orders (admins get everyone's) whenever the session changes.
  useEffect(() => {
    if (!apiEnabled) return;
    if (!user) return setApiOrders([]);
    attempt(ordersApi.list).then((r) => r.ok && setApiOrders(r.data));
  }, [user?.email, user?.role]);

  // API mode: swap one updated order in, and reload stock because the server changed it.
  const applyApi = async (call) => {
    const r = await attempt(call);
    if (r.ok) {
      setApiOrders((prev) => prev.map((o) => (o.id === r.data.id ? r.data : o)));
      refreshProducts();
    }
    return r.ok ? { ok: true } : r;
  };

  // Resolves to the saved order. In API mode a failure throws an Error with a readable message.
  const placeOrder = async ({ userEmail, items, total, coupon = null, discount = 0, address, payment, delivery = null }) => {
    if (apiEnabled) {
      const r = await attempt(() => ordersApi.create({ items, address, payment, delivery, coupon }));
      if (!r.ok) throw new Error(r.error);
      setApiOrders((prev) => [r.data, ...prev]);
      refreshProducts();
      return r.data;
    }
    const order = {
      id: "SN" + Date.now().toString().slice(-8),
      userEmail,
      items: items.map(({ id, name, emoji, price, qty }) => ({ id, name, emoji, price, qty })),
      total,
      coupon,
      discount,
      address,
      payment,
      paymentStatus: payment === "Cash on Delivery" ? "COD" : "Demo",
      delivery,
      status: "Placed",
      date: new Date().toISOString(),
      events: [{ status: "Placed", date: new Date().toISOString() }],
    };
    setLocalOrders((prev) => [order, ...prev]);
    return order;
  };

  const updateStatus = async (id, status) => {
    if (apiEnabled) {
      // Admins set any status; customers can only cancel their own order.
      return applyApi(() => (user?.role === "admin" ? ordersApi.setStatus(id, status) : ordersApi.cancel(id)));
    }
    setLocalOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const next = { ...o, status, ...(status === "Delivered" ? { deliveredAt: new Date().toISOString() } : {}) };
        return o.status === status ? next : withEvent(next, status);
      })
    );
    return { ok: true };
  };

  // Admin: attach courier and tracking ID to an order.
  const setShipment = async (id, shipment) => {
    if (apiEnabled) return applyApi(() => ordersApi.setShipment(id, shipment));
    const clean = { ...shipment, trackingId: shipment.trackingId.trim().toUpperCase(), addedAt: new Date().toISOString() };
    setLocalOrders((prev) =>
      prev.map((o) => (o.id === id ? withEvent({ ...o, shipment: clean }, o.status, `Tracking added: ${clean.courier} ${clean.trackingId}`) : o))
    );
    return { ok: true };
  };

  // API mode: pay for an order that is awaiting online payment, then reload orders from the server.
  const pay = async (order) => {
    const r = await payOrder(order, user);
    const fresh = await attempt(ordersApi.list);
    if (fresh.ok) setApiOrders(fresh.data);
    return r;
  };

  const requestReturn = async (id, reason) => {
    if (apiEnabled) return applyApi(() => ordersApi.requestReturn(id, reason));
    setLocalOrders((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, returnRequest: { reason, date: new Date().toISOString(), status: "Requested" } } : o
      )
    );
    return { ok: true };
  };

  // decision: "Approved" | "Rejected"
  const resolveReturn = async (id, decision) => {
    if (apiEnabled) return applyApi(() => ordersApi.resolveReturn(id, decision));
    setLocalOrders((prev) =>
      prev.map((o) => (o.id === id && o.returnRequest ? { ...o, returnRequest: { ...o.returnRequest, status: decision } } : o))
    );
    return { ok: true };
  };

  const value = useMemo(() => ({ orders, placeOrder, updateStatus, setShipment, pay, requestReturn, resolveReturn }), [orders, user?.role]);
  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export const useOrders = () => useContext(OrderContext);
