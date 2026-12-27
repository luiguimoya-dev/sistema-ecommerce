import { createHash } from 'node:crypto'
import { rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { db, parseJson } from './db.js'
import { priceFor } from './pricing.js'

/**
 * Actualiza las laptops desde la hoja de Google (compartida con enlace). Lo usan el panel (/admin/productos/hoja)
 * y `npm run importar:laptops`. Primero compara y muestra los cambios; solo se guarda lo que se apruebe.
 * Actualiza especificaciones y precios, pero conserva stock, fotos, textos y visibilidad.
 * Si la hoja trae PRECIO OFICIAL (Bs), ese manda: es el precio fijo de la tienda y no se calcula con el dólar.
 * La columna sin título que le sigue es el precio con descuento (el oficial se muestra tachado); si parece un error
 * de tipeo (más de 10 % menos), se ignora y se avisa.
 * Sin PRECIO OFICIAL: PRECIO DE COMPRA (o PRECIO EN DOLARES) es el costo en dólares y PRECIO DE VENTA da la ganancia.
 * Si la hoja tiene más de una columna PRECIO OFICIAL, no se adivina: quien actualiza elige cuál usar.
 * La columna antigua PRECIO ACTUAL (Bs) también funciona. La columna de la gráfica puede llamarse GPU o TARJETA DE VIDEO.
 */
const fail = (message: string, statusCode = 400) => Object.assign(new Error(message), { statusCode })

type Prices = { price?: number; compareAtPrice?: number | null; costUsd?: number | null; marginPct?: number | null }
type SheetItem = { slug: string; label: string; specs: Record<string, string>; highlights: string[]; prices: Prices; create: Prisma.ProductUncheckedCreateInput }

/* ---------- Enlace de la hoja (privado: solo lo ve el panel) ---------- */
const LINK_KEY = 'hoja-laptops'

/** Acepta el enlace tal como se copia del navegador y lo convierte en descarga CSV. Solo permite Google Sheets */
export function sheetCsvUrl(link: string) {
  let u: URL
  try { u = new URL(link.trim()) } catch { throw fail('Pega el enlace completo de la hoja de Google (empieza con https://docs.google.com)') }
  const id = u.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,})(?:\/|$)/)?.[1]
  if (u.protocol !== 'https:' || u.hostname !== 'docs.google.com' || !id) throw fail('Ese enlace no es de una hoja de Google. Ábrela y copia el enlace de la barra del navegador.')
  const gid = u.searchParams.get('gid') ?? new URLSearchParams(u.hash.slice(1)).get('gid') ?? '0'
  if (!/^\d+$/.test(gid)) throw fail('El enlace de la hoja no es válido')
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`
}
export async function getSheetLink() {
  return (await db.setting.findUnique({ where: { key: LINK_KEY } }))?.value ?? process.env.LAPTOPS_SHEET_URL ?? ''
}
export async function saveSheetLink(input: unknown) {
  const { link } = z.object({ link: z.string().max(500) }).parse(input)
  sheetCsvUrl(link)
  await db.setting.upsert({ where: { key: LINK_KEY }, update: { value: link.trim() }, create: { key: LINK_KEY, value: link.trim() } })
  return { link: link.trim() }
}

/* ---------- Lectura de la hoja ---------- */
const bs = (n: number | null | undefined) => (n ? `Bs ${n.toLocaleString('es-BO')}` : '')
/** "HP" + "HP 15" → "HP 15" */
const title = (brand: string, name: string) => (name.toLowerCase().startsWith(brand.toLowerCase()) ? name : `${brand} ${name}`)
function parseCsv(text: string) {
  const rows: string[][] = [[]]
  let cell = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { rows.at(-1)!.push(cell); cell = '' }
    else if (c === '\n') { rows.at(-1)!.push(cell); cell = ''; rows.push([]) }
    else if (c !== '\r') cell += c
  }
  rows.at(-1)!.push(cell)
  return rows.map((r) => r.map((x) => x.trim().replace(/\s+/g, ' ')))
}

/** Nombre comercial y código del fabricante, según el texto de la columna MODELO */
const NAMES: Record<string, [string, string?]> = {
  'TUF GAMING F16FX607VJB': ['TUF Gaming F16', 'FX607VJB'],
  'VICTUS 15-fb3032la': ['Victus 15', '15-fb3032la'],
  'TUF GAMING A15FA506NCG': ['TUF Gaming A15', 'FA506NCG'],
  'LOQ 15IAX9': ['LOQ', '15IAX9'],
  'DELL Latitude5440': ['Latitude 5440'],
  'HP 15-fc0': ['HP 15', '15-fc0'],
  'HP 15-fc0275la': ['HP 15', '15-fc0275la'],
  'Acer Aspire AL15-43P': ['Aspire', 'AL15-43P'],
  'VIVOBOOK 15 X1504VAP': ['Vivobook 15', 'X1504VAP'],
  'HP 250R G10': ['HP 250R G10'],
  'Lenovo V15 G4 ABP': ['V15 G4', 'ABP'],
  'HP 15-fc0256la': ['HP 15', '15-fc0256la'],
  'Vivobook Go E1504FA': ['Vivobook Go', 'E1504FA'],
  'HP 255 G10 - A12HBLT': ['HP 255 G10', 'A12HBLT'],
  'Lenovo V15 G4 AMN': ['V15 G4', 'AMN'],
  'LENOVO V15 G4 AMN': ['V15 G4', 'AMN'],
  'Acer Ebook Yoga': ['Ebook Yoga'],
  'Lenovo V15 G5 IRL': ['V15 G5', 'IRL'],
  'HP 15-fc0043la': ['HP 15', '15-fc0043la'],
  'Lenovo V15 G3 IAP': ['V15 G3', 'IAP'],
  'HP 255R G10': ['HP 255R G10'],
  'ENBCTS-45': ['ENBCTS-45'],
  'Advance NV9855': ['NV9855'],
  'HYUNDAI HYBOOK': ['HyBook'],
}
/** Correcciones confirmadas por la tienda (2026-12-03): [modelo, columna, texto viejo, texto nuevo].
 *  Solo se aplican mientras la hoja conserve el texto viejo. */
const FIXES: [RegExp, string, RegExp, string][] = [
  [/A15FA506NCG/, 'MEMORIA RAM', /^8 GB DDR5$/, '8 GB DDR5; 5600 MHz'],
  [/Latitude5440/, 'PANTALLA', /^15,6/, '14'],
  [/X1504VAP|.*Core 3 100U/i, 'PANTALLA', /144 Hz/, '60 Hz'],
]
const BRANDS: Record<string, string> = { LENOVO: 'Lenovo', ACER: 'Acer', DELL: 'Dell', ADVANCE: 'Advance', HYUNDAI: 'Hyundai' }
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
/** "Bs 4.500" → 4500; vacío o ilegible → null */
const money = (s = '') => {
  const n = Number(s.replace(/[.,]\d{2}$/, '').replace(/\D/g, ''))
  return n > 0 ? n : null
}

async function fromDollars(costUsd: number, marginPct: number | null): Promise<Prices> {
  return { costUsd, marginPct, price: (await priceFor(costUsd, marginPct))! }
}

async function readSheet(column?: number) {
  const link = await getSheetLink()
  if (!link) throw fail('Primero guarda el enlace de tu hoja de Google')
  let csv = ''
  try {
    const res = await fetch(sheetCsvUrl(link), { signal: AbortSignal.timeout(20_000) })
    if (res.ok) csv = await res.text()
  } catch (e) {
    if ((e as { statusCode?: number }).statusCode) throw e
    throw fail('No se pudo conectar con Google. Intenta en un minuto.')
  }
  if (!csv.trim() || csv.trimStart().startsWith('<')) throw fail('No se pudo leer la hoja. Revisa que siga compartida como «Cualquier persona con el enlace».')
  const rows = parseCsv(csv)
  const head = rows.findIndex((r) => r[0] === 'NRO')
  const col = (name: string) => {
    const i = rows[head]?.findIndex((h) => h.trim() === name || (name === 'GPU' && h.trim() === 'TARJETA DE VIDEO')) ?? -1
    if (i < 0) throw fail('A la hoja le falta la columna ' + name)
    return i
  }
  const C = Object.fromEntries(['MARCA', 'MODELO', 'PROCESADOR', 'NUCLEOS/HILOS', 'FRECUENCIA BASE / TURBO', 'MEMORIA RAM', 'ALMACENAMIENTO', 'GPU', 'PANTALLA', 'SISTEMA OPERATIVO'].map((k) => [k, col(k)]))
  const optional = (...names: string[]) => rows[head]?.findIndex((h) => names.includes(h.trim())) ?? -1
  const USD = optional('PRECIO DE COMPRA', 'PRECIO EN DOLARES'), SALE_USD = optional('PRECIO DE VENTA'), BS = optional('PRECIO ACTUAL'), BEFORE = optional('ANTES')
  // Columnas con ese título y, si la siguiente no tiene título, su descuento
  const officials = (rows[head] ?? []).flatMap((h, i) => (h.trim() === 'PRECIO OFICIAL' ? [i] : []))
  if (column !== undefined && !officials.includes(column)) throw fail('La hoja cambió. Revisa los cambios otra vez.', 409)
  const OFFICIAL = column ?? officials[0] ?? -1
  const first = rows.slice(head + 1).find((r) => officials.every((i) => money(r[i])))
  const columns = officials.length < 2 ? [] : officials.map((i) => {
    const promo = !rows[head][i + 1]?.trim() ? money(first?.[i + 1]) : null
    return { index: i, letter: String.fromCharCode(65 + i), sample: first ? `${first[C.MODELO]}: ${bs(money(first[i]))}${promo ? `, con descuento ${bs(promo)}` : ''}` : '' }
  })
  const PROMO = OFFICIAL >= 0 && !rows[head][OFFICIAL + 1]?.trim() ? OFFICIAL + 1 : -1
  const warnings: string[] = []

  const items: SheetItem[] = []
  const seen = new Set<string>()
  for (const r of rows.slice(head + 1)) {
    const v = (k: string) => r[C[k]] ?? ''
    if (!v('MARCA') || !v('MODELO')) continue
    for (const [who, column, from, to] of FIXES)
      if (who.test(v('MODELO') + '|' + v('PROCESADOR'))) r[C[column]] = v(column).replace(from, to)
    const brand = BRANDS[v('MARCA')] ?? v('MARCA')
    // Un modelo nuevo que repite la marca ("Acer ETbook") se guarda sin ella
    const [name, model] = NAMES[v('MODELO')] ?? [v('MODELO').toLowerCase().startsWith(brand.toLowerCase() + ' ') ? v('MODELO').slice(brand.length + 1) : v('MODELO')]
    const cpu = v('PROCESADOR').replace(/INTEL CORE/, 'Intel Core').replace(/RYZEN/, 'Ryzen').replace(/ATHLON/, 'Athlon').replace(/SILVER/, 'Silver')
    // "P-core 4/8; E-core 4/4" se suma: 8 núcleos, 12 hilos
    const pairs = [...v('NUCLEOS/HILOS').matchAll(/(\d+)\s*\/\s*(\d+)/g)]
    const cores = pairs.reduce((a, p) => a + Number(p[1]), 0), threads = pairs.reduce((a, p) => a + Number(p[2]), 0)
    const ram = v('MEMORIA RAM')
    const ramSize = ram.match(/\d+ GB/)?.[0] ?? '', ramType = ram.match(/DDR\d/)?.[0] ?? '', mhz = ram.match(/(\d{4}) ?mhz/i)?.[1]
    const [, disk, size] = v('ALMACENAMIENTO').match(/^(\w+ SSD) (.+)$/) ?? []
    const storage = disk ? `${size} SSD ${disk.replace(' SSD', '')}` : v('ALMACENAMIENTO')
    const gpu = v('GPU')
    const vram = gpu.match(/(\d+ [GM]B) (DEDICAD|INTEGRAD|MIXT)/)
    const gpuName = gpu.replace(/ \d+ [GM]B.*$/, '').replace('RADEON', 'Radeon')
    const gpuType = /DEDICAD/.test(gpu) ? 'Dedicada' : /INTEGRAD/.test(gpu) ? 'Integrada' : /MIXT/.test(gpu) ? 'Mixta' : ''
    const scr = v('PANTALLA')
    const inches = scr.match(/^[\d,.]+/)?.[0] ?? '', reso = scr.match(/(FULL HD|HD)?\s*\((\d+ x \d+)\)/), hz = scr.match(/(\d+) Hz/)?.[1]
    const resName = reso ? [reso[1] === 'FULL HD' ? 'Full HD' : reso[1], `(${reso[2]})`].filter(Boolean).join(' ') : ''
    const touch = /touch/i.test(scr)
    const specs = Object.fromEntries(Object.entries({
      Modelo: model ?? '', Procesador: cpu, 'Núcleos / Hilos': cores ? `${cores} Núcleos / ${threads} Hilos` : '',
      'Frecuencia base / turbo': v('FRECUENCIA BASE / TURBO'), 'Tarjeta gráfica': gpuName, 'Tipo de gráfica': gpuType,
      'Memoria de video': vram?.[1] ?? '', 'Memoria RAM': ramSize, 'Tipo de RAM': ramType, 'Velocidad de RAM': mhz ? `${mhz} MHz` : '',
      Almacenamiento: storage, Pantalla: `${inches} pulgadas`, Resolución: resName, 'Frecuencia de pantalla': hz ? `${hz} Hz` : '',
      'Pantalla táctil': touch ? 'Sí' : 'No', 'Sistema operativo': v('SISTEMA OPERATIVO').replace('Profesional', 'Pro'),
    }).filter(([, x]) => x))
    const highlights = [cpu, `${ramSize} ${ramType}`.trim(), storage, `Pantalla ${inches}"${hz ? ` ${hz} Hz` : ''}${touch ? ' táctil' : ''}`]
    const gaming = /RTX/.test(gpu)
    const business = /latitude|\bv15\b|2\d\dr? g\d/i.test(v('MODELO'))

    const slug = slugify([brand, name, model, cpu.replace(/^(intel|amd) /i, '')].join(' '))
    if (seen.has(slug)) throw fail(`Hay una laptop repetida en la hoja: ${brand} ${name} (${cpu})`)
    seen.add(slug)
    const cell = (i: number) => (i < 0 ? '' : r[i]?.trim() ?? '')
    const dollars = (s: string) => Number(s.replace(/[^\d.,]/g, '').replace(/,(\d{1,2})$/, '.$1').replace(/,/g, ''))
    const usd = dollars(cell(USD)), saleUsd = SALE_USD < 0 ? 0 : dollars(cell(SALE_USD))
    const price = money(cell(BS)), before = money(cell(BEFORE))
    // En dólares: costo (el precio se calcula al final). En Bs: precio directo, como antes
    // Venta en dólares mayor al costo: esa es la ganancia del producto; si no, se usa la de por defecto
    const label = `${title(brand, name)}${model ? ` ${model}` : ''} (${cpu})`
    const official = money(cell(OFFICIAL)), promo = money(cell(PROMO))
    const promoOk = !!(official && promo && promo < official && promo >= official * 0.9)
    if (official && promo && !promoOk) warnings.push(`${label}: el descuento de Bs ${promo} no cuadra con el oficial de Bs ${official}. Se usa el oficial, sin descuento.`)
    // Una "venta" de más de 3 veces el costo no son dólares (la hoja la tiene en bolivianos)
    const badSale = !official && usd > 0 && saleUsd > usd * 3
    if (badSale) warnings.push(`${label}: no tiene PRECIO OFICIAL y su PRECIO DE VENTA no parece estar en dólares. No se toca su precio.`)
    // Precio oficial de la hoja: fijo en Bs, sin costo en dólares para que el dólar no lo cambie
    const prices: Prices = official ? { price: promoOk ? promo! : official, compareAtPrice: promoOk ? official : null, costUsd: null, marginPct: null }
      : usd > 0 && !badSale ? await fromDollars(usd, saleUsd > usd ? (saleUsd / usd - 1) * 100 : null) : price ? { price, compareAtPrice: before && before > price ? before : null } : {}
    items.push({ slug, label, specs, highlights, prices, create: {
      price: 0, ...prices, specs: JSON.stringify(specs), highlights: JSON.stringify(highlights), slug, name, brand, categoryId: 'laptops', stock: 0, active: false,
      shortDescription: `${brand} con ${cpu}, ${ramSize} de RAM y ${storage}.`,
      useCases: JSON.stringify(gaming ? ['gaming', 'diseno'] : business ? ['empresa', 'oficina'] : ['estudio', 'oficina', 'hogar']),
      colors: '["#2b2f3a","#0094b3"]',
    } })
  }
  if (!items.length) throw fail('La hoja no tiene laptops para leer')
  return { items, warnings, columns }
}

