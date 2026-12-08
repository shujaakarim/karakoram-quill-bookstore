import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { productsApi } from "../api/client";

const CART_STORAGE_KEY = "shuja_book_store_cart_v1";
const CartContext = createContext(null);

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => Number.isInteger(item?.productId) && Number.isInteger(item?.quantity) && item.quantity > 0)
      .map((item) => ({ productId: item.productId, quantity: item.quantity }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readStoredCart());
  const [hydratedItems, setHydratedItems] = useState([]);
  const [hydrating, setHydrating] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const refreshCart = useCallback(async () => {
    if (items.length === 0) {
      setHydratedItems([]);
      return;
    }
    setHydrating(true);
    try {
      const results = await Promise.all(
        items.map(async ({ productId, quantity }) => {
          try {
            const product = await productsApi.get(productId);
            return {
              productId,
              quantity: Math.min(quantity, Math.max(product.stock, 1)),
              requestedQuantity: quantity,
              product,
              unavailable: product.stock === 0,
              missing: false,
            };
          } catch (err) {
            return {
              productId,
              quantity,
              requestedQuantity: quantity,
              product: null,
              unavailable: true,
              missing: err?.status === 404,
            };
          }
        })
      );
      setHydratedItems(results);
    } finally {
      setHydrating(false);
    }
  }, [items]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = (productId, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { productId, quantity: qty }];
    });
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearCart = () => setItems([]);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = hydratedItems.reduce((sum, entry) => {
    if (!entry.product || entry.unavailable) return sum;
    return sum + Number(entry.product.price) * entry.quantity;
  }, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        hydratedItems,
        hydrating,
        itemCount,
        subtotal,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
