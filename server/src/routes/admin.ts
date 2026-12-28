import type { FastifyInstance } from 'fastify'
import type { Prisma, Product as DbProduct, User } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { db, parseJson, refreshRating, toProductDTO } from '../db.js'
import { SHOP } from '../env.js'
import { setOrderStatus } from '../orders.js'
import { saveSettings } from '../settings.js'
import { priceFor, pricingStatus, refreshMarket, repriceAll, savePricing } from '../pricing.js'
import { applySheet, getSheetLink, previewSheet, saveSheetLink } from '../sheetImport.js'

// Fecha YYYY-MM-DD en la zona horaria del servidor (configúrala con TZ, ej. TZ=America/La_Paz)
const localDay = (d: Date) => d.toLocaleDateString('sv')

/** Fotos subidas. En internet apunta al disco permanente (UPLOAD_DIR) */
export const UPLOAD_DIR = process.env.UPLOAD_DIR || join(process.cwd(), 'uploads')

const productInput = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, 'El slug solo admite minúsculas, números y guiones').max(120),
  brand: z.string().trim().min(1).max(60),
  category: z.string().min(1),
  price: z.number().int().min(0),
  costUsd: z.number().positive().max(1_000_000).nullable().optional(),
  marginPct: z.number().min(0).max(500).nullable().optional(),
  compareAtPrice: z.number().int().min(0).nullable().optional(),
  stock: z.number().int().min(0),
  active: z.boolean().default(true),
  shortDescription: z.string().trim().max(400).default(''),
  badges: z.array(z.string()).default([]),
  useCases: z.array(z.string()).default([]),
  colors: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(2).max(2).default(['#2b2f3a', '#0094b3']),
  highlights: z.array(z.string().trim().min(1)).max(8).default([]),
  specs: z.record(z.string(), z.string()).default({}),
  variants: z.array(z.object({ name: z.string().min(1), options: z.array(z.object({ label: z.string().min(1), priceDelta: z.number().int() })).min(1) })).default([]),
  images: z.array(z.string()).max(10).default([]),
  shape: z.enum(['mouse', 'keyboard', 'headset', 'monitor', 'bag', 'case']).nullable().optional(),
  videoUrl: z.union([z.literal(''), z.url('El enlace del video no es válido (debe empezar con https://)').max(500)]).nullable().optional(),
})

/** Con costo en dólares, el precio lo calcula el sistema (el que mande el navegador no cuenta) */
async function withPrice(raw: unknown) {
  const p = productInput.parse(raw)
  const auto = await priceFor(p.costUsd, p.marginPct)
  return checkProduct.parse(auto == null ? p : { ...p, price: auto })
}
const checkProduct = productInput.refine((p) => p.compareAtPrice == null || p.compareAtPrice > p.price, {
  message: 'El precio anterior (tachado) debe ser mayor que el precio actual; si no hay descuento, déjalo vacío',
  path: ['compareAtPrice'],
}).refine((p) => !p.active || p.price > 0, { message: 'Ponle precio al producto antes de mostrarlo en la tienda', path: ['price'] })

const toDb = (p: z.infer<typeof productInput>) => ({
  name: p.name, slug: p.slug, brand: p.brand, categoryId: p.category, price: p.price, costUsd: p.costUsd ?? null, marginPct: p.costUsd == null ? null : p.marginPct ?? null,
  compareAtPrice: p.compareAtPrice ?? null, stock: p.stock, active: p.active, shortDescription: p.shortDescription,
  badges: JSON.stringify(p.badges), useCases: JSON.stringify(p.useCases), colors: JSON.stringify(p.colors),
  highlights: JSON.stringify(p.highlights), specs: JSON.stringify(p.specs), variants: JSON.stringify(p.variants),
  images: JSON.stringify(p.images), shape: p.shape ?? null, videoUrl: p.videoUrl || null,
})

/** Producto para el panel: lo de la tienda + costo y ganancia (nunca se envían a la tienda) */
const adminDTO = (p: DbProduct) => ({ ...toProductDTO(p), costUsd: p.costUsd, marginPct: p.marginPct })

const orderDTO = (o: Prisma.OrderGetPayload<{ include: { items: true } }>) => ({
  ...o,
  items: o.items.map((i) => ({ ...i, selections: parseJson<Record<string, string>>(i.selections, {}) })),
})

const page = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20) })

/** Usuario activo con esa contraseña, o null */
export async function checkLogin(login: string, password: string) {
  const user = await db.user.findFirst({ where: { active: true, OR: [{ username: login }, { email: login }] } })
  return user && (await bcrypt.compare(password, user.passwordHash)) ? user : null
}