/* ---------- Comparación y guardado ---------- */
export type SheetChange = { field: string; before: string; after: string }
export type SheetRow = { slug: string; label: string; isNew: boolean; active: boolean; changes: SheetChange[]; note?: string }

async function plan(column?: number) {
  const { items, warnings, columns } = await readSheet(column)
  const saved = new Map((await db.product.findMany({ where: { categoryId: 'laptops' } })).map((p) => [p.slug, p]))
  const rows: SheetRow[] = []
  const writes = new Map<string, SheetItem>()
  for (const it of items) {
    const now = saved.get(it.slug)
    const changes: SheetChange[] = []
    const add = (field: string, before = '', after = '') => { if (before !== after) changes.push({ field, before, after }) }
    const p = it.prices
    if (p.price !== undefined) add('Precio', bs(now?.price), bs(p.price))
    if (p.compareAtPrice !== undefined) add('Precio tachado', bs(now?.compareAtPrice), bs(p.compareAtPrice))
    if (p.costUsd !== undefined) add('Costo en dólares', now?.costUsd ? `${now.costUsd} USD` : '', p.costUsd ? `${p.costUsd} USD` : '')
    if (p.marginPct !== undefined) add('Ganancia', now?.marginPct ? `${now.marginPct.toFixed(1)} %` : '', p.marginPct ? `${p.marginPct.toFixed(1)} %` : '')
    const specs = parseJson<Record<string, string>>(now?.specs, {})
    for (const k of new Set([...Object.keys(it.specs), ...Object.keys(specs)])) add(k, specs[k], it.specs[k])
    if (now) add('Puntos destacados', parseJson<string[]>(now.highlights, []).join(' · '), it.highlights.join(' · '))
    if (!changes.length) continue
    const jump = now?.price && p.price ? Math.abs(p.price / now.price - 1) : 0
    const note = !now ? `Se agrega oculta y sin stock${p.price ? '' : ' (la hoja no tiene su precio)'}. Ponle foto y stock antes de mostrarla.`
      : jump > 0.15 ? `El precio cambia ${Math.round(jump * 100)} %. Revisa que no sea un error.` : undefined
    rows.push({ slug: it.slug, label: it.label, isNew: !now, active: now?.active ?? false, changes, note })
    writes.set(it.slug, it)
  }
  const inSheet = new Set(items.map((i) => i.slug))
  const missing = [...saved.values()].filter((p) => p.active && !inSheet.has(p.slug)).map((p) => [title(p.brand, p.name), parseJson<Record<string, string>>(p.specs, {}).Modelo].filter(Boolean).join(' '))
  // Huella de lo que se mostró: si la hoja o la tienda cambian antes de aprobar, hay que revisar otra vez
  const token = createHash('sha256').update(JSON.stringify([column, rows])).digest('hex').slice(0, 24)
  // Con dos columnas de precio y sin elegir, se muestra la pregunta en lugar de los cambios
  const choose = columns.length > 1 && column === undefined
  return { total: items.length, rows: choose ? [] : rows, warnings: choose ? [] : warnings, missing, columns, column, choose, token, writes }
}

