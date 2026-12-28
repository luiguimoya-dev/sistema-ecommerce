import type { FastifyInstance } from 'fastify'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import type { CatalogProduct } from '../catalog/art.js'
import { getPcCatalog, type PART_TYPES } from './datos.js'

type PartType = (typeof PART_TYPES)[number]
type Part = Awaited<ReturnType<typeof getPcCatalog>>['components'][number]

/**
 * Fotos de referencia, buscadas por el nombre. Son las mismas reglas de la app móvil (mobile/lib/views/widgets/foto_parte.dart):
 * si cambias una, cambia la otra. La primera que coincide gana; la foto subida en el panel manda sobre todas.
 */
const PHOTOS: Partial<Record<PartType, [RegExp, string][]>> = {
  cpu: [
    [/athlon/, 'cpu-athlon'], [/ryzen 7.*\b[89]\d{3}/, 'cpu-ryzen-8000'], [/ryzen.*\b[789]\d{3}/, 'cpu-chip-amd'],
    [/ryzen 3/, 'cpu-ryzen-3'], [/ryzen 5/, 'cpu-ryzen-5'], [/ryzen 7/, 'cpu-ryzen-7'],
    [/i3\b.*\b12/, 'cpu-i3'], [/i5\b.*\b12/, 'cpu-i5'], [/i7\b.*\b12/, 'cpu-i7'],
    [/intel|core|celeron|pentium|\bi[3579]\b/, 'cpu-chip-intel'], [/amd|ryzen/, 'cpu-chip-amd'],
  ],
  placa: [[/a620|b650|b840|b850|x670|x870|am5/, 'placa-a620m'], [/h[1-9]10|b[1-9]60|z[1-9]90|intel|lga/, 'placa-h610m'], [/a[35]20|b[45]50|x[45]70|amd|am4/, 'placa-a520m']],
  ram: [[/hyperx/, 'ram-hyperx'], [/ddr5|fury/, 'ram-ddr5'], [/./, 'ram-ddr4']],
  disco: [[/nv1/, 'disco-nv1'], [/nv2/, 'disco-nv2'], [/nvme|m\.?2/, 'disco-m2'], [/hdd|disco duro/, ''], [/ssd|sata/, 'disco-sata']],
  video: [[/integrad/, 'video-integrada'], [/./, 'video']],
  gabinete: [[/delux|oficina/, 'gabinete-delux'], [/./, 'gabinete-rgb']],
  fuente: [[/./, 'fuente']],
  monitor: [[/./, 'monitor']],
  teclado: [[/./, 'teclado-mouse']],
  parlantes: [[/./, 'parlantes']],
  sistema: [[/windows/, 'windows']],
}
export function partPhoto(p: Pick<Part, 'type' | 'name' | 'detail' | 'image'>) {
  if (p.image) return p.image
  const text = `${p.name} ${p.detail}`.toLowerCase()
  const file = PHOTOS[p.type as PartType]?.find(([re]) => re.test(text))?.[1]
  return file ? `/partes/${file}.webp` : null
}

/** Lo que ve el cliente en «Arma tu PC»: partes y equipos base con su precio de venta */
export async function publicPc() {
  const { components, builds } = await getPcCatalog()
  const known = new Set(components.map((c) => c.id))
  return {
    components: components.map((c) => ({ id: c.id, type: c.type, name: c.name, detail: c.detail, price: c.price, socket: c.socket, ramType: c.ramType, photo: partPhoto(c) })),
    builds: builds.filter((b) => b.partIds.length && b.partIds.every((id) => known.has(id))).map((b) => ({ id: b.id, name: b.name, price: b.price, warrantyMonths: b.warrantyMonths, partIds: b.partIds })),
  }
}

export async function pcPublicRoutes(app: FastifyInstance) {
  app.get('/api/pc', async (_req, reply) => {
    reply.header('Cache-Control', 'public, max-age=60')
    return publicPc()
  })
}

/* ---------- Equipos base en el catálogo PDF ---------- */
const years = (m: number) => (m % 12 ? `${m} meses` : m === 12 ? '1 año' : `${m / 12} años`)

