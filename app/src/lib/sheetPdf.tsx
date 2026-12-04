import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { SHEET_BG, SheetArt, sheetAssets } from '../components/TechSheet'
import { defaultSelections } from '../store/shop'
import type { Product } from '../types'

/** Arma en el navegador un PDF con las fichas técnicas (solo lo usa el administrador). */
export type SheetFormat = 'ficha' | 'carta'

const MM = 72 / 25.4
const PX_W = 1418 // 12 cm a 300 puntos por pulgada
const PX_H = 1772

// ===== Tipografía: una imagen SVG no ve las fuentes de la página, hay que incluirlas dentro =====
let fontCss: Promise<string> | null = null
const toDataUrl = (blob: Blob) =>
  new Promise<string>((ok, bad) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result))
    r.onerror = () => bad(r.error)
    r.readAsDataURL(blob)
  })
async function loadFontCss() {
  const href = document.querySelector<HTMLLinkElement>('link[href*="Noto+Sans"]')?.href
  if (!href) return ''
  const css = await (await fetch(href)).text()
  const latin = (css.match(/@font-face\s*{[^}]*}/g) ?? []).filter((f) => /Noto Sans['"]/.test(f) && /U\+0000-00FF/i.test(f))
  const cache = new Map<string, Promise<string>>()
  const faces = await Promise.all(latin.map(async (face) => {
    const url = face.match(/url\(['"]?([^)'"]+)['"]?\)/)?.[1]
    if (!url) return ''
    if (!cache.has(url)) cache.set(url, fetch(url).then((r) => r.blob()).then(toDataUrl))
    return face.replace(url, await cache.get(url)!)
  }))
  return faces.join('\n')
}

async function drawSheet(product: Product, bg: HTMLImageElement, css: string, selections = defaultSelections(product)) {
  const host = document.createElement('div')
  const root = createRoot(host)
  flushSync(() => root.render(<SheetArt product={product} selections={selections} />))
  const svg = host.querySelector('svg')!.cloneNode(true) as SVGSVGElement
  root.unmount()
  svg.querySelector('image')?.remove() // el fondo se pinta directo en el lienzo
  svg.setAttribute('width', String(PX_W))
  svg.setAttribute('height', String(PX_H))
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = css
  svg.prepend(style)

  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = PX_W
    canvas.height = PX_H
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, PX_W, PX_H)
    ctx.drawImage(bg, 0, 0, PX_W, PX_H)
    ctx.drawImage(img, 0, 0, PX_W, PX_H)
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92))
    if (!blob) throw new Error('No se pudo dibujar la ficha')
    return new Uint8Array(await blob.arrayBuffer())
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** PDF mínimo: cada ficha es una imagen colocada en su página */
function buildPdf(images: Uint8Array<ArrayBuffer>[], format: SheetFormat) {
  const parts: BlobPart[] = []
  const offsets: number[] = []
  let size = 0
  const enc = new TextEncoder()
  const put = (d: string | Uint8Array<ArrayBuffer>) => {
    const b = typeof d === 'string' ? enc.encode(d) : d
    parts.push(b)
    size += b.length
  }
  const obj = (id: number, head: string, stream?: Uint8Array<ArrayBuffer>) => {
    offsets[id] = size
    put(`${id} 0 obj\n${head}\n`)
    if (stream) { put('stream\n'); put(stream); put('\nendstream\n') }
    put('endobj\n')
  }
  const n = (x: number) => x.toFixed(3)
  const per = format === 'carta' ? 2 : 1
  const pages = Math.ceil(images.length / per)
  const imgId = (i: number) => 3 + i
  const pageId = (p: number) => 3 + images.length + p * 2
  const total = 3 + images.length + pages * 2

  put('%PDF-1.4\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  obj(2, `<< /Type /Pages /Count ${pages} /Kids [${Array.from({ length: pages }, (_, p) => `${pageId(p)} 0 R`).join(' ')}] >>`)
  images.forEach((data, i) => obj(imgId(i), `<< /Type /XObject /Subtype /Image /Width ${PX_W} /Height ${PX_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>`, data))
  const w = 120 * MM, h = 150 * MM, edge = 5 * MM
  for (let p = 0; p < pages; p++) {
    const idx = Array.from({ length: per }, (_, k) => p * per + k).filter((i) => i < images.length)
    // Carta: giradas en horizontal, una arriba y otra abajo a la derecha, igual que al imprimir
    const draw = idx.map((i, k) => {
      const at = format === 'ficha'
        ? `${n(w)} 0 0 ${n(h)} 0 0`
        : `0 ${n(w)} ${n(-h)} 0 ${n(612 - edge)} ${n(k === 0 ? 792 - edge - w : edge)}`
      return `q ${at} cm /I${i} Do Q`
    }).join('\n')
    const content = enc.encode(draw)
    const box = format === 'ficha' ? `${n(w)} ${n(h)}` : '612 792'
    obj(pageId(p), `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${box}] /Resources << /XObject << ${idx.map((i) => `/I${i} ${imgId(i)} 0 R`).join(' ')} >> >> /Contents ${pageId(p) + 1} 0 R >>`)
    obj(pageId(p) + 1, `<< /Length ${content.length} >>`, content)
  }
  const xref = size
  put(`xref\n0 ${total}\n0000000000 65535 f \n${Array.from({ length: total - 1 }, (_, i) => `${String(offsets[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}`)
  put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`)
  return new Blob(parts, { type: 'application/pdf' })
}

/** Dibuja las fichas una por una (avisa el avance) y devuelve el PDF */
export async function sheetsPdf(products: Product[], format: SheetFormat, onProgress?: (done: number) => void, selections?: Record<string, string>) {
  await sheetAssets()
  fontCss ??= loadFontCss().catch(() => { fontCss = null; return '' })
  const css = await fontCss
  const bg = new Image()
  bg.src = SHEET_BG
  await bg.decode()
  const images: Uint8Array<ArrayBuffer>[] = []
  for (const p of products) {
    images.push(await drawSheet(p, bg, css, selections))
    onProgress?.(images.length)
  }
  return buildPdf(images, format)
}

export async function downloadSheets(products: Product[], format: SheetFormat, onProgress?: (done: number) => void, selections?: Record<string, string>) {
  const blob = await sheetsPdf(products, format, onProgress, selections)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = products.length === 1 ? `ficha-${products[0].slug}.pdf` : `fichas-tecnicas-${products.length}-productos.pdf`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