export async function previewSheet(input?: unknown) {
  const { column } = z.object({ column: z.number().int().min(0).optional() }).parse(input ?? {})
  const { writes: _, ...view } = await plan(column)
  return view
}

/** Copia de la base junto a la original (se queda solo la última), por si hay que volver atrás */
async function backup() {
  const [{ file }] = await db.$queryRawUnsafe<{ file: string }[]>('PRAGMA database_list')
  const dest = join(dirname(file), 'antes-de-la-hoja.db'), tmp = dest + '.tmp'
  await rm(tmp, { force: true })
  await db.$executeRawUnsafe(`VACUUM INTO '${tmp.replaceAll("'", "''")}'`)
  await rename(tmp, dest)
}

/** Guarda solo las laptops elegidas, todas juntas o ninguna */
export async function applySheet(input: unknown) {
  const { token, slugs, column } = z.object({ column: z.number().int().min(0).optional(), token: z.string(), slugs: z.array(z.string()).min(1, 'Elige al menos una laptop').max(500) }).parse(input)
  const p = await plan(column)
  if (p.choose) throw fail('Elige primero qué columna de precio usar')
  if (p.token !== token) throw fail('La hoja o la tienda cambiaron mientras revisabas. Revisa los cambios otra vez.', 409)
  const chosen = [...new Set(slugs)].map((s) => p.writes.get(s)).filter((x): x is SheetItem => !!x)
  const isNew = new Set(p.rows.filter((r) => r.isNew).map((r) => r.slug))
  if (!chosen.length) throw fail('Elige al menos una laptop')
  await backup()
  await db.$transaction(chosen.map((it) => isNew.has(it.slug)
    ? db.product.create({ data: it.create })
    : db.product.update({ where: { slug: it.slug }, data: { specs: JSON.stringify(it.specs), highlights: JSON.stringify(it.highlights), ...it.prices } })))
  return { created: chosen.filter((c) => isNew.has(c.slug)).length, updated: chosen.filter((c) => !isNew.has(c.slug)).length }
}