const tokenUser = (u: User) => ({ sub: u.id, email: u.email, username: u.username ?? undefined, name: u.name, role: u.role, sv: u.sessions })

export async function authRoutes(app: FastifyInstance) {
  app.post('/api/auth/login', { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } }, async (req, reply) => {
    // Se entra con usuario y contraseña (el correo también se acepta por compatibilidad)
    const body = z.object({ usuario: z.string().trim().toLowerCase().optional(), email: z.string().trim().toLowerCase().optional(), password: z.string().min(1, 'Escribe tu contraseña') }).parse(req.body)
    const login = body.usuario || body.email
    if (!login) return reply.code(400).send({ error: 'Escribe tu usuario' })
    const user = await checkLogin(login, body.password)
    if (!user) return reply.code(401).send({ error: 'Usuario o contraseña incorrectos' })
    if (user.role === 'VENDEDOR') return reply.code(403).send({ error: 'Tu usuario es para la app del cotizador, no para el panel' })
    const payload = tokenUser(user)
    return { token: app.jwt.sign(payload), user: payload }
  })

  // Cambiar el nombre de usuario (pide la contraseña actual)
  app.post('/api/auth/username', { onRequest: [app.authenticate] }, async (req, reply) => {
    const { current, username } = z.object({
      current: z.string(),
      username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/, 'El usuario debe tener de 3 a 30 caracteres: letras, números, punto, guion o guion bajo (sin espacios)'),
    }).parse(req.body)
    const user = await db.user.findUnique({ where: { id: req.user.sub } })
    if (!user || !(await bcrypt.compare(current, user.passwordHash))) return reply.code(400).send({ error: 'La contraseña actual no es correcta' })
    const taken = await db.user.findFirst({ where: { username, NOT: { id: user.id } } })
    if (taken) return reply.code(409).send({ error: 'Ese usuario ya está en uso' })
    await db.user.update({ where: { id: user.id }, data: { username } })
    return { ok: true, username }
  })

  app.get('/api/auth/me', { onRequest: [app.authenticate] }, async (req) => req.user)

  app.post('/api/auth/password', { onRequest: [app.authenticate] }, async (req, reply) => {
    const { current, next } = z.object({ current: z.string(), next: z.string().min(10, 'La nueva contraseña debe tener al menos 10 caracteres') }).parse(req.body)
    const user = await db.user.findUnique({ where: { id: req.user.sub } })
    if (!user || !(await bcrypt.compare(current, user.passwordHash))) return reply.code(400).send({ error: 'La contraseña actual no es correcta' })
    // Cierra las demás sesiones (otras computadoras y la app); esta sigue con un pase nuevo
    const updated = await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10), sessions: { increment: 1 } } })
    return { ok: true, token: app.jwt.sign(tokenUser(updated)) }
  })
}

