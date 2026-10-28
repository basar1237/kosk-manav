// Sepet: cihazda kalıcı (AsyncStorage). Fiyatlar sadece önizleme; asıl tutar /api/orders/quote'tan gelir.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Unit } from '@shared/constants';
import { round2 } from '@shared/pricing';

import { mediaUrl } from '@/api/client';
import type { ID, Product } from '@/api/types';
import { unitStep } from '@/utils/format';

export type CartItem = {
  productId: ID;
  name: string;
  unit: Unit;
  price: number;
  emoji?: string | null;
  imageUrl?: string | null;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  couponCode: string;
  forceCar: boolean;
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: ID, quantity: number) => void;
  increment: (productId: ID) => void;
  decrement: (productId: ID) => void;
  remove: (productId: ID) => void;
  clear: () => void;
  setCoupon: (code: string) => void;
  setForceCar: (v: boolean) => void;
};

const same = (a: ID, b: ID) => String(a) === String(b);

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: '',
      forceCar: false,
      add: (product, quantity) => {
        const step = unitStep(product.unit);
        const qty = quantity ?? step.min;
        const existing = get().items.find((i) => same(i.productId, product.id));
        if (existing) {
          get().setQuantity(product.id, existing.quantity + qty);
          return;
        }
        const firstImage = product.images?.[0];
        set({
          items: [
            ...get().items,
            {
              productId: product.id,
              name: product.name,
              unit: product.unit,
              price: product.price,
              emoji: product.emoji,
              imageUrl: mediaUrl(typeof firstImage === 'object' ? firstImage : null, 'thumbnail'),
              quantity: round2(Math.max(step.min, qty)),
            },
          ],
        });
      },
      setQuantity: (productId, quantity) => {
        set({
          items: get()
            .items.map((i) => {
              if (!same(i.productId, productId)) return i;
              const { min, step } = unitStep(i.unit);
              // Adıma yuvarla (ör. 0,5 kg)
              const snapped = round2(Math.round(quantity / step) * step);
              return { ...i, quantity: snapped < min ? 0 : snapped };
            })
            .filter((i) => i.quantity > 0),
        });
      },
      increment: (productId) => {
        const item = get().items.find((i) => same(i.productId, productId));
        if (item) get().setQuantity(productId, item.quantity + unitStep(item.unit).step);
      },
      decrement: (productId) => {
        const item = get().items.find((i) => same(i.productId, productId));
        if (item) get().setQuantity(productId, item.quantity - unitStep(item.unit).step);
      },
      remove: (productId) => set({ items: get().items.filter((i) => !same(i.productId, productId)) }),
      clear: () => set({ items: [], couponCode: '', forceCar: false }),
      setCoupon: (couponCode) => set({ couponCode: couponCode.toUpperCase().trim() }),
      setForceCar: (forceCar) => set({ forceCar }),
    }),
    {
      name: 'km.cart.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ items: s.items, couponCode: s.couponCode, forceCar: s.forceCar }),
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.length;
export const cartPreviewSubtotal = (items: CartItem[]) => round2(items.reduce((s, i) => s + i.price * i.quantity, 0));
