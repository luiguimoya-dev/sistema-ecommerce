import { createHash } from 'node:crypto'
import { rename, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { db, parseJson } from './db.js'
import { priceFor } from './pricing.js'

/**
 * Actualiza los productos desde la hoja de Google (compartida con enlace): laptops (la pestaña del enlace),
 * impresoras (pestaña IMPRESORAS) y monitores y gabinetes (pestaña PC ESCRITORIO). Lo usan el panel (/admin/productos/hoja)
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
type SheetItem = { slug: string; label: string; specs: Record<string, string>; highlights: string[]; prices: Prices; create: Prisma.ProductUncheckedCreateInput; merge?: boolean }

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

/** Descarga una pestaña en CSV */
async function download(url: string) {
  let csv = ''
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) })
    if (res.ok) csv = await res.text()
  } catch {
    throw fail('No se pudo conectar con Google. Intenta en un minuto.')
  }
  if (!csv.trim() || csv.trimStart().startsWith('<')) throw fail('No se pudo leer la hoja. Revisa que siga compartida como «Cualquier persona con el enlace».')
  return parseCsv(csv)
}

/* ---------- Otras pestañas: impresoras, monitores y gabinetes ---------- */
const OTHER_BRANDS: Record<string, string> = { ...BRANDS, EPSON: 'Epson', CANON: 'Canon', BROTHER: 'Brother', SAMSUNG: 'Samsung', XIAOMI: 'Xiaomi', DELUX: 'Delux', INVADER: 'Invader', DEEPCOOL: 'DeepCool', CHECKPOINT: 'Checkpoint', ALPHA: 'Alpha', HALION: 'Halion', IRIS: 'Iris' }
const brandName = (s: string) => OTHER_BRANDS[s.toUpperCase()] ?? s
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
const filled = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v))
/** El precio de la tienda es el de bolivianos: la columna siguiente a PRECIO (que está en dólares) o la titulada PRECIO BS. */
const bsColumn = (heads: string[], from: number, to: number) => {
  for (let i = from; i < to; i++) if (/^PRECIO (BS|EN BS)/i.test(heads[i])) return i
  for (let i = from; i < to; i++) if (heads[i] === 'PRECIO' && !heads[i + 1]) return i + 1
  return -1
}

function extra(d: { brand: string; name: string; model?: string; slug: string; category: string; shape?: string; price: number | null; specs: Record<string, string>; highlights: string[]; text: string; useCases: string[]; colors: string[] }): SheetItem {
  const specs = filled({ Modelo: d.model ?? '', ...d.specs })
  const highlights = d.highlights.filter(Boolean)
  const prices: Prices = d.price ? { price: d.price, costUsd: null, marginPct: null } : {}
  return { slug: d.slug, label: title(d.brand, d.name) + (d.model && !d.name.includes(d.model) ? ` ${d.model}` : ''), specs, highlights, prices, merge: true, create: {
    price: 0, ...prices, slug: d.slug, name: d.name, brand: d.brand, categoryId: d.category, shape: d.shape ?? null, stock: 0, active: false,
    shortDescription: d.text, specs: JSON.stringify(specs), highlights: JSON.stringify(highlights), useCases: JSON.stringify(d.useCases), colors: JSON.stringify(d.colors),
  } }
}

function readPrinters(rows: string[][]) {
  const head = rows.findIndex((r) => r.includes('MARCA') && r.includes('MODELO'))
  if (head < 0) return []
  const H = rows[head], price = bsColumn(H, 0, H.length)
  return rows.slice(head + 1).flatMap((r) => {
    const v = (name: string) => r[H.findIndex((h) => h.startsWith(name))]?.trim() ?? ''
    if (!v('MARCA') || !v('MODELO')) return []
    const brand = brandName(v('MARCA')), ink = v('SISTEMA DE TINTA'), link = v('CONECTIVIDAD'), model = v('MODELO')
    const multi = /MULTIFUNCI/i.test(v('CARACTER'))
    // "Tanques EcoTank" + "L3350" → "EcoTank L3350", como se conoce en el mercado
    const name = /ecotank/i.test(ink) && !/ecotank/i.test(model) ? `EcoTank ${model}` : model
    const two = /autom/i.test(v('DOBLE CARA'))
    return [extra({
      brand, name, category: 'printers', slug: slugify(`${brand} ${name}`), price: money(r[price]),
      specs: { Tipo: multi ? 'Multifunción' : sentence(v('CARACTER')), 'Sistema de tinta': ink, Conectividad: link, 'Rendimiento (negro / color)': v('RENDIMIENTO'), 'Velocidad (negro / color)': v('VELOCIDAD'), 'Resolución de impresión': v('RESOLUCI'), 'Impresión a doble cara': v('DOBLE CARA'), Extras: v('EXTRAS') },
      highlights: [multi ? 'Imprime, copia y escanea' : '', ink, link, two ? 'Doble cara automática' : ''],
      text: `Impresora ${multi ? 'multifunción ' : ''}${brand}${ink ? ` con ${ink.charAt(0).toLowerCase()}${ink.slice(1)}` : ''}. Conexión: ${link}.`,
      useCases: ['oficina', 'hogar', 'estudio'], colors: ['#2b2f3a', '#0094b3'],
    })]
  })
}

