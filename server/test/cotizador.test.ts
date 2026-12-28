// Pruebas del cotizador. Usan una base nueva en una carpeta temporal: nunca tocan la tienda.
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'

const dir = mkdtempSync(join(tmpdir(), 'novatech-'))
process.env.DATABASE_URL = `file:${join(dir, 'prueba.db').replace(/\\/g, '/')}`
process.env.UPLOAD_DIR = join(dir, 'uploads')
process.env.JWT_SECRET = 'solo-para-las-pruebas-locales-123456'
execSync('npx prisma migrate deploy', { stdio: 'pipe' })

const { buildApp } = await import('../src/app.js')
const { db } = await import('../src/db.js')
const app = await buildApp()
const clave = randomUUID()
let ip = 0

const call = async (method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, token?: string, payload?: unknown) => {
  // Cada llamada desde otra IP, para no chocar con el límite de intentos
  const r = await app.inject({ method, url, payload: payload as object, headers: { 'x-real-ip': `10.0.${ip >> 8}.${ip++ & 255}`, ...(token && { authorization: `Bearer ${token}` }) } })
  return { code: r.statusCode, body: r.json() as any, headers: r.headers, raw: r }
}
const entrar = async (usuario: string, password = clave) => (await call('POST', '/api/app/login', undefined, { usuario, password })).body.token as string
const sync = async (token: string, body: object = {}) => (await call('POST', '/api/app/sync', token, body)).body
const cotizacion = (extra: object = {}) => ({
  id: randomUUID(), number: 1, reserved: false, type: 'escritorio', status: 'borrador', sellerName: '', customerName: 'Cliente', phone: '70000000', buildName: 'AMD Athlon',
  basePrice: 5300, quantity: 2, discount: 100, validDays: 7, warrantyMonths: 36, showPrices: false, includePrograms: false, notes: '',
  items: [{ type: 'ram', name: '16 GB DDR4', price: 350, quantity: 1, originId: 'ram-16-d4', includedId: 'ram-8-d4' }],
  createdAt: new Date().toISOString(), updatedAt: new Date(Date.now() - 60_000).toISOString(), ...extra,
})

let panel = '', jefe = '', ana = '', beto = ''
before(async () => {
  await db.user.create({ data: { name: 'Jefe', username: 'jefe', email: 'jefe@prueba.invalid', role: 'ADMIN', passwordHash: await bcrypt.hash(clave, 4) } })
  panel = (await call('POST', '/api/auth/login', undefined, { usuario: 'jefe', password: clave })).body.token
  for (const u of ['ana', 'beto']) assert.equal((await call('POST', '/api/admin/sellers', panel, { name: u, username: u, password: clave })).code, 201)
  ;[jefe, ana, beto] = await Promise.all(['jefe', 'ana', 'beto'].map((u) => entrar(u)))
})
after(async () => {
  await app.close()
  await db.$disconnect()
  rmSync(dir, { recursive: true, force: true })
})

test('un vendedor no entra al panel, ni con su sesión de la app', async () => {
  assert.equal((await call('POST', '/api/auth/login', undefined, { usuario: 'ana', password: clave })).code, 403)
  for (const url of ['/api/admin/stats', '/api/admin/pricing', '/api/admin/orders', '/api/admin/techi', '/api/admin/quotes', '/api/admin/pc', '/api/admin/sellers', '/api/auth/me'])
    assert.equal((await call('GET', url, ana)).code, 401, url)
  assert.equal((await call('GET', '/api/admin/stats', jefe)).code, 401, 'la sesión larga del administrador tampoco sirve en el panel')
  assert.equal((await call('POST', '/api/app/sync', panel, {})).code, 401)
  assert.equal((await call('POST', '/api/app/sync', undefined, {})).code, 401)
  assert.equal((await call('POST', '/api/app/catalog/merge', ana, { components: [], builds: [], programs: [] })).code, 403)
  assert.equal((await call('GET', '/api/admin/stats', panel)).code, 200)
})

test('las respuestas nunca llevan contraseñas ni costos', async () => {
  const todo = JSON.stringify([(await call('GET', '/api/admin/sellers', panel)).body, await sync(ana, { numbers: 10 }), (await call('GET', '/api/products')).body])
  for (const x of ['passwordHash', 'costUsd', 'marginPct', '.invalid']) assert.ok(!todo.includes(x), x)
})

