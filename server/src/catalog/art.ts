import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp, { type OverlayOptions } from 'sharp'
import type { toProductDTO } from '../db.js'
import { comboImage } from '../cotizador/publico.js'
import { UPLOAD_DIR } from '../routes/admin.js'
import { DRAW } from './illustrations.js'

/** Imágenes del catálogo: foto (o ilustración) del producto sobre fondos con la paleta de la marca. */
export type CatalogProduct = ReturnType<typeof toProductDTO>

export const NAVY = '#0b2d5b'
export const TEAL = '#0094b3'
export const CYAN = '#00d1c1'
export const SKY = '#a7e4f5'
export const PAPER = '#f5faff'

// Servidor gratuito con poca memoria: imágenes de una en una y sin caché
sharp.cache(false)
sharp.concurrency(1)

const SCALE = 2.4 // píxeles por punto: nítido al imprimir sin que el archivo pese demasiado
const svg = (w: number, h: number, body: string) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * SCALE)}" height="${Math.round(h * SCALE)}" viewBox="0 0 ${w} ${h}">${body}</svg>`)

/** Archivo subido por el administrador, si existe en el servidor */
export function uploadPath(url?: string) {
  if (!url?.startsWith('/uploads/')) return null
  const p = join(UPLOAD_DIR, url.split('/').pop()!)
  return existsSync(p) ? p : null
}