/** PC ESCRITORIO tiene varias listas lado a lado: cada una empieza en su título (MONITOR, CASSE - GABINETE…) */
function readDesktopParts(rows: string[][], warnings: string[]) {
  const top = rows.findIndex((r) => r.some((c) => /^MONITOR/i.test(c)))
  if (top < 0) return []
  const heads = rows[top + 1] ?? []
  const starts = rows[top].flatMap((c, i) => (c ? [i] : []))
  const items: SheetItem[] = [], unpriced: string[] = []
  for (const [n, from] of starts.entries()) {
    const to = starts[n + 1] ?? heads.length, kind = rows[top][from]
    const price = bsColumn(heads, from, to)
    const list = rows.slice(top + 2).flatMap((r) => {
      const v = (name: string) => { const i = heads.findIndex((h, x) => x >= from && x < to && h.startsWith(name)); return i < 0 ? '' : r[i]?.trim() ?? '' }
      return v('N') && v('MARCA') ? [{ v, brand: brandName(v('MARCA')), price: money(r[price]) }] : []
    })
    if (/^MONITOR/i.test(kind)) for (const { v, brand, price } of list) {
      const inches = v('TAMA').match(/[\d.,]+/)?.[0] ?? '', model = v('MODELO')
      if (!inches) { warnings.push(`Monitor ${brand}: falta el tamaño${model ? '' : ' y el modelo'} en la hoja. No se agrega hasta que lo completes.`); continue }
      const res = v('RESOLUCI').replace(/^FULL HD$/i, 'Full HD')
      items.push(extra({
        brand, model, name: `Monitor ${inches}"`, category: 'accessories', shape: 'monitor', slug: slugify(`monitor ${brand} ${model} ${inches}`), price,
        specs: { Pantalla: `${inches} pulgadas`, Resolución: res }, highlights: [`Pantalla de ${inches}"`, res],
        text: `Monitor ${brand} de ${inches} pulgadas${res ? ` con resolución ${res}` : ''}.`, useCases: ['oficina', 'estudio', 'hogar'], colors: ['#1d1f2b', '#0094b3'],
      }))
    } else if (/GABINETE|CASE/i.test(kind)) for (const { v, brand, price } of list) {
      const type = sentence(v('TIPO')), material = sentence(v('MATERIAL')).replace(/plastico/i, 'Plástico'), color = sentence(v('COLOR')), model = v('MODELO').split(' ').map(sentence).join(' ')
      const glass = /vidrio/i.test(material)
      items.push(extra({
        brand, model, name: `Gabinete ${type}`.trim(), category: 'accessories', shape: 'case', slug: slugify(`gabinete ${brand} ${model} ${type} ${v('MATERIAL')} ${color}`), price,
        specs: { Uso: type, Material: material, Color: color }, highlights: [type && `Para PC ${/gaming/i.test(type) ? 'gamer' : `de ${type.toLowerCase()}`}`, material, color && `Color ${color.toLowerCase()}`],
        text: `Gabinete ${brand} para PC${glass ? ' con panel de vidrio templado' : ''}${color ? `, color ${color.toLowerCase()}` : ''}.`,
        useCases: /gaming/i.test(type) ? ['gaming'] : ['oficina', 'hogar'], colors: ['#1d1f2b', /gaming/i.test(type) ? '#00d1c1' : '#0094b3'],
      }))
    } else if (list.length && !list.some((x) => x.price)) unpriced.push(kind.toLowerCase())
  }
  if (unpriced.length) warnings.push(`En PC ESCRITORIO estas listas no tienen precio, por eso no se agregan: ${unpriced.join(', ')}.`)
  return items
}

/** Lee las otras pestañas del mismo documento. Si alguna falla se avisa, pero las laptops se pueden actualizar igual */
async function readOtherTabs(link: string) {
  const warnings: string[] = [], items: SheetItem[] = []
  const base = sheetCsvUrl(link).replace(/\/export.*/, '')
  let tabs: { name: string; gid: string }[] = []
  try {
    const html = await (await fetch(`${base}/htmlview`, { signal: AbortSignal.timeout(20_000) })).text()
    tabs = [...html.matchAll(/name: "([^"]*)"[^}]*?gid: "(\d+)"/g)].map((m) => ({ name: m[1], gid: m[2] }))
  } catch { /* se avisa abajo */ }
  const read = async (re: RegExp, label: string, parse: (rows: string[][]) => SheetItem[]) => {
    const tab = tabs.find((t) => re.test(t.name))
    if (!tab) return void warnings.push(`No se encontró la pestaña ${label} en la hoja.`)
    try { return parse(await download(`${base}/export?format=csv&gid=${tab.gid}`)) } catch { warnings.push(`No se pudo leer la pestaña ${label}. Intenta otra vez.`) }
  }
  const found = await Promise.all([read(/^\s*IMPRESORA/i, 'IMPRESORAS', readPrinters), read(/ESCRITORIO/i, 'PC ESCRITORIO', (rows) => readDesktopParts(rows, warnings))])
  const seen = new Set<string>()
  for (const it of found.flatMap((x) => x ?? [])) {
    if (seen.has(it.slug)) { warnings.push(`${it.label} está repetido en la hoja: se usa el primero. Escribe su modelo para distinguirlos.`); continue }
    seen.add(it.slug)
    items.push(it)
  }
  return { items, warnings }
}

