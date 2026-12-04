import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query'
import { api, toQueryString } from '../lib/api'
import type { PaymentMethod } from '../config/store'
import type { Bundle, CartQuote, Category, OrderInput, Paginated, Product, ProductQuery } from '../types'

/**
 * Capa de acceso a datos de la tienda. Las pantallas solo usan estos hooks;
 * si cambia la API, se ajusta únicamente este archivo.
 */

const MIN = 60_000

const productParams = (q: ProductQuery, page = 1, pageSize = 24) =>
  toQueryString({ category: q.category, q: q.search, brand: q.brands, use: q.useCase, max: q.maxPrice, sort: q.sort, page, pageSize })

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/api/categories'), staleTime: 10 * MIN })

export const useBrands = () => useQuery({ queryKey: ['brands'], queryFn: () => api<string[]>('/api/brands'), staleTime: 10 * MIN })

export const useBundles = () => useQuery({ queryKey: ['bundles'], queryFn: () => api<Bundle[]>('/api/bundles'), staleTime: 5 * MIN })

/** Una página de productos (home, asesor, venta cruzada). */
export const useProducts = (q: ProductQuery, pageSize = 24) =>
  useQuery({
    queryKey: ['products', q, pageSize],
    queryFn: () => api<Paginated<Product>>(`/api/products${productParams(q, 1, pageSize)}`),
    staleTime: MIN,
    placeholderData: keepPreviousData,
  })

/** Catálogo con "Cargar más" (paginado en el servidor, escala a miles de productos). */
export const useInfiniteProducts = (q: ProductQuery, pageSize = 24) =>
  useInfiniteQuery({
    queryKey: ['products-infinite', q, pageSize],
    queryFn: ({ pageParam }) => api<Paginated<Product>>(`/api/products${productParams(q, pageParam, pageSize)}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    staleTime: MIN,
    placeholderData: keepPreviousData,
  })

/** Productos por id (carrito, favoritos, comparador, vistos), en el mismo orden recibido. */
export const useProductsByIds = (ids: string[]) =>
  useQuery({
    queryKey: ['products-ids', [...ids].sort()],
    queryFn: () => api<Paginated<Product>>(`/api/products?ids=${ids.map(encodeURIComponent).join(',')}`),
    enabled: ids.length > 0,
    staleTime: MIN,
    placeholderData: keepPreviousData,
    select: (r) => {
      const map = new Map(r.items.map((p) => [p.id, p]))
      return ids.map((id) => map.get(id)).filter((p): p is Product => !!p)
    },
  })

export const useProduct = (slug: string) =>
  useQuery({
    queryKey: ['product', slug],
    queryFn: () => api<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`),
    staleTime: MIN,
    retry: (n, err) => (err as { status?: number }).status !== 404 && n < 2,
  })

export const useCartQuote = (input: Pick<OrderInput, 'items' | 'delivery'>) =>
  useQuery({
    queryKey: ['quote', input],
    queryFn: () => api<CartQuote>('/api/cart/quote', { method: 'POST', json: input }),
    enabled: input.items.length > 0,
    placeholderData: keepPreviousData,
    retry: false,
  })

export const usePlaceOrder = () =>
  useMutation({ mutationFn: (input: OrderInput) => api<{ code: string; total: number; status: string }>('/api/orders', { method: 'POST', json: input }) })

export const useSubscribe = () =>
  useMutation({ mutationFn: (email: string) => api<{ ok: true }>('/api/newsletter', { method: 'POST', json: { email } }) })

export const useSubmitReview = (productId: string) =>
  useMutation({
    mutationFn: (r: { author: string; rating: number; title: string; body: string }) =>
      api<{ message: string }>(`/api/products/${productId}/reviews`, { method: 'POST', json: r }),
  })

export const trackOrder = (code: string, phone: string) =>
  api<{ code: string; status: string; total: number; createdAt: string; delivery: string; paymentMethod: PaymentMethod; items: { name: string; quantity: number; unitPrice: number }[] }>(
    `/api/orders/track${toQueryString({ code, phone })}`,
  )
