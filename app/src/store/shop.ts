import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem, Product } from '../types'

export function unitPrice(p: Product, selections: Record<string, string>) {
  return p.variants.reduce((sum, g) => sum + (g.options.find((o) => o.label === selections[g.name])?.priceDelta ?? 0), p.price)
}

export const defaultSelections = (p: Product) =>
  Object.fromEntries(p.variants.map((g) => [g.name, g.options[0].label])) as Record<string, string>

interface CartState {
  items: CartItem[]
  open: boolean
  add: (p: Product, selections?: Record<string, string>, qty?: number) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  clear: () => void
  setOpen: (open: boolean) => void
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      add: (p, selections = defaultSelections(p), qty = 1) =>
        set((s) => {
          const key = `${p.id}|${Object.values(selections).join('|')}`
          const existing = s.items.find((i) => i.key === key)
          const items = existing
            ? s.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(i.quantity + qty, p.stock) } : i))
            : [...s.items, { key, productId: p.id, name: p.name, price: unitPrice(p, selections), quantity: qty, selections }]
          return { items, open: true }
        }),
      setQty: (key, qty) => set((s) => ({ items: s.items.map((i) => (i.key === key ? { ...i, quantity: Math.max(1, qty) } : i)) })),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ open }),
    }),
    { name: 'cart', partialize: (s) => ({ items: s.items }) },
  ),
)

export const cartTotals = (items: CartItem[]) => ({
  count: items.reduce((n, i) => n + i.quantity, 0),
  subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
})

interface ListsState {
  wishlist: string[]
  compare: string[]
  recent: string[]
  toggleWish: (id: string) => void
  toggleCompare: (id: string) => void
  clearCompare: () => void
  viewed: (id: string) => void
}

export const MAX_COMPARE = 3

export const useLists = create<ListsState>()(
  persist(
    (set) => ({
      wishlist: [],
      compare: [],
      recent: [],
      toggleWish: (id) => set((s) => ({ wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id] })),
      toggleCompare: (id) =>
        set((s) => ({
          compare: s.compare.includes(id) ? s.compare.filter((x) => x !== id) : [...s.compare, id].slice(-MAX_COMPARE),
        })),
      clearCompare: () => set({ compare: [] }),
      viewed: (id) => set((s) => ({ recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 8) })),
    }),
    { name: 'lists' },
  ),
)
