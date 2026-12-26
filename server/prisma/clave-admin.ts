/**
 * Deja al administrador con el usuario y la contraseña escritos en server/.env.
 * Sirve si se olvidó la contraseña del panel. No toca productos ni pedidos.
 * Ejecutar con: npm run admin:clave
 */
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()
const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD ?? ''

async function main() {
  if (password.length < 10) throw new Error('ADMIN_PASSWORD debe tener al menos 10 caracteres en server/.env')
  const user = await db.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' } })
  if (!user) throw new Error('No hay ningún administrador en la base')
  await db.user.update({ where: { id: user.id }, data: { username, passwordHash: await bcrypt.hash(password, 10) } })
  console.log('Listo: ya puedes entrar al panel con el usuario y la contraseña de server/.env')
}

main().catch((e) => { console.error((e as Error).message); process.exitCode = 1 }).finally(() => db.$disconnect())