test('cada vendedor ve lo suyo, el administrador todo, y los números no se repiten', async () => {
  const a = cotizacion(), b = cotizacion()
  const ra = await sync(ana, { quotes: [a] })
  const rb = await sync(beto, { quotes: [b] })
  assert.equal(ra.quotes[0].number, 1)
  assert.equal(ra.quotes[0].total, (5300 + 350) * 2 - 100)
  assert.equal(ra.numbers.length, 10)
  assert.notEqual(rb.quotes[0].number, 1)
  assert.ok(!ra.numbers.includes(rb.quotes[0].number) && !rb.numbers.some((n: number) => ra.numbers.includes(n)))
  assert.deepEqual(rb.quotes.map((q: any) => q.id), [b.id])
  assert.equal((await sync(jefe)).quotes.length, 2)

  // Ana usa un número que tenía reservado: se respeta
  const c = cotizacion({ number: ra.numbers[3], reserved: true })
  assert.equal((await sync(ana, { cursor: ra.cursor, quotes: [c] })).quotes[0].number, ra.numbers[3])
  // Beto no puede tocar la de Ana
  const robo = await sync(beto, { cursor: rb.cursor, quotes: [{ ...a, customerName: 'Cambiado', updatedAt: new Date().toISOString() }] })
  assert.deepEqual(robo.rejected, [a.id])
  assert.equal((await db.quote.findUniqueOrThrow({ where: { id: a.id } })).customerName, 'Cliente')
})

test('muchos equipos a la vez no repiten números', async () => {
  const r = await Promise.all(Array.from({ length: 12 }, (_, i) => sync([ana, beto, jefe][i % 3], { quotes: [cotizacion()] })))
  assert.ok(r.every((x) => x.rejected?.length === 0), JSON.stringify(r.find((x) => !x.rejected)))
  const n = (await db.quote.findMany()).map((q) => q.number).concat(r.flatMap((x) => x.numbers))
  assert.equal(new Set(n).size, n.length)
})

test('gana el cambio más nuevo y lo del panel llega a la app', async () => {
  const q = cotizacion()
  const r = await sync(ana, { quotes: [q] })
  assert.equal((await call('PATCH', `/api/admin/quotes/${q.id}`, panel, { status: 'aceptada' })).body.status, 'aceptada')
  const nuevo = await sync(ana, { cursor: r.cursor })
  assert.deepEqual(nuevo.quotes.map((x: any) => [x.id, x.status]), [[q.id, 'aceptada']])
  // Un cambio viejo que llega tarde no pisa al del panel, y la app recibe la versión buena
  const tarde = await sync(ana, { cursor: nuevo.cursor, quotes: [{ ...q, status: 'rechazada' }] })
  assert.equal(tarde.quotes[0].status, 'aceptada')
  // Un reloj adelantado no bloquea los cambios que siguen
  await sync(ana, { quotes: [{ ...q, notes: 'futuro', updatedAt: new Date(Date.now() + 9e8).toISOString() }] })
  await new Promise((ok) => setTimeout(ok, 5))
  assert.equal((await call('PATCH', `/api/admin/quotes/${q.id}`, panel, { status: 'enviada' })).body.status, 'enviada')
  // Borrar en la app la quita del panel
  await new Promise((ok) => setTimeout(ok, 5))
  await sync(ana, { quotes: [{ ...q, deleted: true, updatedAt: new Date().toISOString() }] })
  assert.ok(!(await call('GET', '/api/admin/quotes?pageSize=100', panel)).body.items.some((x: any) => x.id === q.id))
})

test('una cotización con datos malos no traba a las demás', async () => {
  const buena = cotizacion()
  const r = await sync(ana, { quotes: [{ id: 'mala' }, { ...cotizacion(), basePrice: -5 }, null, buena] })
  assert.equal(r.rejected.length, 3)
  assert.ok(r.quotes.some((q: any) => q.id === buena.id))
})

test('la lista de precios se edita en el panel y llega a la app', async () => {
  const r = await sync(ana)
  assert.deepEqual([r.catalog.components.length, r.catalog.builds.length, r.catalog.programs.length], [27, 8, 22])
  assert.equal((await sync(ana, { catalogVersion: r.catalog.version })).catalog, null)
  const ram = r.catalog.components.find((c: any) => c.id === 'ram-16-d4')
  assert.equal((await call('PUT', '/api/admin/pc/components/ram-16-d4', panel, { ...ram, price: 400 })).body.price, 400)
  assert.equal((await sync(ana, { catalogVersion: r.catalog.version })).catalog.components.find((c: any) => c.id === 'ram-16-d4').price, 400)
  assert.equal((await call('DELETE', '/api/admin/pc/components/cpu-athlon', panel)).code, 409)
  assert.equal((await call('POST', '/api/admin/pc/builds', panel, { name: 'X', price: 100, partIds: ['ram-8-d4', 'ram-16-d4'] })).code, 400)
  assert.equal((await call('POST', '/api/admin/pc/builds', panel, { name: 'X', price: 100, partIds: ['ram-8-d4', 'cpu-athlon'] })).code, 201)
})

test('los precios que el administrador ya tenía en su tablet pasan al panel una vez, sin pisar los del panel', async () => {
  const cat = (await sync(jefe)).catalog
  const con = (id: string, price: number) => ({ ...cat.components.find((c: any) => c.id === id), price })
  const body = { components: [con('ssd-1tb', 700), con('ram-16-d4', 999), { ...con('mon-22', 850), id: randomUUID(), name: '24 pulgadas' }], builds: [{ ...cat.builds.find((b: any) => b.id === 'equipo-1'), price: 5450 }], programs: [] }
  assert.equal((await call('POST', '/api/app/catalog/merge', jefe, body)).code, 200)
  const p = Object.fromEntries((await db.pcComponent.findMany()).map((c) => [c.name, c.price]))
  assert.deepEqual([p['1 TB SSD NVMe'], p['16 GB DDR4'], p['24 pulgadas']], [700, 400, 850])
  assert.equal((await db.pcBuild.findUniqueOrThrow({ where: { id: 'equipo-1' } })).price, 5450)
})

