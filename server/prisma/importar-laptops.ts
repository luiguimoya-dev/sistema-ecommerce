/**
 * Carga las laptops de la hoja de Google (compartida con enlace). Se puede repetir:
 * actualiza especificaciones y precios, pero conserva stock, fotos, textos y visibilidad.
 * Precios en dólares: PRECIO DE COMPRA (o PRECIO EN DOLARES) es el costo; si hay PRECIO DE VENTA (en dólares), la
 * ganancia de ese producto es la diferencia. El precio en Bs lo calcula el sistema con el tipo de cambio (/admin/precios).
 * Si la hoja trae PRECIO OFICIAL (Bs), ese manda: es el precio fijo de la tienda y deja de calcularse con el dólar.
 * La columna sin título que le sigue es el precio con descuento (el oficial se muestra tachado); si parece un error
 * de tipeo (más de 10 % menos), se ignora y se avisa.
 * La columna antigua PRECIO ACTUAL (Bs) también funciona. La columna de la gráfica puede llamarse GPU o TARJETA DE VIDEO.
 * Uso: npm run importar:laptops
 */
import { PrismaClient } from '@prisma/client'
import { repriceAll } from '../src/pricing.js'

const URL_HOJA = process.env.LAPTOPS_SHEET_URL ?? ''
if (!URL_HOJA) throw new Error('Falta LAPTOPS_SHEET_URL en server/.env')
const db = new PrismaClient()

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

const res = await fetch(URL_HOJA)
const csv = await res.text()
if (!res.ok || csv.trimStart().startsWith('<')) throw new Error('No se pudo leer la hoja: revisa que siga compartida con el enlace')
const rows = parseCsv(csv)
const head = rows.findIndex((r) => r[0] === 'NRO')
const col = (name: string) => {
  const i = rows[head]?.findIndex((h) => h.trim() === name || (name === 'GPU' && h.trim() === 'TARJETA DE VIDEO')) ?? -1
  if (i < 0) throw new Error('Falta la columna ' + name)
  return i
}
const C = Object.fromEntries(['MARCA', 'MODELO', 'PROCESADOR', 'NUCLEOS/HILOS', 'FRECUENCIA BASE / TURBO', 'MEMORIA RAM', 'ALMACENAMIENTO', 'GPU', 'PANTALLA', 'SISTEMA OPERATIVO'].map((k) => [k, col(k)]))
const optional = (...names: string[]) => rows[head]?.findIndex((h) => names.includes(h.trim())) ?? -1
const USD = optional('PRECIO DE COMPRA', 'PRECIO EN DOLARES'), SALE_USD = optional('PRECIO DE VENTA'), BS = optional('PRECIO ACTUAL'), BEFORE = optional('ANTES')
const OFFICIAL = optional('PRECIO OFICIAL')
const PROMO = OFFICIAL >= 0 && !rows[head][OFFICIAL + 1]?.trim() ? OFFICIAL + 1 : -1
const warnings: string[] = []
const num = (s: string) => Number(s)

const seen = new Set<string>()
let created = 0, updated = 0
for (const r of rows.slice(head + 1)) {
  const v = (k: string) => r[C[k]] ?? ''
  if (!v('MARCA') || !v('MODELO')) continue
  for (const [who, column, from, to] of FIXES)
    if (who.test(v('MODELO') + '|' + v('PROCESADOR'))) r[C[column]] = v(column).replace(from, to)
  const brand = BRANDS[v('MARCA')] ?? v('MARCA')
  const [name, model] = NAMES[v('MODELO')] ?? [v('MODELO')]
  const cpu = v('PROCESADOR').replace(/INTEL CORE/, 'Intel Core').replace(/RYZEN/, 'Ryzen').replace(/ATHLON SILVER/, 'Athlon Silver')
  // "P-core 4/8; E-core 4/4" se suma: 8 núcleos, 12 hilos
  const pairs = [...v('NUCLEOS/HILOS').matchAll(/(\d+)\s*\/\s*(\d+)/g)]
  const cores = pairs.reduce((a, p) => a + num(p[1]), 0), threads = pairs.reduce((a, p) => a + num(p[2]), 0)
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
  if (seen.has(slug)) throw new Error('Laptop repetida en la hoja: ' + slug)
  seen.add(slug)
  const cell = (i: number) => (i < 0 ? '' : r[i]?.trim() ?? '')
  const dollars = (s: string) => Number(s.replace(/[^\d.,]/g, '').replace(/,(\d{1,2})$/, '.$1').replace(/,/g, ''))
  const usd = dollars(cell(USD)), saleUsd = SALE_USD < 0 ? 0 : dollars(cell(SALE_USD))
  const price = money(cell(BS)), before = money(cell(BEFORE))
  // En dólares: costo (el precio se calcula al final). En Bs: precio directo, como antes
  // Venta en dólares mayor al costo: esa es la ganancia del producto; si no, se usa la de por defecto
  const official = money(cell(OFFICIAL)), promo = money(cell(PROMO))
  const promoOk = !!(official && promo && promo < official && promo >= official * 0.9)
  if (official && promo && !promoOk) warnings.push(`${brand} ${name} ${model ?? ''} (${cpu}): descuento ${promo} no cuadra con el oficial ${official}; se usa el oficial`)
  // Precio oficial de la hoja: fijo en Bs, sin costo en dólares para que el dólar no lo cambie
  const prices = official ? { price: promoOk ? promo! : official, compareAtPrice: promoOk ? official : null, costUsd: null, marginPct: null }
    : usd > 0 ?{ costUsd: usd, marginPct: saleUsd > usd ? (saleUsd / usd - 1) * 100 : null } : price ? { price, compareAtPrice: before && before > price ? before : null } : {}
  const old = await db.product.findUnique({ where: { slug } })
  const base = { specs: JSON.stringify(specs), highlights: JSON.stringify(highlights), ...prices }
  if (old) { await db.product.update({ where: { slug }, data: base }); updated++ }
  else {
    await db.product.create({ data: {
      price: 0, ...base, slug, name, brand, categoryId: 'laptops', stock: 0, active: false,
      shortDescription: `${brand} con ${cpu}, ${ramSize} de RAM y ${storage}.`,
      useCases: JSON.stringify(gaming ? ['gaming', 'diseno'] : business ? ['empresa', 'oficina'] : ['estudio', 'oficina', 'hogar']),
      colors: '["#2b2f3a","#0094b3"]',
    } })
    created++
  }
  console.log(old ? '~' : '+', slug, '|', cores + '/' + threads, '|', gpuName, vram?.[1], gpuType, '|', ramSize, ramType, mhz ?? 'SIN MHz', '|', storage, '|', inches, resName, hz)
}
for (const w of warnings) console.log('OJO:', w)
console.log(`Creadas: ${created} · Actualizadas: ${updated} · Precios recalculados con el dólar: ${await repriceAll()}`)
await db.$disconnect()