export async function adminRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate)

  /* ---------- Panel ---------- */
  app.get('/api/admin/stats', async () => {
    const since = new Date()
    since.setHours(0, 0, 0, 0)
    since.setDate(since.getDate() - 13)
    const valid = { status: { not: 'CANCELADO' as const } }
    const [sales, byStatus, recentOrders, lowStock, top, pendingReviews, subscribers] = await Promise.all([
      db.order.aggregate({ where: valid, _sum: { total: true }, _count: true }),
      db.order.groupBy({ by: ['status'], _count: true }),
      db.order.findMany({ where: { ...valid, createdAt: { gte: since } }, select: { total: true, createdAt: true } }),
      db.product.findMany({ where: { active: true, stock: { lte: SHOP.lowStockThreshold } }, orderBy: { stock: 'asc' }, take: 10, select: { id: true, name: true, stock: true, slug: true } }),
      db.orderItem.groupBy({ by: ['productId', 'name'], where: { order: valid }, _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 5 }),
      db.review.count({ where: { approved: false } }),
      db.subscriber.count(),
    ])
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(since)
      d.setDate(d.getDate() + i)
      return { date: localDay(d), total: 0, orders: 0 }
    })
    for (const o of recentOrders) {
      const day = days.find((d) => d.date === localDay(o.createdAt))
      if (day) { day.total += o.total; day.orders++ }
    }
    return {
      revenue: sales._sum.total ?? 0,
      orders: sales._count,
      avgTicket: sales._count ? Math.round((sales._sum.total ?? 0) / sales._count) : 0,
      byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count])),
      daily: days,
      lowStock,
      topProducts: top.map((t) => ({ productId: t.productId, name: t.name, units: t._sum.quantity ?? 0 })),
      pendingReviews,
      subscribers,
    }
  })

  /* ---------- Productos ---------- */
  app.get('/api/admin/products', async (req) => {
    const q = page.extend({ q: z.string().optional(), category: z.string().optional(), status: z.enum(['all', 'active', 'archived', 'low']).default('all') }).parse(req.query)
    const where: Prisma.ProductWhereInput = {}
    if (q.q) where.OR = [{ name: { contains: q.q } }, { brand: { contains: q.q } }, { slug: { contains: q.q } }, { specs: { contains: q.q } }]
    if (q.category) where.categoryId = q.category
    if (q.status === 'active') where.active = true
    if (q.status === 'archived') where.active = false
    if (q.status === 'low') { where.active = true; where.stock = { lte: SHOP.lowStockThreshold } }
    const [total, rows] = await Promise.all([
      db.product.count({ where }),
      db.product.findMany({ where, orderBy: { updatedAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    ])
    return { items: rows.map(adminDTO), total, page: q.page, pageSize: q.pageSize }
  })

  app.get('/api/admin/products/:id', async (req, reply) => {
    const p = await db.product.findUnique({ where: { id: (req.params as { id: string }).id } })
    return p ? adminDTO(p) : reply.code(404).send({ error: 'Producto no encontrado' })
  })

  app.post('/api/admin/products', async (req, reply) => {
    const p = await db.product.create({ data: toDb(await withPrice(req.body)) })
    return reply.code(201).send(adminDTO(p))
  })

  app.put('/api/admin/products/:id', async (req) => {
    const p = await db.product.update({ where: { id: (req.params as { id: string }).id }, data: toDb(await withPrice(req.body)) })
    return adminDTO(p)
  })

  // Ajuste rápido de stock / precio / visibilidad desde el listado
  app.patch('/api/admin/products/:id', async (req, reply) => {
    const data = z.object({ stock: z.number().int().min(0).optional(), price: z.number().int().min(0).optional(), active: z.boolean().optional() }).parse(req.body)
    const { id } = req.params as { id: string }
    const now = await db.product.findUniqueOrThrow({ where: { id }, select: { price: true, active: true, costUsd: true } })
    if (data.price !== undefined && now.costUsd != null) return reply.code(400).send({ error: 'Este producto calcula su precio con el costo en dólares: cambia el costo o la ganancia' })
    if ((data.active ?? now.active) && (data.price ?? now.price) <= 0)
      return reply.code(400).send({ error: 'Ponle precio al producto antes de mostrarlo en la tienda' })
    return adminDTO(await db.product.update({ where: { id }, data }))
  })

  // Eliminar: si tiene ventas se archiva (para conservar el historial); si no, se borra.
  app.delete('/api/admin/products/:id', { onRequest: [app.requireAdmin] }, async (req) => {
    const id = (req.params as { id: string }).id
    const sold = await db.orderItem.count({ where: { productId: id } })
    if (sold > 0) {
      await db.product.update({ where: { id }, data: { active: false } })
      return { archived: true }
    }
    await db.product.delete({ where: { id } })
    return { deleted: true }
  })

  /* ---------- Imágenes ---------- */
  app.post('/api/admin/uploads', async (req, reply) => {
    const file = await req.file()
    if (!file) return reply.code(400).send({ error: 'No se recibió ningún archivo' })
    const allowed: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif' }
    const ext = allowed[file.mimetype]
    if (!ext) return reply.code(400).send({ error: 'Formato no permitido (usa JPG, PNG, WEBP o AVIF)' })
    let input: Buffer
    try {
      input = await file.toBuffer()
    } catch {
      return reply.code(413).send({ error: 'La imagen supera los 5 MB' })
    }
    // Optimización gratuita: se convierte a WebP y se limita a 1600 px (las fotos pesan hasta 10 veces menos,
    // la tienda carga más rápido y se gasta menos almacenamiento y transferencia).
    // ?exacto=1 guarda sin pérdida (para el QR de pago, que debe leerse perfecto).
    const exact = (req.query as { exacto?: string }).exacto === '1'
    let output: Buffer
    try {
      output = await sharp(input, { failOn: 'error' })
        .rotate() // respeta la orientación de las fotos del celular
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp(exact ? { lossless: true } : { quality: 82, alphaQuality: 90, effort: 4 })
        .toBuffer()
    } catch {
      return reply.code(400).send({ error: 'El archivo no es una imagen válida' })
    }
    // El nombre lo genera el servidor (nunca el del usuario) para evitar rutas maliciosas
    const name = `${Date.now()}-${randomUUID().slice(0, 8)}.webp`
    await writeFile(join(UPLOAD_DIR, name), output)
    return reply.code(201).send({ url: `/uploads/${name}`, bytes: output.length, originalBytes: input.length, ext })
  })

  /* ---------- Pedidos ---------- */
  app.get('/api/admin/orders', async (req) => {
    const q = page.extend({ status: z.enum(['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO']).optional(), q: z.string().optional() }).parse(req.query)
    const where: Prisma.OrderWhereInput = {}
    if (q.status) where.status = q.status
    if (q.q) where.OR = [{ code: { contains: q.q.toUpperCase() } }, { customerName: { contains: q.q } }, { phone: { contains: q.q } }, { email: { contains: q.q } }]
    const [total, rows] = await Promise.all([
      db.order.count({ where }),
      db.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, include: { items: true } }),
    ])
    return { items: rows.map(orderDTO), total, page: q.page, pageSize: q.pageSize }
  })

  app.get('/api/admin/orders/:id', async (req, reply) => {
    const o = await db.order.findUnique({ where: { id: (req.params as { id: string }).id }, include: { items: true } })
    return o ? orderDTO(o) : reply.code(404).send({ error: 'Pedido no encontrado' })
  })

  app.patch('/api/admin/orders/:id', async (req) => {
    const { status } = z.object({ status: z.enum(['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO']) }).parse(req.body)
    return orderDTO(await setOrderStatus((req.params as { id: string }).id, status))
  })

  /* ---------- Reseñas ---------- */
  app.get('/api/admin/reviews', async (req) => {
    const q = page.extend({ status: z.enum(['pending', 'approved', 'all']).default('pending') }).parse(req.query)
    const where: Prisma.ReviewWhereInput = q.status === 'all' ? {} : { approved: q.status === 'approved' }
    const [total, rows] = await Promise.all([
      db.review.count({ where }),
      db.review.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize, include: { product: { select: { name: true, slug: true } } } }),
    ])
    return { items: rows, total, page: q.page, pageSize: q.pageSize }
  })

  app.patch('/api/admin/reviews/:id', async (req) => {
    const data = z.object({ approved: z.boolean().optional(), verified: z.boolean().optional() }).parse(req.body)
    const r = await db.review.update({ where: { id: (req.params as { id: string }).id }, data })
    await refreshRating(r.productId)
    return r
  })

  app.delete('/api/admin/reviews/:id', async (req) => {
    const r = await db.review.delete({ where: { id: (req.params as { id: string }).id } })
    await refreshRating(r.productId)
    return { ok: true }
  })

  /* ---------- Configuración de la tienda (solo ADMIN) ---------- */
  app.put('/api/admin/settings', { onRequest: [app.requireAdmin] }, async (req) => saveSettings(req.body))

  /* ---------- Precios en dólares y tipo de cambio (privado) ---------- */
  app.get('/api/admin/pricing', async () => pricingStatus())
  app.put('/api/admin/pricing', { onRequest: [app.requireAdmin] }, async (req) => savePricing(req.body))
  app.post('/api/admin/pricing/refresh', { onRequest: [app.requireAdmin], config: { rateLimit: { max: 6, timeWindow: '1 minute' } } }, async (_req, reply) => {
    const market = await refreshMarket()
    if (!market) return reply.code(502).send({ error: 'No se pudo consultar el dólar paralelo ahora. Intenta en unos minutos o usa el tipo de cambio manual.' })
    const changed = await repriceAll()
    return { ...(await pricingStatus()), changed }
  })

  /* ---------- Laptops desde la hoja de Google (solo ADMIN) ---------- */
  const sheetLimit = { rateLimit: { max: 15, timeWindow: '1 minute' } }
  app.get('/api/admin/sheet', { onRequest: [app.requireAdmin] }, async () => ({ link: await getSheetLink() }))
  app.put('/api/admin/sheet', { onRequest: [app.requireAdmin] }, async (req) => saveSheetLink(req.body))
  app.post('/api/admin/sheet/preview', { onRequest: [app.requireAdmin], config: sheetLimit }, async (req) => previewSheet(req.body))
  app.post('/api/admin/sheet/apply', { onRequest: [app.requireAdmin], config: sheetLimit }, async (req) => applySheet(req.body))

  /* ---------- Suscriptores ---------- */
  app.get('/api/admin/subscribers', async () => db.subscriber.findMany({ orderBy: { createdAt: 'desc' } }))
}