test('quitar el acceso cierra la sesión al instante', async () => {
  const id = (await db.user.findUniqueOrThrow({ where: { username: 'beto' } })).id
  await call('PATCH', `/api/admin/sellers/${id}`, panel, { active: false })
  assert.equal((await call('POST', '/api/app/sync', beto, {})).code, 401)
  assert.equal((await call('POST', '/api/app/login', undefined, { usuario: 'beto', password: clave })).code, 401)
  // Al volver a darle acceso, la sesión vieja sigue cerrada
  await call('PATCH', `/api/admin/sellers/${id}`, panel, { active: true })
  assert.equal((await call('POST', '/api/app/sync', beto, {})).code, 401)
  assert.ok(await entrar('beto'))
  // Desde aquí no se puede tocar a un administrador
  const jefeId = (await db.user.findUniqueOrThrow({ where: { username: 'jefe' } })).id
  assert.equal((await call('PATCH', `/api/admin/sellers/${jefeId}`, panel, { active: false })).code, 404)
})

test('cambiar la contraseña cierra las demás sesiones y deja abierta la actual', async () => {
  const nueva = randomUUID()
  const r = await call('POST', '/api/auth/password', panel, { current: clave, next: nueva })
  assert.equal(r.code, 200)
  assert.equal((await call('POST', '/api/app/sync', jefe, {})).code, 401)
  assert.equal((await call('GET', '/api/admin/stats', panel)).code, 401)
  panel = r.body.token
  assert.equal((await call('GET', '/api/admin/stats', panel)).code, 200)
})

test('el instalador se sube en el panel y solo se baja con un enlace vigente', async () => {
  const subir = (contenido: string, nombre: string, version: string, token = panel) => app.inject({
    method: 'POST', url: `/api/admin/app?version=${version}`,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'multipart/form-data; boundary=X' },
    payload: Buffer.from(`--X\r\nContent-Disposition: form-data; name="file"; filename="${nombre}"\r\nContent-Type: application/octet-stream\r\n\r\n${contenido}\r\n--X--\r\n`, 'latin1'),
  })
  assert.equal((await subir('hola', 'app.apk', '1.2.0')).statusCode, 400)
  assert.equal((await subir('PK\x03\x04', 'app.zip', '1.2.0')).statusCode, 400)
  assert.equal((await subir('PK\x03\x04', 'app.apk', '1.2.0', ana)).statusCode, 401)
  const grande = 'PK\x03\x04' + 'x'.repeat(7 * 1024 * 1024) // más que el límite de las fotos
  assert.equal((await subir(grande, 'app.apk', '1.2.0')).statusCode, 200)
  const { release } = await sync(ana)
  assert.equal(release.version, '1.2.0')
  const archivo = await app.inject({ url: release.url })
  assert.equal(archivo.statusCode, 200)
  assert.equal(archivo.rawPayload.length, grande.length)
  assert.match(String(archivo.headers['content-type']), /android/)
  // El panel da su propio enlace, y solo a quien entró
  const enPanel = (await call('GET', '/api/admin/app', panel)).body.release
  assert.equal((await app.inject({ url: enPanel.url })).statusCode, 200)
  assert.equal((await call('GET', '/api/admin/app')).code, 401)
  assert.equal((await call('GET', '/api/admin/app', ana)).code, 401)
  // El archivo no se puede abrir directo, ni con el enlace vencido o cambiado
  const { readdirSync } = await import('node:fs')
  const { UPLOAD_DIR } = await import('../src/routes/admin.js')
  const [archivoEnDisco] = readdirSync(`${UPLOAD_DIR}/app`)
  for (const ruta of ['app/', 'APP/', './app/', '%61pp/', 'app%2F', '/app/', 'x/../app/'])
    assert.notEqual((await app.inject({ url: `/uploads/${ruta}${archivoEnDisco}` })).statusCode, 200, ruta)
  const [vence, firma] = enPanel.url.split('/').pop().split('-')
  assert.equal((await app.inject({ url: `/api/app/descargar/${(parseInt(vence, 36) + 60_000).toString(36)}-${firma}` })).statusCode, 404)
  // Otra versión: el enlace anterior deja de servir y el archivo se borra
  await subir('PK\x03\x04nuevo', 'app.apk', '1.3.0')
  assert.equal((await app.inject({ url: release.url })).statusCode, 404)
  assert.equal((await app.inject({ url: (await sync(ana)).release.url })).rawPayload.length, 'PK\x03\x04nuevo'.length)
  assert.equal((await app.inject({ url: '/api/app/descargar/otro' })).statusCode, 404)
})
