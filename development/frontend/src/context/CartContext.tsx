import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Cat } from '../types/kmerch';

const STORAGE_KEY = 'kmerch_cart_v1';

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  breed: string;
  age_months: number;
  gender: 'Jantan' | 'Betina';
  price_idr: number;
  primary_photo_url: string;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  totalIDR: number;
  addCat: (cat: Cat) => boolean;
  removeCat: (catId: string) => void;
  clearCart: () => void;
  hasCat: (catId: string) => boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const value = useMemo<CartContextValue>(() => {
    const hasCat = (catId: string) => items.some((item) => item.id === catId);

    const addCat = (cat: Cat) => {
      if (cat.status !== 'AVAILABLE') return false;
      if (items.some((item) => item.id === cat.id)) return false;
      setItems((prev) => [
        ...prev,
        {
          id: cat.id,
          slug: cat.slug,
          name: cat.name,
          breed: cat.breed,
          age_months: cat.age_months,
          gender: cat.gender,
          price_idr: cat.price_idr,
          primary_photo_url: cat.primary_photo_url,
        },
      ]);
      return true;
    };

    const removeCat = (catId: string) => {
      setItems((prev) => prev.filter((item) => item.id !== catId));
    };

    const clearCart = () => setItems([]);

    const totalIDR = items.reduce((sum, item) => sum + item.price_idr, 0);

    return {
      items,
      count: items.length,
      totalIDR,
      addCat,
      removeCat,
      clearCart,
      hasCat,
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