async function readSheet(column?: number) {
  const link = await getSheetLink()
  if (!link) throw fail('Primero guarda el enlace de tu hoja de Google')
  const [rows, others] = await Promise.all([download(sheetCsvUrl(link)), readOtherTabs(link)])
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
  return { laptops: items, laptopWarnings: warnings, others, columns }
}

/* ---------- Comparación y guardado ---------- */
export type SheetChange = { field: string; before: string; after: string }
export type SheetRow = { slug: string; label: string; isNew: boolean; priced: boolean; active: boolean; changes: SheetChange[]; note?: string }

async function plan(column?: number) {
  const { laptops, laptopWarnings, others, columns } = await readSheet(column)
  // Con dos columnas de precio y sin elegir, las laptops esperan; lo demás ya se puede revisar
  const choose = columns.length > 1 && column === undefined
  const items = [...(choose ? [] : laptops), ...others.items]
  const warnings = [...(choose ? [] : laptopWarnings), ...others.warnings]
  const saved = new Map((await db.product.findMany({ where: { OR: [{ categoryId: 'laptops' }, { slug: { in: items.map((i) => i.slug) } }] } })).map((p) => [p.slug, p]))
  const rows: SheetRow[] = []
  const writes = new Map<string, SheetItem>()
  for (const it of items) {
    const now = saved.get(it.slug)
    // Fuera de las laptops, los datos y textos agregados a mano en el panel se conservan
    if (now && it.merge) {
      it.specs = { ...parseJson<Record<string, string>>(now.specs, {}), ...it.specs }
      it.highlights = parseJson<string[]>(now.highlights, [])
      if (now.compareAtPrice && it.prices.price && now.compareAtPrice <= it.prices.price) it.prices.compareAtPrice = null
    }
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
    const note = !now ? (p.price ? undefined : 'La hoja no tiene su precio: se agrega oculto hasta que se lo pongas.')
      : jump > 0.15 ? `El precio cambia ${Math.round(jump * 100)} %. Revisa que no sea un error.` : undefined
    rows.push({ slug: it.slug, label: it.label, isNew: !now, priced: !!p.price, active: now?.active ?? false, changes, note })
    writes.set(it.slug, it)
  }
  const inSheet = new Set(laptops.map((i) => i.slug))
  const missing = [...saved.values()].filter((p) => p.categoryId === 'laptops' && p.active && !inSheet.has(p.slug)).map((p) => [title(p.brand, p.name), parseJson<Record<string, string>>(p.specs, {}).Modelo].filter(Boolean).join(' '))
  // Huella de lo que se mostró: si la hoja o la tienda cambian antes de aprobar, hay que revisar otra vez
  const token = createHash('sha256').update(JSON.stringify([column, rows])).digest('hex').slice(0, 24)
  return { total: items.length, rows, warnings, missing, columns, column, choose, token, writes }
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

/** Guarda solo los productos elegidos, todos juntos o ninguno. Los nuevos con precio se publican si se pide */
export async function applySheet(input: unknown) {
  const { token, slugs, column, publish, stock } = z.object({ publish: z.boolean().default(false), stock: z.number().int().min(0).max(100_000).default(0), column: z.number().int().min(0).optional(), token: z.string(), slugs: z.array(z.string()).min(1, 'Elige al menos un producto').max(500) }).parse(input)
  const p = await plan(column)
  if (p.token !== token) throw fail('La hoja o la tienda cambiaron mientras revisabas. Revisa los cambios otra vez.', 409)
  const chosen = [...new Set(slugs)].map((s) => p.writes.get(s)).filter((x): x is SheetItem => !!x)
  const isNew = new Set(p.rows.filter((r) => r.isNew).map((r) => r.slug))
  if (!chosen.length) throw fail('Elige al menos un producto')
  await backup()
  await db.$transaction(chosen.map((it) => isNew.has(it.slug)
    ? db.product.create({ data: { ...it.create, ...(publish && it.create.price > 0 ? { active: true, stock } : {}) } })
    : db.product.update({ where: { slug: it.slug }, data: { specs: JSON.stringify(it.specs), highlights: JSON.stringify(it.highlights), ...it.prices } })))
  const fresh = chosen.filter((c) => isNew.has(c.slug))
  return { created: fresh.length, published: publish ? fresh.filter((c) => c.create.price > 0).length : 0, updated: chosen.filter((c) => !isNew.has(c.slug)).length }
}
