import type { PcBuild, PcComponent, PcProgram, Prisma, Quote } from '@prisma/client'
import { z } from 'zod'
import { db, parseJson } from '../db.js'

// Lista de precios de PC y cotizaciones que comparten el panel y la app del cotizador.

export const PART_TYPES = ['cpu', 'placa', 'ram', 'disco', 'video', 'gabinete', 'fuente', 'monitor', 'teclado', 'parlantes', 'sistema', 'extra'] as const
export const QUOTE_STATUS = ['borrador', 'enviada', 'aceptada', 'rechazada'] as const
type Tx = Prisma.TransactionClient
const MAX_MONEY = 10_000_000
const money = z.number().int().min(0).max(MAX_MONEY)
const text = (max: number) => z.string().trim().max(max)

/** Suma al contador y devuelve el valor nuevo. Va primero en la transacción: así dos equipos nunca reciben el mismo número */
export const bump = async (tx: Tx, id: 'quoteNumber' | 'quoteRev' | 'pcCatalog', by = 1) =>
  (await tx.counter.upsert({ where: { id }, create: { id, value: by }, update: { value: { increment: by } } })).value

/* ---------- Lista de precios ---------- */
export const componentInput = z.object({
  type: z.enum(PART_TYPES),
  name: text(80).min(1, 'Escribe el nombre'),
  detail: text(120).default(''),
  price: money.nullable().default(null),
  socket: text(20).nullable().default(null),
  ramType: text(20).nullable().default(null),
  image: z.string().regex(/^\/uploads\/[\w-]+\.webp$/, 'La foto no es válida').nullable().default(null),
})
export const buildInput = z.object({
  name: text(80).min(1, 'Escribe el nombre'),
  price: money.min(1, 'Escribe el precio del equipo'),
  warrantyMonths: z.number().int().min(0).max(120).default(36),
  partIds: z.array(z.string().max(60)).max(PART_TYPES.length),
})
export const programInput = z.object({
  name: text(60).min(1, 'Escribe el nombre'),
  category: text(40).min(1, 'Elige la categoría'),
  description: text(120).default(''),
  active: z.boolean().default(true),
})

export const buildDTO = (b: PcBuild) => ({ ...b, partIds: parseJson<string[]>(b.partIds, []) })

export async function getPcCatalog() {
  const [version, components, builds, programs] = await Promise.all([
    db.counter.findUnique({ where: { id: 'pcCatalog' } }),
    db.pcComponent.findMany({ orderBy: { name: 'asc' } }),
    db.pcBuild.findMany({ orderBy: [{ price: 'asc' }, { name: 'asc' }] }),
    db.pcProgram.findMany({ orderBy: { sortOrder: 'asc' } }),
  ])
  return { version: version?.value ?? 0, components, builds: builds.map(buildDTO), programs }
}
export type PcCatalog = { components: PcComponent[]; builds: PcBuild[]; programs: PcProgram[] }

/** Un equipo lleva como máximo una parte de cada tipo, y todas deben existir */
export async function checkParts(tx: Tx, partIds: string[]) {
  const parts = await tx.pcComponent.findMany({ where: { id: { in: partIds } }, select: { type: true } })
  return parts.length === partIds.length && new Set(parts.map((p) => p.type)).size === parts.length && parts.every((p) => p.type !== 'extra')
}

const withId = { id: z.string().min(1).max(60) }
export const mergeInput = z.object({
  components: z.array(componentInput.extend(withId)).max(1000),
  builds: z.array(buildInput.extend(withId)).max(200),
  programs: z.array(programInput.extend(withId)).max(300),
})

/**
 * La primera vez que el administrador vincula su equipo, los precios que ya había puesto en la app pasan al panel.
 * Lo que ya se editó en el panel no se toca.
 */
export const mergeCatalog = (raw: unknown) => {
  const m = mergeInput.parse(raw)
  return db.$transaction(async (tx) => {
    await bump(tx, 'pcCatalog')
    const editedAt = new Date()
    let changed = 0
    const same = (a: object, b: object) => Object.entries(b).every(([k, v]) => (a as Record<string, unknown>)[k] === v)
    for (const { id, ...data } of m.components) {
      const now = await tx.pcComponent.findUnique({ where: { id } })
      if (now && (now.editedAt || same(now, data))) continue
      await tx.pcComponent.upsert({ where: { id }, create: { id, ...data, editedAt }, update: { ...data, editedAt } })
      changed++
    }
    for (const { id, partIds, ...rest } of m.builds) {
      const now = await tx.pcBuild.findUnique({ where: { id } })
      const sorted = JSON.stringify([...partIds].sort())
      if (now && (now.editedAt || (same(now, rest) && JSON.stringify(parseJson<string[]>(now.partIds, []).sort()) === sorted))) continue
      if (!(await checkParts(tx, partIds))) continue
      const data = { ...rest, partIds: JSON.stringify(partIds), editedAt }
      await tx.pcBuild.upsert({ where: { id }, create: { id, ...data }, update: data })
      changed++
    }
    let order = await tx.pcProgram.count()
    for (const { id, ...data } of m.programs) {
      const now = await tx.pcProgram.findUnique({ where: { id } })
      if (now && (now.editedAt || same(now, data))) continue
      await tx.pcProgram.upsert({ where: { id }, create: { id, ...data, sortOrder: order++, editedAt }, update: { ...data, editedAt } })
      changed++
    }
    return { changed }
  }, { timeout: 30_000 })
}

