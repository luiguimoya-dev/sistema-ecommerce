import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { money } from '../lib/format'
import type { PartType } from './cotizador'

// «Arma tu PC»: usa los componentes y equipos base de «Precios de PC», con las mismas reglas que la app móvil
export interface Part { id: string; type: PartType; name: string; detail: string; price: number | null; socket: string | null; ramType: string | null; photo: string | null }
export interface Build { id: string; name: string; price: number; warrantyMonths: number; partIds: string[] }
export interface PcData { components: Part[]; builds: Build[] }

export const usePc = () => useQuery({ queryKey: ['pc'], queryFn: () => api<PcData>('/api/pc'), staleTime: 60_000 })
export interface CatalogFile { id: string; name: string; count: number }
export const useCatalogFiles = (enabled: boolean) => useQuery({ queryKey: ['catalogos'], queryFn: () => api<CatalogFile[]>('/api/catalogos'), staleTime: 60_000, enabled })

/** Lo elegido en un lugar de la PC. `includedId`: la parte que ya venía en el equipo base. `part` vacío: se quitó */
export interface Slot { part: Part | null; includedId?: string }
export type Slots = Partial<Record<PartType, Slot>>

/** Cuánto suma al total. `null`: la tienda todavía no puso ese precio, así que se confirma por WhatsApp */
export function amountOf(part: Part | null, includedId: string | undefined, all: Part[]): number | null {
  if (!includedId) return part ? part.price : 0
  if (part?.id === includedId) return 0
  const ref = all.find((c) => c.id === includedId)?.price ?? null
  if (ref === null) return null
  return part ? (part.price === null ? null : part.price - ref) : -ref
}
export const change = (n: number) => (n === 0 ? 'Mismo precio' : `${n > 0 ? '+' : '−'} ${money(Math.abs(n))}`)
export const PENDING = 'Por confirmar'

export const partsOf = (b: Build, all: Part[]) => b.partIds.map((id) => all.find((c) => c.id === id)).filter((p): p is Part => !!p)

/** Avisos de compatibilidad entre procesador, tarjeta madre y memoria */
export function conflicts(cpu?: Part | null, board?: Part | null, ram?: Part | null) {
  const out: string[] = []
  if (cpu?.socket && board?.socket && cpu.socket !== board.socket) out.push(`El procesador usa ${cpu.socket} y la tarjeta madre es ${board.socket}: no son compatibles.`)
  if (ram?.ramType && board?.ramType && ram.ramType !== board.ramType) out.push(`La memoria es ${ram.ramType} y la tarjeta madre usa ${board.ramType}: no son compatibles.`)
  return out
}
