/**
 * Pone una contraseña nueva al administrador cuando se olvidó. No toca productos ni pedidos.
 * En internet: consola del servicio en Railway → node dist/clave.js
 * En la PC: npm run admin:clave
 */
import { createInterface } from 'node:readline'
import bcrypt from 'bcryptjs'
import { db } from './db.js'

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true })
const lines = rl[Symbol.asyncIterator]()
// La contraseña no se muestra al escribirla
;(rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = () => {}

async function ask(text: string) {
  process.stdout.write(text)
  const { value } = await lines.next()
  process.stdout.write('\n')
  return String(value ?? '').trim()
}

try {
  const user = await db.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' } })
  if (!user) throw new Error('No hay ningún administrador en la base')
  console.log(`Tu usuario es: ${user.username ?? user.email}`)
  const next = await ask('Escribe la contraseña nueva (no se verá) y presiona Enter: ')
  if (next.length < 10) throw new Error('No se cambió: debe tener al menos 10 caracteres. Vuelve a intentarlo.')
  if ((await ask('Escríbela otra vez y presiona Enter: ')) !== next) throw new Error('No se cambió: las dos no son iguales. Vuelve a intentarlo.')
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10) } })
  console.log('LISTO: ya puedes entrar al panel con tu contraseña nueva.')
} catch (e) {
  console.log((e as Error).message)
  process.exitCode = 1
} finally {
  rl.close()
  await db.$disconnect()
}
