import { createContext, useContext, useMemo } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import { useAuth } from "./AuthContext.jsx";

const AddressContext = createContext(null);

// Saved addresses are stored per user email: { "a@b.com": [address, ...] }
export function AddressProvider({ children }) {
  const { user } = useAuth();
  const [all, setAll] = useLocalStorage("shopnest_addresses", {});
  const email = user?.email;
  const addresses = (email && all[email]) || [];

  const save = (updater) => {
    if (!email) return;
    setAll((prev) => ({ ...prev, [email]: updater(prev[email] || []) }));
  };

  // The first address is always the default. Returns the saved address.
  const addAddress = (data) => {
    const id = String(Date.now());
    const makeDefault = data.isDefault || addresses.length === 0;
    const address = { ...data, id, isDefault: makeDefault };
    save((list) => [...(makeDefault ? list.map((a) => ({ ...a, isDefault: false })) : list), address]);
    return address;
  };

  const updateAddress = (id, data) =>
    save((list) =>
      list.map((a) => {
        if (a.id === id) return { ...a, ...data, isDefault: data.isDefault ?? a.isDefault };
        return data.isDefault ? { ...a, isDefault: false } : a;
      })
    );

  const removeAddress = (id) =>
    save((list) => {
      const rest = list.filter((a) => a.id !== id);
      if (rest.length > 0 && !rest.some((a) => a.isDefault)) rest[0] = { ...rest[0], isDefault: true };
      return rest;
    });

  const setDefault = (id) => save((list) => list.map((a) => ({ ...a, isDefault: a.id === id })));

  const value = useMemo(
    () => ({ addresses, addAddress, updateAddress, removeAddress, setDefault }),
    [all, email]
  );
  return <AddressContext.Provider value={value}>{children}</AddressContext.Provider>;
}

export const useAddresses = () => useContext(AddressContext);
