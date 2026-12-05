import { createContext, useContext, useMemo } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";

const OrderContext = createContext(null);

export function OrderProvider({ children }) {
  const [orders, setOrders] = useLocalStorage("shopnest_orders", []);

  const placeOrder = ({ userEmail, items, total, coupon = null, discount = 0, address, payment, delivery = null }) => {
    const order = {
      id: "SN" + Date.now().toString().slice(-8),
      userEmail,
      items: items.map(({ id, name, emoji, price, qty }) => ({ id, name, emoji, price, qty })),
      total,
      coupon,
      discount,
      address,
      payment,
      delivery,
      status: "Placed",
      date: new Date().toISOString(),
    };
    setOrders((prev) => [order, ...prev]);
    return order;
  };

  const updateStatus = (id, status) =>
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, status, ...(status === "Delivered" ? { deliveredAt: new Date().toISOString() } : {}) } : o
      )
    );

  const requestReturn = (id, reason) =>
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id ? { ...o, returnRequest: { reason, date: new Date().toISOString(), status: "Requested" } } : o
      )
    );

  // decision: "Approved" | "Rejected"
  const resolveReturn = (id, decision) =>
    setOrders((prev) =>
      prev.map((o) => (o.id === id && o.returnRequest ? { ...o, returnRequest: { ...o.returnRequest, status: decision } } : o))
    );

  const value = useMemo(() => ({ orders, placeOrder, updateStatus, requestReturn, resolveReturn }), [orders]);
  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export const useOrders = () => useContext(OrderContext);