/* ---------- Cotizaciones ---------- */
const itemInput = z.object({
  type: z.enum([...PART_TYPES, 'laptop']),
  name: text(160),
  detail: text(400).default(''),
  price: z.number().int().min(-MAX_MONEY).max(MAX_MONEY),
  quantity: z.number().int().min(1).max(9999),
  originId: z.string().max(60).nullable().default(null),
  includedId: z.string().max(60).nullable().default(null),
  removed: z.boolean().default(false),
})
export type QuoteItem = z.infer<typeof itemInput>

export const quoteInput = z.object({
  id: z.uuid(),
  number: z.number().int().min(1).max(9_999_999),
  /** El número lo reservó el servidor para ese equipo */
  reserved: z.boolean(),
  type: z.enum(['escritorio', 'laptop']),
  status: z.enum(QUOTE_STATUS),
  sellerName: text(80),
  /** Las apps anteriores a la 1.5.0 no lo envían: no se borra lo guardado */
  storeName: text(80).optional(),
  customerName: text(120),
  phone: text(40),
  buildName: text(80),
  basePrice: money,
  quantity: z.number().int().min(1).max(9999),
  discount: money,
  validDays: z.number().int().min(1).max(365),
  warrantyMonths: z.number().int().min(0).max(120),
  showPrices: z.boolean(),
  includePrograms: z.boolean(),
  notes: z.string().max(1000),
  items: z.array(itemInput).max(100),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deleted: z.boolean().default(false),
})

export const quoteDTO = (q: Quote) => {
  const { items, rev: _rev, deletedAt, ...rest } = q
  return { ...rest, deleted: !!deletedAt, items: parseJson<QuoteItem[]>(items, []) }
}

/** El total siempre lo calcula el servidor, igual que la app: (base + partes) × equipos − descuento */
const totalOf = (q: Pick<z.infer<typeof quoteInput>, 'type' | 'basePrice' | 'quantity' | 'discount' | 'items'>) =>
  Math.max(0, (q.basePrice + q.items.reduce((s, i) => s + i.price * i.quantity, 0)) * (q.type === 'escritorio' ? q.quantity : 1) - q.discount)

interface Seller { id: string; name: string; role: string }

/** Guarda una cotización que llegó de la app. Si en el panel hay un cambio más nuevo, gana el del panel */
export const saveQuote = (seller: Seller, q: z.infer<typeof quoteInput>) =>
  db.$transaction(async (tx) => {
    const rev = await bump(tx, 'quoteRev')
    const now = await tx.quote.findUnique({ where: { id: q.id } })
    // Un reloj adelantado no puede bloquear los cambios siguientes
    const updatedAt = new Date(Math.min(q.updatedAt.getTime(), Date.now()))
    if (now && seller.role === 'VENDEDOR' && now.sellerId !== seller.id) return false
    if (now && (now.deletedAt || now.updatedAt >= updatedAt)) return true

    let number = now?.number ?? q.number
    if (!now) {
      const last = (await tx.counter.findUnique({ where: { id: 'quoteNumber' } }))?.value ?? 0
      const free = !(await tx.quote.findUnique({ where: { number }, select: { id: true } }))
      if (!q.reserved && number > last && number <= last + 10_000) await bump(tx, 'quoteNumber', number - last)
      else if (!q.reserved || !free || number > last) number = await bump(tx, 'quoteNumber')
    }
    const { id, reserved: _r, deleted, items, number: _n, createdAt, ...rest } = q
    const data = { ...rest, number, total: totalOf(q), items: JSON.stringify(items), updatedAt, rev, deletedAt: deleted ? new Date() : null }
    await tx.quote.upsert({
      where: { id },
      create: { id, ...data, createdAt, sellerId: seller.id, sellerName: q.sellerName || seller.name },
      update: data,
    })
    return true
  })

/** Cambio hecho en el panel: sube el orden para que las apps lo reciban */
export const touchQuote = (id: string, data: { status?: (typeof QUOTE_STATUS)[number]; deletedAt?: Date }) =>
  db.$transaction(async (tx) => {
    const rev = await bump(tx, 'quoteRev')
    return tx.quote.update({ where: { id, deletedAt: null }, data: { ...data, rev, updatedAt: new Date() } })
  })
