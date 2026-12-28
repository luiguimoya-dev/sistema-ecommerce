import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, toQueryString } from '../lib/api'
import type { Paginated } from '../types'

// Datos que comparten el panel y la app del cotizador
export type PartType = 'cpu' | 'placa' | 'ram' | 'disco' | 'video' | 'gabinete' | 'fuente' | 'monitor' | 'teclado' | 'parlantes' | 'sistema' | 'extra'
/** Mismos nombres y orden que en la app */
export const PARTS: Record<PartType, string> = {
  cpu: 'Procesador', placa: 'Tarjeta madre', ram: 'Memoria RAM', disco: 'Almacenamiento', video: 'Tarjeta de video', gabinete: 'Gabinete',
  fuente: 'Fuente de poder', monitor: 'Monitor', teclado: 'Teclado y mouse', parlantes: 'Parlantes', sistema: 'Sistema operativo', extra: 'Extra',
}
export const PROGRAM_CATEGORIES = ['Oficina', 'Internet', 'Reuniones', 'Diseño y video', 'Música y películas', 'Utilidades']

export interface PcComponent { id: string; type: PartType; name: string; detail: string; price: number | null; socket: string | null; ramType: string | null; image: string | null }
export interface PcBuild { id: string; name: string; price: number; warrantyMonths: number; partIds: string[] }
export interface PcProgram { id: string; name: string; category: string; description: string; active: boolean }
export interface PcCatalog { version: number; components: PcComponent[]; builds: PcBuild[]; programs: PcProgram[] }

export type QuoteStatus = 'borrador' | 'enviada' | 'aceptada' | 'rechazada'
export const QUOTE_STATUS: Record<QuoteStatus, { label: string; tone: string }> = {
  borrador: { label: 'Borrador', tone: 'bg-paper text-ink-soft' },
  enviada: { label: 'Enviada', tone: 'bg-brand-soft text-brand-dark' },
  aceptada: { label: 'Aceptada', tone: 'bg-accent/25 text-ink' },
  rechazada: { label: 'Rechazada', tone: 'bg-line text-ink-soft' },
}
export interface Quote {
  id: string; number: number; type: 'escritorio' | 'laptop'; status: QuoteStatus; sellerName: string; storeName: string; customerName: string; phone: string
  buildName: string; basePrice: number; quantity: number; discount: number; total: number; validDays: number; warrantyMonths: number
  notes: string; createdAt: string; updatedAt: string
  items: { type: PartType | 'laptop'; name: string; detail: string; price: number; quantity: number; removed: boolean }[]
}
export const quoteCode = (n: number) => `COT-${String(n).padStart(5, '0')}`

export interface Seller { id: string; name: string; username: string | null; role: string; active: boolean; lastSeenAt: string | null; quotes: number }
export interface AppRelease { version: string; /** vence a los 15 minutos */ url: string; size: number; at: string }

export const useQuotes = (p: { q?: string; status?: string; seller?: string; page: number }) =>
  useQuery({ queryKey: ['admin', 'quotes', p], queryFn: () => api<Paginated<Quote>>(`/api/admin/quotes${toQueryString(p)}`), placeholderData: keepPreviousData, refetchInterval: 30_000 })
export const usePcCatalog = () => useQuery({ queryKey: ['admin', 'pc'], queryFn: () => api<PcCatalog>('/api/admin/pc') })
export const useSellers = () => useQuery({ queryKey: ['admin', 'sellers'], queryFn: () => api<Seller[]>('/api/admin/sellers') })
export const useAppRelease = () => useQuery({ queryKey: ['admin', 'app'], queryFn: () => api<{ release: AppRelease | null }>('/api/admin/app'), staleTime: 0, refetchInterval: 10 * 60_000, refetchOnWindowFocus: true })

/** Guardar, cambiar o borrar en el panel, y volver a leer la lista que cambió */
export function useCotizador<T = unknown>(list: 'quotes' | 'pc' | 'sellers' | 'app') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ path, method, json, body }: { path: string; method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'; json?: unknown; body?: BodyInit }) => api<T>(`/api/admin/${path}`, { method, json, body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', list] }),
  })
}
