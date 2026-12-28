import type { FastifyInstance } from 'fastify'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { z } from 'zod'
import { db } from '../db.js'
import { checkLogin } from '../routes/admin.js'
import { bump, getPcCatalog, mergeCatalog, quoteDTO, quoteInput, saveQuote } from './datos.js'
import { canDownload, downloadUrl, getRelease, releasePath } from './instalador.js'

const PAGE = 200
const RESERVE = 10

/** Rutas que usa la app móvil. Cada vendedor entra con su usuario; la sesión dura 6 meses o hasta que se le quite el acceso */
export async function cotizadorAppRoutes(app: FastifyInstance) {
  app.post('/api/app/login', { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } }, async (req, reply) => {
    const { usuario, password } = z.object({ usuario: z.string().trim().toLowerCase().min(1, 'Escribe tu usuario'), password: z.string().min(1, 'Escribe tu contraseña') }).parse(req.body)
    const user = await checkLogin(usuario, password)
    if (!user) return reply.code(401).send({ error: 'Usuario o contraseña incorrectos' })
    const token = app.jwt.sign({ sub: user.id, email: user.email, name: user.name, role: user.role, sv: user.sessions, scope: 'app' }, { expiresIn: '180d' })
    return { token, user: { id: user.id, name: user.name, username: user.username ?? user.email, role: user.role } }
  })

  /**
   * Un solo viaje: la app manda lo que cambió y recibe lo nuevo del panel.
   * El vendedor recibe sus cotizaciones; el administrador y el personal, todas.
   */
  app.post('/api/app/sync', { onRequest: [app.authenticateApp], bodyLimit: 8 * 1024 * 1024, config: { rateLimit: { max: 120, timeWindow: '1 minute' } } }, async (req) => {
    const body = z.object({
      cursor: z.number().int().min(0).default(0),
      catalogVersion: z.number().int().default(-1),
      numbers: z.number().int().min(0).default(0),
      quotes: z.array(z.unknown()).max(100).default([]),
    }).parse(req.body)
    const user = { id: req.user.sub, name: req.user.name, role: req.user.role }

    const sent: string[] = []
    const rejected: string[] = []
    for (const raw of body.quotes) {
      // Una cotización con datos raros no debe trabar a las demás
      const q = quoteInput.safeParse(raw)
      const id = String((raw as { id?: unknown } | null)?.id ?? '')
      if (q.success && (await saveQuote(user, q.data))) sent.push(id)
      else rejected.push(id)
    }

    const mine = user.role === 'VENDEDOR' ? { sellerId: user.id } : {}
    const [changed, echo] = await Promise.all([
      db.quote.findMany({ where: { ...mine, rev: { gt: body.cursor } }, orderBy: { rev: 'asc' }, take: PAGE }),
      db.quote.findMany({ where: { ...mine, id: { in: sent } } }),
    ])
    const quotes = [...new Map([...changed, ...echo].map((q) => [q.id, q])).values()]

    // Números guardados en el equipo, para poder cotizar sin internet sin repetirlos
    const need = body.numbers < RESERVE / 2 ? RESERVE - body.numbers : 0
    const last = need ? await db.$transaction((tx) => bump(tx, 'quoteNumber', need)) : 0
    await db.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } })

    const catalog = await getPcCatalog()
    const release = await getRelease()
    return {
      user: { id: user.id, name: user.name, role: user.role },
      quotes: quotes.map(quoteDTO),
      rejected,
      cursor: changed.at(-1)?.rev ?? body.cursor,
      more: changed.length === PAGE,
      numbers: Array.from({ length: need }, (_, i) => last - need + 1 + i),
      catalog: catalog.version === body.catalogVersion ? null : catalog,
      release: release && { version: release.version, url: downloadUrl(release, 60) },
    }
  })

  app.post('/api/app/catalog/merge', { onRequest: [app.authenticateApp, app.requireAdmin], bodyLimit: 4 * 1024 * 1024 }, async (req) => mergeCatalog(req.body))

  // Solo funciona con un enlace vigente, que se genera en el panel
  app.get('/api/app/descargar/:token', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req, reply) => {
    const r = await getRelease()
    const file = r && canDownload(r, (req.params as { token: string }).token) ? await stat(releasePath(r)).catch(() => null) : null
    if (!r || !file) return reply.code(404).send({ error: 'Este enlace ya venció. La app se descarga desde el panel de administración.' })
    return reply.header('Cache-Control', 'no-store').header('Content-Length', file.size).header('Content-Disposition', `attachment; filename="Cotizador-NovaTech-${r.version}.apk"`)
      .type('application/vnd.android.package-archive').send(createReadStream(releasePath(r)))
  })
}
