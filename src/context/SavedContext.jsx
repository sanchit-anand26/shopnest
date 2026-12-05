import { createContext, useContext, useMemo } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";

const SavedContext = createContext(null);

// "Save for later": items parked outside the cart.
export function SavedProvider({ children }) {
  const [saved, setSaved] = useLocalStorage("shopnest_saved", []);

  const saveItem = (item) =>
    setSaved((prev) => (prev.some((i) => i.id === item.id) ? prev : [...prev, item]));
  const removeSaved = (id) => setSaved((prev) => prev.filter((i) => i.id !== id));

  const value = useMemo(() => ({ saved, saveItem, removeSaved }), [saved]);
  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export const useSaved = () => useContext(SavedContext);
