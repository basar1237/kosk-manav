'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { UNITS, type Unit } from '@/shared/constants'
import type { BulkTier, PricingLine } from '@/shared/pricing'

export type CartItem = {
  productId: number | string
  slug: string
  name: string
  unit: Unit
  price: number
  emoji?: string | null
  image?: string | null
  weightPerUnitKg?: number | null
  bulkTiers?: BulkTier[] | null
  quantity: number
}

type CartState = {
  items: CartItem[]
  couponCode: string
  forceCar: boolean
  add: (item: Omit<CartItem, 'quantity'>, qty?: number) => void
  setQty: (productId: CartItem['productId'], qty: number) => void
  increment: (productId: CartItem['productId'], dir: 1 | -1) => void
  remove: (productId: CartItem['productId']) => void
  clear: () => void
  setCoupon: (code: string) => void
  setForceCar: (v: boolean) => void
}

const roundQty = (n: number) => Math.round(n * 100) / 100

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: '',
      forceCar: false,
      add: (item, qty) => {
        const step = UNITS[item.unit]?.min ?? 1
        const amount = qty ?? step
        const existing = get().items.find((i) => i.productId === item.productId)
        if (existing) {
          set({ items: get().items.map((i) => (i.productId === item.productId ? { ...i, ...item, quantity: roundQty(i.quantity + amount) } : i)) })
        } else {
          set({ items: [...get().items, { ...item, quantity: amount }] })
        }
      },
      setQty: (productId, qty) =>
        set({
          items: qty <= 0 ? get().items.filter((i) => i.productId !== productId) : get().items.map((i) => (i.productId === productId ? { ...i, quantity: roundQty(qty) } : i)),
        }),
      increment: (productId, dir) => {
        const item = get().items.find((i) => i.productId === productId)
        if (!item) return
        const step = UNITS[item.unit]?.step ?? 1
        const min = UNITS[item.unit]?.min ?? 1
        const next = roundQty(item.quantity + dir * step)
        get().setQty(productId, next < min ? 0 : next)
      },
      remove: (productId) => set({ items: get().items.filter((i) => i.productId !== productId) }),
      clear: () => set({ items: [], couponCode: '', forceCar: false }),
      setCoupon: (couponCode) => set({ couponCode }),
      setForceCar: (forceCar) => set({ forceCar }),
    }),
    { name: 'kosk-cart' },
  ),
)

export const toPricingLines = (items: CartItem[]): PricingLine[] =>
  items.map((i) => ({
    productId: i.productId,
    name: i.name,
    unit: i.unit,
    unitPrice: i.price,
    quantity: i.quantity,
    weightPerUnitKg: i.weightPerUnitKg,
    bulkTiers: i.bulkTiers,
  }))
