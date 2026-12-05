import { z } from 'zod'
import { db } from './db.js'

/**
 * Precios en bolivianos a partir del costo en dólares.
 *   precio = costo USD × tipo de cambio × (1 + ganancia %), redondeado hacia arriba a 50 (termina en 00 o 50).
 * Tipo de cambio: el paralelo del día (o uno manual), nunca menor al mínimo (la tienda compró a 12,15).
 * Todo esto es PRIVADO: solo lo ve el panel. Las rutas públicas no exponen costo ni ganancia.
 */
export const pricingSchema = z.object({
  mode: z.enum(['auto', 'manual']),
  manualRate: z.number().min(1).max(100),
  minRate: z.number().min(1).max(100),
  defaultMarginPct: z.number().min(0).max(500),
})
export type PricingSettings = z.infer<typeof pricingSchema>

const DEFAULT_PRICING: PricingSettings = { mode: 'auto', manualRate: 12.15, minRate: 12.15, defaultMarginPct: 20 }
export const ROUND_TO = 50

type Market = { rate: number; source: string; at: string }
type HistoryDay = { date: string; rate: number }

async function read<T>(key: string, fallback: T): Promise<T> {
  const row = await db.setting.findUnique({ where: { key } })
  try { return row ? { ...fallback, ...JSON.parse(row.value) } : fallback } catch { return fallback }
}
async function write(key: string, value: unknown) {
  const v = JSON.stringify(value)
  await db.setting.upsert({ where: { key }, update: { value: v }, create: { key, value: v } })
}

export const getPricing = () => read<PricingSettings>('pricing', DEFAULT_PRICING)
const getMarket = async () => (await db.setting.findUnique({ where: { key: 'dolar-paralelo' } }))?.value
const parseMarket = (v?: string): Market | null => { try { return v ? JSON.parse(v) : null } catch { return null } }
const getHistory = async () => {
  const row = await db.setting.findUnique({ where: { key: 'dolar-historial' } })
  try { return row ? (JSON.parse(row.value) as HistoryDay[]) : [] } catch { return [] }
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Tipo de cambio que se usa para los precios y por qué */
export function effectiveRate(s: PricingSettings, market: Market | null) {
  const base = s.mode === 'manual' ? s.manualRate : market?.rate ?? s.minRate
  const rate = Math.max(base, s.minRate)
  const reason = rate > base || (s.mode === 'auto' && !market) ? 'min' : s.mode
  return { rate, reason: reason as 'min' | 'auto' | 'manual' }
}

/** Precio de venta en Bs, sin decimales y terminado en 00 o 50 */
export function salePrice(costUsd: number, marginPct: number, rate: number) {
  const exact = round2(costUsd * rate * (1 + marginPct / 100))
  return Math.ceil(exact / ROUND_TO) * ROUND_TO
}

// ===== Dólar paralelo del día (fuentes gratuitas) =====
const today = () => new Date().toLocaleDateString('sv', { timeZone: 'America/La_Paz' })

async function fromDolarApi(): Promise<Market> {
  const res = await fetch('https://bo.dolarapi.com/v1/dolares', { signal: AbortSignal.timeout(10_000) })
  const list = (await res.json()) as { casa: string; venta: number; fechaActualizacion: string }[]
  const b = list.find((x) => x.casa === 'binance')
  if (!b?.venta) throw new Error('sin dato')
  return { rate: round2(b.venta), source: 'Binance P2P (dolarapi.com)', at: new Date().toISOString() }
}
async function fromBinance(): Promise<Market> {
  const res = await fetch('https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ asset: 'USDT', fiat: 'BOB', tradeType: 'BUY', page: 1, rows: 10, payTypes: [], publisherType: null }),
  })
  const j = (await res.json()) as { data?: { adv: { price: string; surplusAmount: string } }[] }
  // Mediana de los anuncios con monto real (descarta ofertas diminutas)
  const prices = (j.data ?? []).filter((a) => Number(a.adv.surplusAmount) >= 50).map((a) => Number(a.adv.price)).sort((a, b) => a - b)
  if (!prices.length) throw new Error('sin dato')
  return { rate: round2(prices[Math.floor(prices.length / 2)]), source: 'Binance P2P', at: new Date().toISOString() }
}

/** Consulta el dólar paralelo y lo guarda (con el historial de los últimos 30 días) */
export async function refreshMarket() {
  let m: Market | null = null
  for (const f of [fromDolarApi, fromBinance]) {
    try { m = await f(); break } catch { /* se prueba la siguiente fuente */ }
  }
  if (!m || !(m.rate > 1 && m.rate < 100)) return null
  await write('dolar-paralelo', m)
  const day = today()
  const hist = (await getHistory()).filter((h) => h.date !== day)
  await write('dolar-historial', [...hist, { date: day, rate: m.rate }].slice(-30))
  return m
}

/** Recalcula los precios de los productos que tienen costo en dólares. Devuelve cuántos cambiaron */
export async function repriceAll() {
  const s = await getPricing()
  const { rate } = effectiveRate(s, parseMarket(await getMarket()))
  const rows = await db.product.findMany({ where: { costUsd: { not: null } }, select: { id: true, price: true, costUsd: true, marginPct: true, compareAtPrice: true } })
  let changed = 0
  for (const p of rows) {
    const price = salePrice(p.costUsd!, p.marginPct ?? s.defaultMarginPct, rate)
    if (price === p.price) continue
    // Un precio "antes" que ya no supera al nuevo dejaría de ser descuento: se quita
    const compareAtPrice = p.compareAtPrice && p.compareAtPrice <= price ? null : p.compareAtPrice
    await db.product.update({ where: { id: p.id }, data: { price, compareAtPrice } })
    changed++
  }
  return changed
}

/** Precio que le corresponde a un producto según su costo (o null si no tiene costo) */
export async function priceFor(costUsd: number | null | undefined, marginPct: number | null | undefined) {
  if (costUsd == null) return null
  const s = await getPricing()
  return salePrice(costUsd, marginPct ?? s.defaultMarginPct, effectiveRate(s, parseMarket(await getMarket())).rate)
}

/** Resumen para el panel */
export async function pricingStatus() {
  const [settings, raw, history, withCost] = await Promise.all([getPricing(), getMarket(), getHistory(), db.product.count({ where: { costUsd: { not: null } } })])
  const market = parseMarket(raw)
  return { settings, market, history, withCost, roundTo: ROUND_TO, ...effectiveRate(settings, market) }
}

export async function savePricing(input: unknown) {
  await write('pricing', pricingSchema.parse(input))
  const changed = await repriceAll()
  return { ...(await pricingStatus()), changed }
}

/** Revisa el dólar cada hora y actualiza los precios si cambió */
export function startPricingJob(log: (msg: string) => void) {
  const tick = async () => {
    try {
      await refreshMarket()
      const n = await repriceAll()
      if (n) log(`Precios actualizados por el tipo de cambio: ${n}`)
    } catch (e) { log(`No se pudo actualizar el tipo de cambio: ${(e as Error).message}`) }
  }
  void tick()
  return setInterval(tick, 60 * 60 * 1000)
}
