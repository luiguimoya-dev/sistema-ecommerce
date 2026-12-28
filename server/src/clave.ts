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
let label = ''
// En lugar de la contraseña se ve un asterisco por cada letra
;(rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s) => {
  if (!s.includes('\n')) process.stdout.write(`\r\x1b[2K${label}${'*'.repeat(rl.line.length)}`)
}

async function ask(text: string) {
  label = text
  process.stdout.write(text)
  const { value, done } = await lines.next()
  process.stdout.write('\n')
  if (done) throw new Error('Cancelado: la contraseña no se cambió.')
  return String(value ?? '').trim()
}

try {
  const user = await db.user.findFirst({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' } })
  if (!user) throw new Error('No hay ningún administrador en la base')
  console.log(`Tu usuario es: ${user.username ?? user.email}`)
  console.log('Escribe una contraseña nueva de 10 letras o más y presiona Enter.')
  let next = ''
  while (!next) {
    const first = await ask('Contraseña nueva: ')
    if (first.length < 10) console.log(`Muy corta: tiene ${first.length} y necesita 10 o más. Intenta otra vez.`)
    else if ((await ask('Repítela: ')) !== first) console.log('No son iguales. Empecemos de nuevo.')
    else next = first
  }
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10), sessions: { increment: 1 } } })
  console.log('LISTO: ya puedes entrar al panel con tu contraseña nueva.')
} catch (e) {
  console.log((e as Error).message)
  process.exitCode = 1
} finally {
  rl.close()
  await db.$disconnect()
}
