import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { products as seed } from "../data/products.js";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { computeBadges } from "../utils/badges.js";
import { stockOf } from "../utils/stock.js";
import { apiEnabled, attempt } from "../api/client.js";
import { productPayload, productsApi } from "../api/services.js";

const ProductContext = createContext(null);

export function ProductProvider({ children }) {
  const [products, setProducts] = useLocalStorage("shopnest_products", seed);
  const [search, setSearch] = useState("");

  // API mode: the server is the source of truth for products and stock.
  const refresh = useCallback(async () => {
    if (!apiEnabled) return;
    const r = await attempt(productsApi.list);
    if (r.ok) setProducts(r.data);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const getProduct = (id) => products.find((p) => p.id === Number(id));

  const addProduct = async (data) => {
    if (apiEnabled) {
      const r = await attempt(() => productsApi.create(productPayload(data)));
      if (r.ok) await refresh();
      return r;
    }
    addLocal(data);
    return { ok: true };
  };

  const addLocal = (data) =>
    setProducts((prev) => [
      ...prev,
      { ...data, id: Math.max(0, ...prev.map((p) => p.id)) + 1, rating: 4, reviews: 0 },
    ]);

  // Lowers stock after an order is placed (items: [{ id, qty }]).
  const reduceStock = (items) =>
    !apiEnabled &&
    setProducts((prev) =>
      prev.map((p) => {
        const it = items.find((i) => i.id === p.id);
        return it ? { ...p, stock: Math.max(0, stockOf(p) - it.qty) } : p;
      })
    );

  // Puts stock back when an order is cancelled.
  const restockItems = (items) =>
    !apiEnabled &&
    setProducts((prev) =>
      prev.map((p) => {
        const it = items.find((i) => i.id === p.id);
        return it ? { ...p, stock: stockOf(p) + it.qty } : p;
      })
    );

  const updateProduct = async (id, data) => {
    if (apiEnabled) {
      const r = await attempt(() => productsApi.update(id, productPayload(data)));
      if (r.ok) await refresh();
      return r;
    }
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
    return { ok: true };
  };

  const deleteProduct = async (id) => {
    if (apiEnabled) {
      const r = await attempt(() => productsApi.remove(id));
      if (r.ok) await refresh();
      return r;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    return { ok: true };
  };

  const value = useMemo(
    () => ({
      products,
      badges: computeBadges(products),
      search,
      setSearch,
      getProduct,
      addProduct,
      updateProduct,
      deleteProduct,
      reduceStock,
      restockItems,
      refresh,
    }),
    [products, search, refresh]
  );
  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}

export const useProducts = () => useContext(ProductContext);
