import Fastify, { type FastifyError } from 'fastify'
import compress from '@fastify/compress'
import cors from '@fastify/cors'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'
import fstatic from '@fastify/static'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ZodError } from 'zod'
import { Prisma } from '@prisma/client'
import { env } from './env.js'
import { authPlugin } from './auth.js'
import { OrderError } from './orders.js'
import { publicRoutes } from './routes/public.js'
import { assistantRoutes } from './assistant.js'
import { renderIndex, seoRoutes } from './seo.js'
import { techiAdminRoutes } from './techiLearning.js'
import { catalogRoutes } from './catalog/pdf.js'
import { cotizadorAdminRoutes } from './cotizador/panel.js'
import { cotizadorAppRoutes } from './cotizador/app.js'
import { pcPublicRoutes } from './cotizador/publico.js'
import { adminRoutes, authRoutes, UPLOAD_DIR } from './routes/admin.js'

export async function buildApp() {
  const app = Fastify({ logger: { level: env.NODE_ENV === 'production' ? 'info' : 'warn' }, trustProxy: true })

  // Compresión gzip/brotli: la tienda y la API pesan mucho menos al viajar (el chat en streaming no se comprime)
  await app.register(compress, { global: true, threshold: 1024, encodings: ['br', 'gzip'] })
  await app.register(cors, { origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()), credentials: false })
  // Railway pone la IP real del visitante en x-real-ip; así el límite de intentos es por persona
  await app.register(rateLimit, { global: false, keyGenerator: (req) => String(req.headers['x-real-ip'] ?? req.ip) })
  await app.register(multipart, { limits: { fileSize: 5 * 1024 * 1024, files: 1 } })
  await app.register(authPlugin)

  mkdirSync(UPLOAD_DIR, { recursive: true })
  // Las imágenes subidas tienen nombre único: el navegador puede guardarlas 1 año sin volver a pedirlas
  await app.register(fstatic, { root: UPLOAD_DIR, prefix: '/uploads/', decorateReply: false,
    // El instalador de la app no es público: se descarga solo con un enlace del panel
    allowedPath: (path) => !/(^|[\\/])app([\\/]|$)/i.test(path), maxAge: '365d', immutable: true })

  // Si la tienda está compilada (app/dist), el mismo servidor la sirve: un solo despliegue.
  const webDist = join(process.cwd(), '..', 'app', 'dist')
  if (existsSync(webDist)) {
    await app.register(fstatic, {
      root: webDist,
      prefix: '/',
      wildcard: false,
      index: false, // la portada pasa por renderIndex, para que lleve la vista previa de WhatsApp
      // Archivos con huella (assets/*-hash.js) se guardan 1 año; index.html y el service worker siempre se revisan
      setHeaders: (res, path) => {
        res.header('Cache-Control', /dist[\\/]assets[\\/]/.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache')
      },
    })
    // El cotizador en versión web (iPhone, iPad, Mac): sus archivos los sirve el bloque de arriba
    if (existsSync(join(webDist, 'cotizador', 'index.html'))) {
      app.get('/cotizador', (_req, reply) => reply.redirect('/cotizador/'))
      app.get('/cotizador/', (_req, reply) => reply.header('Cache-Control', 'no-cache').sendFile('cotizador/index.html'))
    }
    app.setNotFoundHandler((req, reply) =>
      /^\/(api|uploads)\//.test(req.url)
        ? reply.code(404).send({ error: 'Ruta no encontrada' })
        // index.html con título, descripción y vista previa de la página (productos incluidos) para Google y WhatsApp
        : renderIndex(req, webDist).then((html) => reply.type('text/html; charset=utf-8').header('Cache-Control', 'no-cache').send(html)),
    )
  }

  app.setErrorHandler((err: FastifyError, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: err.issues[0]?.message ?? 'Datos inválidos', issues: err.issues })
    if (err instanceof OrderError) return reply.code(err.statusCode).send({ error: err.message })
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2002') return reply.code(409).send({ error: 'Ya existe un registro con ese valor (por ejemplo, el slug)' })
      if (err.code === 'P2025') return reply.code(404).send({ error: 'Registro no encontrado' })
      if (err.code === 'P2003') return reply.code(400).send({ error: 'Referencia inválida (revisa la categoría)' })
    }
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ error: err.message })
    app.log.error(err)
    return reply.code(500).send({ error: 'Error interno del servidor' })
  })

  await app.register(publicRoutes)
  await app.register(assistantRoutes)
  await app.register(seoRoutes)
  await app.register(catalogRoutes)
  await app.register(pcPublicRoutes)
  await app.register(authRoutes)
  await app.register(adminRoutes)
  await app.register(techiAdminRoutes)
  await app.register(cotizadorAdminRoutes)
  await app.register(cotizadorAppRoutes)
  return app
}
