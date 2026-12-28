import type { FastifyInstance } from 'fastify'
import type { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { db, parseJson } from '../db.js'
import { bump, buildDTO, buildInput, checkParts, componentInput, getPcCatalog, programInput, QUOTE_STATUS, quoteDTO, touchQuote } from './datos.js'
import { downloadUrl, getRelease, MAX_APK, saveRelease, type Release } from './instalador.js'

const idOf = (req: { params: unknown }) => (req.params as { id: string }).id
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/, 'El usuario debe tener de 3 a 30 caracteres: letras, números, punto, guion o guion bajo (sin espacios)')
const password = z.string().min(10, 'La contraseña debe tener al menos 10 caracteres').max(100)
const sellerName = z.string().trim().min(2, 'Escribe el nombre del vendedor').max(80)
const sellerSelect = { id: true, name: true, username: true, active: true, lastSeenAt: true, createdAt: true, _count: { select: { quotes: { where: { deletedAt: null } } } } } as const

/** El enlace dura 15 minutos: alcanza para escanear el código o descargar, y después no sirve a nadie */
const releaseDTO = (r: Release | null) => ({ release: r && { version: r.version, size: r.size, at: r.at, url: downloadUrl(r, 15) } })

/** Panel: cotizaciones, lista de precios de PC, vendedores e instalador de la app */
export async function cotizadorAdminRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate)
  const admin = { onRequest: [app.requireAdmin] }

  /* ---------- Cotizaciones ---------- */
  app.get('/api/admin/quotes', async (req) => {
    const q = z.object({
      page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20),
      status: z.enum(QUOTE_STATUS).optional(), seller: z.string().optional(), q: z.string().trim().max(80).optional(),
    }).parse(req.query)
    const where: Prisma.QuoteWhereInput = { deletedAt: null }
    if (q.status) where.status = q.status
    if (q.seller) where.sellerId = q.seller
    if (q.q) {
      const n = /^(?:cot-?)?0*(\d{1,7})$/i.exec(q.q)
      where.OR = [{ customerName: { contains: q.q } }, { phone: { contains: q.q } }, { buildName: { contains: q.q } }, ...(n ? [{ number: Number(n[1]) }] : [])]
    }
    const [total, rows] = await Promise.all([
      db.quote.count({ where }),
      db.quote.findMany({ where, orderBy: { number: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
    ])
    return { items: rows.map(quoteDTO), total, page: q.page, pageSize: q.pageSize }
  })
  app.patch('/api/admin/quotes/:id', async (req) => {
    const { status } = z.object({ status: z.enum(QUOTE_STATUS) }).parse(req.body)
    return quoteDTO(await touchQuote(idOf(req), { status }))
  })
  app.delete('/api/admin/quotes/:id', admin, async (req) => {
    await touchQuote(idOf(req), { deletedAt: new Date() })
    return { deleted: true }
  })

  /* ---------- Lista de precios de PC ---------- */
  app.get('/api/admin/pc', getPcCatalog)
  /** Guarda y avisa a las apps que la lista cambió */
  const edit = <T>(f: (tx: Prisma.TransactionClient, editedAt: Date) => Promise<T>) =>
    db.$transaction(async (tx) => {
      await bump(tx, 'pcCatalog')
      return f(tx, new Date())
    })
  const badParts = Object.assign(new Error('Elige una sola parte de cada tipo'), { statusCode: 400 })

  app.post('/api/admin/pc/components', async (req, reply) => {
    const data = componentInput.parse(req.body)
    return reply.code(201).send(await edit((tx, editedAt) => tx.pcComponent.create({ data: { ...data, editedAt } })))
  })
  app.put('/api/admin/pc/components/:id', async (req) => {
    const { type, ...data } = componentInput.parse(req.body)
    // El tipo no cambia: los equipos que ya usan esta parte quedarían con dos del mismo tipo
    void type
    return edit((tx, editedAt) => tx.pcComponent.update({ where: { id: idOf(req) }, data: { ...data, editedAt } }))
  })
  app.delete('/api/admin/pc/components/:id', async (req) => {
    const id = idOf(req)
    return edit(async (tx) => {
      const used = (await tx.pcBuild.findMany()).filter((b) => parseJson<string[]>(b.partIds, []).includes(id))
      if (used.length) throw Object.assign(new Error(`Lo usa el equipo ${used.map((b) => b.name).join(', ')}. Cámbialo ahí primero.`), { statusCode: 409 })
      await tx.pcComponent.delete({ where: { id } })
      return { deleted: true }
    })
  })

  app.post('/api/admin/pc/builds', async (req, reply) => {
    const { partIds, ...data } = buildInput.parse(req.body)
    const b = await edit(async (tx, editedAt) => {
      if (!(await checkParts(tx, partIds))) throw badParts
      return tx.pcBuild.create({ data: { ...data, partIds: JSON.stringify(partIds), editedAt } })
    })
    return reply.code(201).send(buildDTO(b))
  })
  app.put('/api/admin/pc/builds/:id', async (req) => {
    const { partIds, ...data } = buildInput.parse(req.body)
    return buildDTO(await edit(async (tx, editedAt) => {
      if (!(await checkParts(tx, partIds))) throw badParts
      return tx.pcBuild.update({ where: { id: idOf(req) }, data: { ...data, partIds: JSON.stringify(partIds), editedAt } })
    }))
  })
  app.delete('/api/admin/pc/builds/:id', async (req) => edit(async (tx) => {
    await tx.pcBuild.delete({ where: { id: idOf(req) } })
    return { deleted: true }
  }))

  app.post('/api/admin/pc/programs', async (req, reply) => {
    const data = programInput.parse(req.body)
    return reply.code(201).send(await edit(async (tx, editedAt) => {
      const last = await tx.pcProgram.aggregate({ _max: { sortOrder: true } })
      return tx.pcProgram.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? 0) + 1, editedAt } })
    }))
  })
  app.put('/api/admin/pc/programs/:id', async (req) => {
    const data = programInput.parse(req.body)
    return edit((tx, editedAt) => tx.pcProgram.update({ where: { id: idOf(req) }, data: { ...data, editedAt } }))
  })
  app.delete('/api/admin/pc/programs/:id', async (req) => edit(async (tx) => {
    await tx.pcProgram.delete({ where: { id: idOf(req) } })
    return { deleted: true }
  }))

  /* ---------- Vendedores ---------- */
  app.get('/api/admin/sellers', async () =>
    (await db.user.findMany({ where: { OR: [{ role: 'VENDEDOR' }, { quotes: { some: {} } }] }, select: { ...sellerSelect, role: true }, orderBy: { name: 'asc' } }))
      .map(({ _count, ...u }) => ({ ...u, quotes: _count.quotes })))
  app.post('/api/admin/sellers', admin, async (req, reply) => {
    const s = z.object({ name: sellerName, username, password }).parse(req.body)
    if (await db.user.findFirst({ where: { username: s.username } })) return reply.code(409).send({ error: 'Ese usuario ya está en uso' })
    const u = await db.user.create({
      // El correo es obligatorio en la base, pero los vendedores entran con su usuario
      data: { name: s.name, username: s.username, email: `${s.username}@vendedor.invalid`, passwordHash: await bcrypt.hash(s.password, 10), role: 'VENDEDOR' },
      select: { id: true },
    })
    return reply.code(201).send(u)
  })
  // Quitar el acceso o cambiar la contraseña cierra al instante las sesiones de sus equipos
  app.patch('/api/admin/sellers/:id', admin, async (req) => {
    const s = z.object({ name: sellerName.optional(), active: z.boolean().optional(), password: password.optional() }).parse(req.body)
    await db.user.update({
      where: { id: idOf(req), role: 'VENDEDOR' },
      data: {
        name: s.name, active: s.active,
        ...(s.password && { passwordHash: await bcrypt.hash(s.password, 10) }),
        ...((s.password || s.active === false) && { sessions: { increment: 1 } }),
      },
    })
    return { ok: true }
  })

  /* ---------- Instalador de la app ---------- */
  app.get('/api/admin/app', async () => releaseDTO(await getRelease()))
  app.post('/api/admin/app', { ...admin, bodyLimit: MAX_APK + 1024 * 1024 }, async (req, reply) => {
    const { version } = z.object({ version: z.string().regex(/^\d{1,3}\.\d{1,3}\.\d{1,3}$/, 'Escribe la versión con este formato: 1.2.0') }).parse(req.query)
    const file = await req.file({ limits: { fileSize: MAX_APK, files: 1 } })
    if (!file) return reply.code(400).send({ error: 'No se recibió ningún archivo' })
    return releaseDTO(await saveRelease(file, version))
  })
}
