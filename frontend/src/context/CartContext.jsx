import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const CartContext = createContext(null);
const EMPTY = { items: [], item_count: 0, subtotal: 0 };

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  // Starts as true so pages wait for the first load instead of thinking the bag is empty
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) { setCart(EMPTY); setLoading(authLoading); return; }   // still checking the saved sign in? keep waiting
    setLoading(true);
    try { setCart(await api.get("/cart")); }
    catch { /* keep the old cart on a network error */ }
    finally { setLoading(false); }
  }, [user, authLoading]);

  useEffect(() => { refresh(); }, [refresh]);

  // Each action returns the new cart from the server, so the screen is always correct
  const addItem = useCallback(async (item) => setCart(await api.post("/cart/items", item)), []);
  const updateItem = useCallback(
    async (id, quantity) => setCart(await api.put(`/cart/items/${id}`, { quantity })), []);
  const removeItem = useCallback(async (id) => setCart(await api.del(`/cart/items/${id}`)), []);
  const clear = useCallback(() => setCart(EMPTY), []);

  const value = useMemo(
    () => ({ cart, loading, count: cart.item_count, refresh, addItem, updateItem, removeItem, clear }),
    [cart, loading, refresh, addItem, updateItem, removeItem, clear]
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}