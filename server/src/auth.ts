import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import fjwt from '@fastify/jwt'
import fp from 'fastify-plugin'
import { env } from './env.js'

export type Role = 'ADMIN' | 'STAFF'
export interface TokenUser { sub: string; email: string; username?: string; name: string; role: Role }

declare module '@fastify/jwt' {
  interface FastifyJWT { payload: TokenUser; user: TokenUser }
}
declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (req: FastifyRequest, reply: FastifyReply) => Promise<void>
    requireAdmin: (req: FastifyRequest, reply: FastifyReply) => Promise<void>
  }
}

/** Autenticación por JWT (Bearer). Roles: ADMIN (todo) y STAFF (pedidos y stock). */
export const authPlugin = fp(async (app: FastifyInstance) => {
  await app.register(fjwt, { secret: env.JWT_SECRET, sign: { expiresIn: '12h' } })

  app.decorate('authenticate', async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      await req.jwtVerify()
    } catch {
      return reply.code(401).send({ error: 'Sesión inválida o expirada' })
    }
  })

  app.decorate('requireAdmin', async (req: FastifyRequest, reply: FastifyReply) => {
    if (req.user?.role !== 'ADMIN') return reply.code(403).send({ error: 'Solo un administrador puede hacer esto' })
  })
})
