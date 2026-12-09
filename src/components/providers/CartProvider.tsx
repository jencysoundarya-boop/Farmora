"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  unit: string;
  price: number;
  bulkPrice?: number | null;
  bulkMinQty: number;
  stockQty: number;
  image: string;
  farmName: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  district: string;
  setDistrict: (d: string) => void;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  totalCount: number;
  getSubtotal: (isBusinessBuyer: boolean) => number;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [district, setDistrict] = useState<string>("Coimbatore");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("farmora_cart");
      if (saved) setItems(JSON.parse(saved));
      const savedDistrict = localStorage.getItem("farmora_district");
      if (savedDistrict) setDistrict(savedDistrict);
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("farmora_cart", JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem("farmora_district", district);
  }, [district, hydrated]);

  const addItem = (item: Omit<CartItem, "quantity">, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) {
        const nextQty = Math.min(item.stockQty, existing.quantity + qty);
        return prev.map((i) =>
          i.productId === item.productId ? { ...i, quantity: nextQty } : i
        );
      }
      return [...prev, { ...item, quantity: Math.min(item.stockQty, qty) }];
    });
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, quantity: Math.min(i.stockQty, qty) }
          : i
      )
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const getSubtotal = (isBusinessBuyer: boolean) => {
    return items.reduce((sum, i) => {
      const unitPrice =
        isBusinessBuyer && i.bulkPrice && i.quantity >= i.bulkMinQty
          ? i.bulkPrice
          : i.price;
      return sum + unitPrice * i.quantity;
    }, 0);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        district,
        setDistrict,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalCount,
        getSubtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