/** Cada equipo base como un producto más del catálogo de PC de escritorio */
export async function buildsAsProducts(brand: string): Promise<CatalogProduct[]> {
  const { components, builds } = await publicPc()
  const byId = new Map(components.map((c) => [c.id, c]))
  return builds.map((b) => {
    const parts = b.partIds.map((id) => byId.get(id)!)
    const get = (t: PartType) => parts.find((p) => p.type === t)
    const cpu = get('cpu'), video = get('video'), ram = get('ram'), box = get('gabinete'), os = get('sistema')
    const keyboard = get('teclado') ?? (/teclado/i.test(box?.detail ?? '') ? { name: 'teclado y mouse', type: 'teclado', photo: '/partes/teclado-mouse.webp' } : undefined)
    const extras = [keyboard && 'teclado y mouse', get('parlantes') && 'parlantes', os?.name].filter(Boolean)
    const specs = Object.fromEntries(Object.entries({
      Procesador: cpu?.name, 'Tarjeta gráfica': video?.name, 'Memoria de video': video?.detail, 'Memoria RAM': ram?.name, 'Velocidad de RAM': ram?.detail,
      Almacenamiento: get('disco')?.name, Pantalla: get('monitor')?.name, 'Tarjeta madre': get('placa')?.name,
    }).filter((e): e is [string, string] => !!e[1]))
    const photos = [...parts, ...(get('teclado') || !keyboard ? [] : [keyboard])].filter((p) => p.photo && COMBO[p.type as PartType]).map((p) => `${p.type}=${p.photo}`)
    return {
      id: `pc-${b.id}`, slug: `arma-tu-pc?equipo=${encodeURIComponent(b.id)}`, name: `PC ${b.name}`, brand, category: 'desktops', price: b.price, compareAtPrice: undefined,
      rating: 0, reviewCount: 0, stock: 99, active: true, badges: [], useCases: [], colors: ['#2b2f3a', '#0094b3'],
      shortDescription: `Equipo completo${extras.length ? `: incluye ${extras.join(', ').replace(/, ([^,]*)$/, ' y $1')}` : ''}.${b.warrantyMonths ? ` Garantía de ${years(b.warrantyMonths)} en hardware.` : ''}`,
      highlights: [], specs, variants: [], images: photos.length ? [`combo:${photos.join('|')}`] : [], shape: undefined, videoUrl: undefined, createdAt: '', reviews: [],
    }
  })
}

/** Lugar de cada foto, de atrás hacia adelante, en un lienzo de 640 × 400 (igual que en la app) */
const COMBO: Partial<Record<PartType, [number, number, number, number]>> = {
  gabinete: [452, 10, 178, 262], monitor: [12, 12, 222, 190], placa: [244, 10, 118, 150], cpu: [344, 104, 142, 156], sistema: [378, 18, 62, 62], fuente: [244, 174, 92, 76],
  teclado: [12, 214, 218, 78], parlantes: [14, 302, 104, 84], ram: [134, 318, 186, 58], disco: [336, 284, 108, 102], video: [460, 290, 168, 90],
}
const partFile = (url: string, uploaded: (u: string) => string | null) =>
  url.startsWith('/partes/') ? ['dist', 'public'].map((d) => join(process.cwd(), '..', 'app', d, url)).find(existsSync) ?? null : uploaded(url)

/** Dibuja «combo:cpu=/partes/…|ram=/partes/…» como una sola imagen transparente */
export async function comboImage(combo: string, uploaded: (u: string) => string | null) {
  const K = 1.8
  const photos = new Map(combo.slice(6).split('|').map((x) => x.split('=') as [PartType, string]))
  const layers = []
  for (const [type, [x, y, w, h]] of Object.entries(COMBO) as [PartType, [number, number, number, number]][]) {
    const file = photos.has(type) ? partFile(photos.get(type)!, uploaded) : null
    if (!file) continue
    const { data, info } = await sharp(file).resize({ width: Math.round(w * K), height: Math.round(h * K), fit: 'inside' }).png().toBuffer({ resolveWithObject: true })
    layers.push({ input: data, left: Math.round((x + w / 2) * K - info.width / 2), top: Math.round((y + h / 2) * K - info.height / 2) })
  }
  return sharp({ create: { width: Math.round(640 * K), height: Math.round(400 * K), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers).png().toBuffer()
}
