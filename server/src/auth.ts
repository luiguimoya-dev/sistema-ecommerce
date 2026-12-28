import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import fjwt from '@fastify/jwt'
import fp from 'fastify-plugin'
import { db } from './db.js'
import { env } from './env.js'

export type Role = 'ADMIN' | 'STAFF' | 'VENDEDOR'
export interface TokenUser { sub: string; email: string; username?: string; name: string; role: Role; /** 'app' = sesión larga de la app del cotizador */ scope?: 'app'; sv?: number }

declare module '@fastify/jwt' {
  interface FastifyJWT { payload: TokenUser; user: TokenUser }
}
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>
    authenticateApp: (req: FastifyRequest, reply: FastifyReply) => Promise<void>
    requireAdmin: (req: FastifyRequest, reply: FastifyReply) => Promise<void>
  }
}

/** Autenticación por JWT (Bearer). Roles: ADMIN (todo), STAFF (pedidos y stock) y VENDEDOR (solo la app del cotizador). */
export const authPlugin = fp(async (app: FastifyInstance) => {
  await app.register(fjwt, { secret: env.JWT_SECRET, sign: { expiresIn: '12h' } })

  // Se revisa al usuario en cada pedido: si se le quita el acceso, deja de entrar en ese momento
  const check = (scope?: 'app') => async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify()
    } catch {
      return reply.code(401).send({ error: 'Sesión inválida o expirada' })
    }
    const u = await db.user.findUnique({ where: { id: req.user.sub }, select: { active: true, sessions: true, role: true, name: true } })
    if (!u?.active || u.sessions !== (req.user.sv ?? 0) || req.user.scope !== scope || (!scope && u.role === 'VENDEDOR'))
      return reply.code(401).send({ error: 'Sesión inválida o expirada' })
    req.user.role = u.role
    req.user.name = u.name
  }
  app.decorate('authenticate', check())
  app.decorate('authenticateApp', check('app'))

  app.decorate('requireAdmin', async (req: FastifyRequest, reply: FastifyReply) => {
    if (req.user?.role !== 'ADMIN') return reply.code(403).send({ error: 'Solo un administrador puede hacer esto' })
  })
})
