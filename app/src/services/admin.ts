import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString } from '../lib/api'
import type { Order, OrderStatus, Paginated, Product } from '../types'

export interface Stats {
  revenue: number
  orders: number
  avgTicket: number
  byStatus: Partial<Record<OrderStatus, number>>
  daily: { date: string; total: number; orders: number }[]
  lowStock: { id: string; name: string; stock: number; slug: string }[]
  topProducts: { productId: string; name: string; units: number }[]
  pendingReviews: number
  subscribers: number
}

export interface AdminReview {
  id: string; productId: string; author: string; rating: number; title: string; body: string
  verified: boolean; approved: boolean; createdAt: string; product: { name: string; slug: string }
}

export type ProductInput = Omit<Product, 'id' | 'rating' | 'reviewCount' | 'reviews' | 'createdAt' | 'compareAtPrice' | 'shape' | 'costUsd' | 'marginPct'> & {
  compareAtPrice: number | null
  costUsd: number | null
  marginPct: number | null
  shape: Product['shape'] | null
}

// ===== Precios en dólares (privado) =====
export interface PricingSettings { mode: 'auto' | 'manual'; manualRate: number; minRate: number; defaultMarginPct: number }
export interface PricingStatus {
  settings: PricingSettings
  market: { rate: number; source: string; at: string } | null
  history: { date: string; rate: number }[]
  withCost: number
  roundTo: number
  rate: number
  reason: 'min' | 'auto' | 'manual'
}
export const usePricing = () => useQuery({ queryKey: ['admin', 'pricing'], queryFn: () => api<PricingStatus>('/api/admin/pricing') })
/** Igual que el servidor: costo × cambio × (1 + ganancia), hacia arriba a 50 (termina en 00 o 50) */
export const salePrice = (costUsd: number, marginPct: number, rate: number) =>
  Math.ceil(Math.round(costUsd * rate * (1 + marginPct / 100) * 100) / 100 / 50) * 50
export const rateText = (n: number) => n.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Resumen del panel. Se consulta cada 20 s (también con la pestaña en segundo plano) para avisar de pedidos nuevos */
export const useStats = (enabled = true) =>
  useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api<Stats>('/api/admin/stats'), refetchInterval: 20_000, refetchIntervalInBackground: true, enabled })

export const useAdminProducts = (p: { q?: string; category?: string; status?: string; page: number }) =>
  useQuery({ queryKey: ['admin', 'products', p], queryFn: () => api<Paginated<Product>>(`/api/admin/products${toQueryString(p)}`), placeholderData: keepPreviousData })

/** Todos los productos (publicados y ocultos), por nombre */
export const useAllAdminProducts = () =>
  useQuery({
    queryKey: ['admin', 'products', 'all'],
    queryFn: async () => {
      const items: Product[] = []
      for (let page = 1; ; page++) {
        const r = await api<Paginated<Product>>(`/api/admin/products${toQueryString({ page, pageSize: 100 })}`)
        items.push(...r.items)
        if (!r.items.length || items.length >= r.total) break
      }
      return [...new Map(items.map((p) => [p.id, p])).values()].sort((a, b) => a.name.localeCompare(b.name, 'es'))
    },
  })

export const useAdminProduct = (id?: string) =>
  useQuery({ queryKey: ['admin', 'product', id], queryFn: () => api<Product>(`/api/admin/products/${id}`), enabled: !!id })

export const useAdminOrders = (p: { q?: string; status?: string; page: number }) =>
  useQuery({ queryKey: ['admin', 'orders', p], queryFn: () => api<Paginated<Order>>(`/api/admin/orders${toQueryString(p)}`), placeholderData: keepPreviousData, refetchInterval: 30_000 })

export const useAdminReviews = (p: { status: string; page: number }) =>
  useQuery({ queryKey: ['admin', 'reviews', p], queryFn: () => api<Paginated<AdminReview>>(`/api/admin/reviews${toQueryString(p)}`), placeholderData: keepPreviousData })

export const useSubscribers = () =>
  useQuery({ queryKey: ['admin', 'subscribers'], queryFn: () => api<{ id: string; email: string; createdAt: string }[]>('/api/admin/subscribers') })

/** Tras cualquier cambio en el panel se refrescan también los datos de la tienda. */
export function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['admin'] })
    for (const k of ['products', 'products-infinite', 'products-ids', 'product', 'bundles', 'brands', 'categories']) qc.invalidateQueries({ queryKey: [k] })
  }
}

export function useSaveProduct() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: ProductInput }) =>
      id ? api<Product>(`/api/admin/products/${id}`, { method: 'PUT', json: data }) : api<Product>('/api/admin/products', { method: 'POST', json: data }),
    onSuccess: invalidate,
  })
}

export function usePatchProduct() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; stock?: number; price?: number; active?: boolean }) => api<Product>(`/api/admin/products/${id}`, { method: 'PATCH', json: data }),
    onSuccess: invalidate,
  })
}

export function useDeleteProduct() {
  const invalidate = useInvalidate()
  return useMutation({ mutationFn: (id: string) => api<{ archived?: boolean; deleted?: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }), onSuccess: invalidate })
}

export function useSetOrderStatus() {
  const invalidate = useInvalidate()
  return useMutation({ mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => api<Order>(`/api/admin/orders/${id}`, { method: 'PATCH', json: { status } }), onSuccess: invalidate })
}

export function useModerateReview() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'hide' | 'delete' }) =>
      action === 'delete'
        ? api(`/api/admin/reviews/${id}`, { method: 'DELETE' })
        : api(`/api/admin/reviews/${id}`, { method: 'PATCH', json: { approved: action === 'approve' } }),
    onSuccess: invalidate,
  })
}

/** Sube una imagen; el servidor la convierte a WebP. exact = sin pérdida (QR de pago y logo) */
export const uploadImage = async (file: File, opts: { exact?: boolean } = {}) => {
  const body = new FormData()
  body.append('file', file)
  return api<{ url: string; bytes: number; originalBytes: number }>(`/api/admin/uploads${opts.exact ? '?exacto=1' : ''}`, { method: 'POST', body })
}

export const changePassword = (current: string, next: string) => api<{ ok: true; token: string }>('/api/auth/password', { method: 'POST', json: { current, next } })
export const changeUsername = (current: string, username: string) => api<{ ok: true; username: string }>('/api/auth/username', { method: 'POST', json: { current, username } })

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: string }> = {
  PENDIENTE: { label: 'Pendiente', tone: 'bg-sun/20 text-[#8a5a00]' },
  PAGADO: { label: 'Pagado', tone: 'bg-brand-soft text-brand-dark' },
  ENVIADO: { label: 'Enviado', tone: 'bg-[#dff4f2] text-[#0b6b67]' },
  ENTREGADO: { label: 'Entregado', tone: 'bg-mint/15 text-[#0a7a58]' },
  CANCELADO: { label: 'Cancelado', tone: 'bg-hot/10 text-hot' },
}

export const PAYMENT_LABEL: Record<string, string> = { qr: 'QR', transfer: 'Transferencia', cod: 'Contra entrega' }
