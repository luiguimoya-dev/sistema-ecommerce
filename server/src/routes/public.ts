import type { FastifyInstance } from 'fastify'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { db, parseJson, toProductDTO } from '../db.js'
import { createOrder, orderSchema, priceCart, quoteSchema } from '../orders.js'
import { getSettings } from '../settings.js'

const listQuery = z.object({
  category: z.string().optional(),
  q: z.string().trim().max(100).optional(),
  brand: z.union([z.string(), z.array(z.string())]).optional(),
  use: z.string().optional(),
  max: z.coerce.number().int().positive().optional(),
  sort: z.enum(['relevance', 'price-asc', 'price-desc', 'rating', 'newest']).default('relevance'),
  ids: z.string().optional(), // "id1,id2" para carrito, favoritos, comparador
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
})

const ORDER_BY: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  relevance: [{ reviewCount: 'desc' }],
  'price-asc': [{ price: 'asc' }],
  'price-desc': [{ price: 'desc' }],
  rating: [{ rating: 'desc' }, { reviewCount: 'desc' }],
  newest: [{ createdAt: 'desc' }],
}

export async function publicRoutes(app: FastifyInstance) {
  app.get('/api/health', async () => ({ ok: true }))

  // Datos de la empresa, envío y métodos de pago (públicos: se muestran en la tienda)
  app.get('/api/settings', async (_req, reply) => {
    reply.header('Cache-Control', 'public, max-age=60')
    return getSettings()
  })

  app.get('/api/categories', async () => {
    const cats = await db.category.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { products: { where: { active: true } } } } } })
    return cats.map(({ _count, sortOrder: _s, ...c }) => ({ ...c, productCount: _count.products }))
  })

  app.get('/api/brands', async () => {
    const rows = await db.product.findMany({ where: { active: true }, distinct: ['brand'], select: { brand: true }, orderBy: { brand: 'asc' } })
    return rows.map((r) => r.brand)
  })

  app.get('/api/products', async (req) => {
    const q = listQuery.parse(req.query)
    const brands = q.brand ? [q.brand].flat() : []
    const where: Prisma.ProductWhereInput = { active: true }
    if (q.ids) where.id = { in: q.ids.split(',').filter(Boolean).slice(0, 100) }
    if (q.category) where.categoryId = q.category
    if (brands.length) where.brand = { in: brands }
    if (q.use) where.useCases = { contains: `"${q.use}"` }
    if (q.max) where.price = { lte: q.max }
    if (q.q) {
      // Cada palabra debe aparecer en algún campo (nombre, marca, descripción o especificaciones)
      where.AND = q.q.split(/\s+/).map((t) => ({
        OR: [{ name: { contains: t } }, { brand: { contains: t } }, { shortDescription: { contains: t } }, { specs: { contains: t } }],
      }))
    }
    const [total, rows] = await Promise.all([
      db.product.count({ where }),
      db.product.findMany({ where, orderBy: ORDER_BY[q.sort], skip: q.ids ? 0 : (q.page - 1) * q.pageSize, take: q.ids ? 100 : q.pageSize }),
    ])
    return { items: rows.map(toProductDTO), total, page: q.page, pageSize: q.pageSize }
  })

  app.get('/api/products/:slug', async (req, reply) => {
    const { slug } = req.params as { slug: string }
    const p = await db.product.findFirst({
      where: { slug, active: true },
      include: { reviews: { where: { approved: true }, orderBy: { createdAt: 'desc' }, take: 20 } },
    })
    if (!p) return reply.code(404).send({ error: 'Producto no encontrado' })

    // Relacionados: misma categoría o mismos usos, priorizando coincidencias
    const uses = parseJson<string[]>(p.useCases, [])
    const candidates = await db.product.findMany({ where: { active: true, id: { not: p.id } }, take: 60, orderBy: { reviewCount: 'desc' } })
    const related = candidates
      .map((c) => ({ c, score: (c.categoryId === p.categoryId ? 2 : 0) + parseJson<string[]>(c.useCases, []).filter((u) => uses.includes(u)).length }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((r) => toProductDTO(r.c))
    return { product: toProductDTO(p), related }
  })

  app.get('/api/bundles', async () => {
    const bundles = await db.bundle.findMany({ where: { active: true } })
    const allIds = bundles.flatMap((b) => parseJson<string[]>(b.productIds, []))
    const products = new Map((await db.product.findMany({ where: { id: { in: allIds }, active: true } })).map((p) => [p.id, toProductDTO(p)]))
    return bundles
      .map((b) => {
        const items = parseJson<string[]>(b.productIds, []).map((id) => products.get(id)).filter((p): p is NonNullable<typeof p> => !!p)
        const total = items.reduce((s, p) => s + p.price, 0)
        return { id: b.id, name: b.name, description: b.description, discountPct: b.discountPct, products: items, total, finalPrice: Math.round(total * (1 - b.discountPct / 100)) }
      })
      .filter((b) => b.products.length > 1)
  })

  // Cotización del carrito: el checkout muestra los mismos números que se cobrarán
  app.post('/api/cart/quote', async (req) => {
    const quote = await priceCart(quoteSchema.parse(req.body))
    return { ...quote, lines: quote.lines.map(({ stock: _s, ...l }) => l) }
  })

  app.post('/api/orders', { config: { rateLimit: { max: 10, timeWindow: '10 minutes' } } }, async (req, reply) => {
    const order = await createOrder(orderSchema.parse(req.body))
    return reply.code(201).send({ code: order.code, total: order.total, status: order.status })
  })

  // Seguimiento de pedido: requiere código + celular para no exponer datos
  app.get('/api/orders/track', async (req, reply) => {
    const { code, phone } = z.object({ code: z.string().trim().toUpperCase(), phone: z.string().trim() }).parse(req.query)
    const o = await db.order.findUnique({ where: { code }, include: { items: true } })
    if (!o || o.phone.replace(/\D/g, '') !== phone.replace(/\D/g, '')) return reply.code(404).send({ error: 'No encontramos un pedido con esos datos' })
    return { code: o.code, status: o.status, total: o.total, createdAt: o.createdAt, delivery: o.delivery, paymentMethod: o.paymentMethod, items: o.items.map((i) => ({ name: i.name, quantity: i.quantity, unitPrice: i.unitPrice })) }
  })

  app.post('/api/newsletter', { config: { rateLimit: { max: 5, timeWindow: '10 minutes' } } }, async (req) => {
    const { email } = z.object({ email: z.email('Correo inválido') }).parse(req.body)
    await db.subscriber.upsert({ where: { email: email.toLowerCase() }, update: {}, create: { email: email.toLowerCase() } })
    return { ok: true }
  })

  // Reseñas de clientes: quedan pendientes hasta que un administrador las apruebe
  app.post('/api/products/:id/reviews', { config: { rateLimit: { max: 3, timeWindow: '1 hour' } } }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = z.object({
      author: z.string().trim().min(2).max(60),
      rating: z.number().int().min(1).max(5),
      title: z.string().trim().min(3).max(80),
      body: z.string().trim().min(10).max(1000),
    }).parse(req.body)
    const exists = await db.product.findFirst({ where: { id, active: true }, select: { id: true } })
    if (!exists) return reply.code(404).send({ error: 'Producto no encontrado' })
    await db.review.create({ data: { ...body, productId: id, approved: false, verified: false } })
    return reply.code(201).send({ ok: true, message: 'Gracias, tu reseña se publicará tras ser revisada.' })
  })
}