/** Producto recortado y ajustado a una caja; `opaque` = foto sin transparencia (fondo blanco, por ejemplo) */
export async function productImage(p: CatalogProduct, boxW: number, boxH: number) {
  const size = { width: Math.round(boxW * SCALE), height: Math.round(boxH * SCALE), fit: 'inside' as const }
  for (const url of p.images) {
    try {
      const file = url.startsWith('combo:') ? await comboImage(url, uploadPath) : uploadPath(url)
      if (!file) continue
      const src = sharp(file).rotate()
      const opaque = (await src.clone().stats()).isOpaque
      const trimmed = await src.trim({ threshold: 12 }).toBuffer().catch(() => sharp(file).rotate().toBuffer())
      const { data, info } = await sharp(trimmed).resize(size).png().toBuffer({ resolveWithObject: true })
      return { data, w: info.width, h: info.height, opaque }
    } catch { /* foto dañada: se prueba la siguiente */ }
  }
  const hex = (c: string | undefined, d: string) => (c && /^#[0-9a-f]{6}$/i.test(c) ? c : d)
  const body = hex(p.colors[0], '#2b2f3a'), accent = hex(p.colors[1], TEAL)
  const key = p.category === 'accessories' ? `accessories-${p.shape ?? 'headset'}` : p.category
  const draw = DRAW[key] ?? DRAW.laptops
  const art = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 400 400"><defs>
    <linearGradient id="g-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${body}" stop-opacity=".85"/><stop offset="1" stop-color="${body}"/></linearGradient>
    <linearGradient id="s-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1e2e"/><stop offset=".55" stop-color="${accent}" stop-opacity=".9"/><stop offset="1" stop-color="#0f1222"/></linearGradient></defs>${draw(body, accent, 'a')}</svg>`
  const trimmed = await sharp(Buffer.from(art)).trim().toBuffer()
  const { data, info } = await sharp(trimmed).resize(size).png().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height, opaque: false }
}

/** Para la portada: solo fotos recortadas. Una foto con fondo se vería oscura, y ahí va mejor la ilustración */
export async function cutout(p: CatalogProduct): Promise<CatalogProduct> {
  const images: string[] = []
  for (const url of p.images) {
    const file = url.startsWith('combo:') ? null : uploadPath(url)
    if (url.startsWith('combo:') || (file && (await sharp(file).stats().catch(() => null))?.isOpaque === false)) images.push(url)
  }
  return { ...p, images }
}

/** Pone el producto (con sombra en el piso) centrado en cx, cy sobre un fondo SVG y devuelve un JPEG */
export async function compose(w: number, h: number, background: string, items: { p: CatalogProduct; cx: number; cy: number; w: number; h: number }[]) {
  const layers: OverlayOptions[] = []
  for (const it of items) {
    const img = await productImage(it.p, it.w, it.h)
    const left = Math.max(0, Math.round(it.cx * SCALE - img.w / 2)), top = Math.max(0, Math.round(it.cy * SCALE - img.h / 2))
    if (!img.opaque) {
      const sw = img.w / SCALE, bottom = (top + img.h) / SCALE
      layers.push({ input: svg(w, h, `<defs><radialGradient id="sh"><stop offset="0" stop-color="${NAVY}" stop-opacity=".42"/><stop offset="1" stop-color="${NAVY}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${(left + img.w / 2) / SCALE}" cy="${bottom - 1}" rx="${sw * 0.52}" ry="${Math.max(6, sw * 0.05)}" fill="url(#sh)"/>`), left: 0, top: 0 })
    }
    layers.push({ input: img.data, left, top, blend: img.opaque ? 'multiply' : 'over' })
  }
  return sharp(svg(w, h, background)).flatten({ background: PAPER }).composite(layers).jpeg({ quality: 86, chromaSubsampling: '4:4:4' }).toBuffer()
}

export const dots = (x: number, y: number, cols: number, rows: number, color: string, gap = 10) =>
  Array.from({ length: cols * rows }, (_, i) => `<circle cx="${x + (i % cols) * gap}" cy="${y + Math.floor(i / cols) * gap}" r="1.3" fill="${color}"/>`).join('')

/** Recuadro de un producto: fondo claro con la diagonal de la marca (a la derecha o a la izquierda) */
export function panelArt(p: CatalogProduct, w: number, h: number, { flip = false, tone = TEAL }: { flip?: boolean; tone?: string } = {}) {
  const bg = `<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dff3fb"/></linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tone}"/><stop offset="1" stop-color="${NAVY}"/></linearGradient>
    <radialGradient id="c"><stop offset="0" stop-color="#ffffff" stop-opacity=".7"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".4"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#a)"/>
    <g${flip ? ` transform="translate(${w} 0) scale(-1 1)"` : ''}>
      <path d="M${w} 0 L${w} ${h} L${w * 0.3} ${h} Z" fill="url(#b)"/>
      <path d="M${w} ${h * 0.02} L${w * 0.27} ${h} L${w * 0.235} ${h} L${w} ${-h * 0.045} Z" fill="${CYAN}"/>
      ${dots(14, 16, 6, 4, SKY)}${dots(w - 64, h - 44, 6, 4, 'rgba(255,255,255,.35)')}
    </g>
    <ellipse cx="${w / 2}" cy="${h / 2}" rx="${w * 0.46}" ry="${h * 0.4}" fill="url(#c)"/>`
  return compose(w, h, bg, [{ p, cx: w / 2, cy: h * 0.5, w: w * 0.82, h: h * 0.7 }])
}

/** Recuadro pequeño para las páginas con varios productos */
export function tileArt(p: CatalogProduct, w: number, h: number) {
  const bg = `<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7fcff"/><stop offset="1" stop-color="#d3eff9"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#a)"/><path d="M${w} ${h * 0.45} L${w} ${h} L${w * 0.45} ${h} Z" fill="${TEAL}" opacity=".16"/><path d="M${w} ${h * 0.72} L${w} ${h} L${w * 0.72} ${h} Z" fill="${CYAN}" opacity=".55"/>`
  return compose(w, h, bg, [{ p, cx: w / 2, cy: h / 2, w: w * 0.78, h: h * 0.76 }])
}

/** Portada: diagonal de la marca a la derecha y los productos estrella */
export function coverArt(hero: CatalogProduct[], w: number, h: number) {
  const bg = `<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcf1fa"/></linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NAVY}"/><stop offset=".55" stop-color="${TEAL}"/><stop offset="1" stop-color="${NAVY}"/></linearGradient>
    <radialGradient id="c"><stop offset="0" stop-color="${CYAN}" stop-opacity=".35"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#a)"/>
    <path d="M${w - 40} 0 L${w} 0 L${w} 600 L318 452 Z" fill="url(#b)"/>
    <path d="M${w - 40} 0 L318 452 L300 446 L${w - 64} 0 Z" fill="${CYAN}"/>
    <ellipse cx="420" cy="380" rx="230" ry="170" fill="url(#c)"/>
    ${dots(36, 470, 6, 5, TEAL)}${dots(w - 80, 120, 6, 5, 'rgba(255,255,255,.4)')}`
  const [a, b, c] = hero
  const items = [
    ...(b ? [{ p: b, cx: 492, cy: 205, w: 160, h: 135 }] : []),
    ...(a ? [{ p: a, cx: 428, cy: 392, w: 310, h: 235 }] : []),
    ...(c ? [{ p: c, cx: 196, cy: 476, w: 140, h: 88 }] : []),
  ]
  return compose(w, h, bg, items)
}

/** Fondo oscuro de la contraportada */
export const darkArt = (w: number, h: number) =>
  compose(w, h, `<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${NAVY}"/><stop offset=".65" stop-color="${NAVY}"/><stop offset="1" stop-color="${TEAL}"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#a)"/><path d="M0 0 L190 0 L0 250 Z" fill="${TEAL}" opacity=".5"/><path d="M190 0 L208 0 L0 274 L0 250 Z" fill="${CYAN}"/>${dots(w - 90, 40, 6, 5, 'rgba(255,255,255,.35)')}`, [])

/** Logo subido en Configuración, como PNG liviano */
export async function logoImage(url: string) {
  const file = uploadPath(url)
  if (!file) return null
  return sharp(file).trim().resize({ width: 640, height: 480, fit: 'inside', withoutEnlargement: true }).png({ palette: true }).toBuffer({ resolveWithObject: true }).catch(() => null)
}
