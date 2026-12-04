import { z } from 'zod'
import type { Prisma } from '@prisma/client'
import { db, parseJson, type VariantGroup } from './db.js'
import { SHOP } from './env.js'
import { getSettings } from './settings.js'

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  selections: z.record(z.string(), z.string()).default({}),
})

export const quoteSchema = z.object({
  items: z.array(cartItemSchema).min(1, 'El carrito está vacío').max(50),
  delivery: z.enum(['ship', 'pickup']).default('ship'),
})

export const orderSchema = quoteSchema.extend({
  customer: z.object({
    name: z.string().trim().min(3, 'Ingresa tu nombre completo').max(120),
    phone: z.string().trim().min(7, 'Celular inválido').max(20),
    email: z.union([z.literal(''), z.email('Correo inválido').max(160)]).default(''), // opcional: el contacto principal es WhatsApp
    taxId: z.string().trim().max(30).optional(),
  }),
  address: z.object({ city: z.string().trim().max(80), zone: z.string().trim().max(80), address: z.string().trim().max(240) }).optional(),
  paymentMethod: z.enum(['qr', 'transfer', 'cod']),
  notes: z.string().max(500).optional(),
})

export class OrderError extends Error {
  statusCode = 400
}

type Tx = Prisma.TransactionClient

/**
 * Calcula precios del lado del servidor a partir del catálogo real:
 * precio base + variantes, combos activos, envío. Lanza OrderError si algo no es válido.
 */
export async function priceCart(input: z.infer<typeof quoteSchema>, tx: Tx = db) {
  const ids = [...new Set(input.items.map((i) => i.productId))]
  const products = await tx.product.findMany({ where: { id: { in: ids } } })
  const byId = new Map(products.map((p) => [p.id, p]))

  const lines = input.items.map((item) => {
    const p = byId.get(item.productId)
    if (!p || !p.active) throw new OrderError('Un producto de tu carrito ya no está disponible')
    const variants = parseJson<VariantGroup[]>(p.variants, [])
    let unitPrice = p.price
    const selections: Record<string, string> = {}
    for (const g of variants) {
      const chosen = g.options.find((o) => o.label === item.selections[g.name]) ?? g.options[0]
      if (!chosen) continue
      selections[g.name] = chosen.label
      unitPrice += chosen.priceDelta
    }
    return { productId: p.id, name: p.name, selections, unitPrice, quantity: item.quantity, stock: p.stock }
  })

  // Stock total pedido por producto (puede haber varias líneas con distintas variantes)
  const qtyByProduct = new Map<string, number>()
  for (const l of lines) qtyByProduct.set(l.productId, (qtyByProduct.get(l.productId) ?? 0) + l.quantity)
  for (const [id, qty] of qtyByProduct) {
    const p = byId.get(id)!
    if (p.stock < qty) throw new OrderError(p.stock === 0 ? `${p.name} está agotado` : `Solo quedan ${p.stock} unidades de ${p.name}`)
  }

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)

  // Combos: si el carrito contiene todos los productos de un combo activo, se descuenta su % sobre una unidad de cada uno.
  const bundles = await tx.bundle.findMany({ where: { active: true } })
  const applied: { name: string; amount: number }[] = []
  for (const b of bundles) {
    const pids = parseJson<string[]>(b.productIds, [])
    if (pids.length && pids.every((id) => qtyByProduct.has(id))) {
      const base = pids.reduce((s, id) => s + Math.min(...lines.filter((l) => l.productId === id).map((l) => l.unitPrice)), 0)
      applied.push({ name: b.name, amount: Math.round((base * b.discountPct) / 100) })
    }
  }
  const discount = applied.reduce((s, a) => s + a.amount, 0)
  const afterDiscount = subtotal - discount
  const settings = await getSettings()
  const shipping = input.delivery === 'pickup' || afterDiscount >= settings.freeShippingThreshold ? 0 : settings.shippingCost

  return { lines, subtotal, discount, bundles: applied, shipping, total: afterDiscount + shipping }
}

export async function createOrder(input: z.infer<typeof orderSchema>) {
  if (input.delivery === 'ship' && (!input.address?.city || !input.address.address)) throw new OrderError('Completa la dirección de entrega')
  const { payments } = await getSettings()
  if (!payments[input.paymentMethod].enabled) throw new OrderError('Ese método de pago no está disponible')

  return db.$transaction(async (tx) => {
    const quote = await priceCart(input, tx)

    // Descuento de stock condicional: si otro cliente compró la última unidad, falla aquí.
    const qtyByProduct = new Map<string, number>()
    for (const l of quote.lines) qtyByProduct.set(l.productId, (qtyByProduct.get(l.productId) ?? 0) + l.quantity)
    for (const [id, qty] of qtyByProduct) {
      const res = await tx.product.updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })
      if (res.count === 0) throw new OrderError('Un producto se agotó mientras comprabas. Revisa tu carrito.')
    }

    const code = `${SHOP.orderPrefix}-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`
    return tx.order.create({
      data: {
        code,
        customerName: input.customer.name,
        phone: input.customer.phone,
        email: input.customer.email,
        taxId: input.customer.taxId || null,
        delivery: input.delivery,
        city: input.address?.city, zone: input.address?.zone, address: input.address?.address,
        paymentMethod: input.paymentMethod,
        subtotal: quote.subtotal,
        discount: quote.discount,
        shipping: quote.shipping,
        total: quote.total,
        notes: input.notes,
        items: { create: quote.lines.map((l) => ({ productId: l.productId, name: l.name, selections: JSON.stringify(l.selections), unitPrice: l.unitPrice, quantity: l.quantity })) },
      },
      include: { items: true },
    })
  })
}

/** Cambia el estado de un pedido. Cancelar devuelve el stock; un pedido cancelado no se reabre. */
export async function setOrderStatus(id: string, status: 'PENDIENTE' | 'PAGADO' | 'ENVIADO' | 'ENTREGADO' | 'CANCELADO') {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } })
    if (!order) throw Object.assign(new OrderError('Pedido no encontrado'), { statusCode: 404 })
    if (order.status === 'CANCELADO' && status !== 'CANCELADO') throw new OrderError('Un pedido cancelado no se puede reabrir; crea uno nuevo')
    if (status === 'CANCELADO' && order.status !== 'CANCELADO') {
      for (const it of order.items) await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } })
    }
    return tx.order.update({ where: { id }, data: { status }, include: { items: true } })
  })
}
