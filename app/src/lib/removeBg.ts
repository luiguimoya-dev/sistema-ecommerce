/**
 * Quita el fondo liso de un logo (blanco, gris, de color) directamente en el navegador.
 * 1. Toma el color del fondo de los bordes de la imagen.
 * 2. Desde los bordes "pinta" de transparente todo lo que se parezca a ese color (sin tocar el interior del logo).
 * 3. Suaviza el contorno y recorta los márgenes vacíos.
 * Funciona muy bien con logos sobre fondo liso; para fotos con fondos complejos conviene un PNG ya recortado.
 */
export async function removeBackground(source: Blob, tolerance = 42, maxSize = 1200): Promise<File> {
  const bitmap = await createImageBitmap(source)
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bitmap, 0, 0, w, h)
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data

  // Color de fondo: promedio de los píxeles del borde
  let r = 0, g = 0, b = 0, n = 0
  const sample = (x: number, y: number) => { const i = (y * w + x) * 4; if (d[i + 3] > 0) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++ } }
  for (let x = 0; x < w; x++) { sample(x, 0); sample(x, h - 1) }
  for (let y = 0; y < h; y++) { sample(0, y); sample(w - 1, y) }
  if (n) { r /= n; g /= n; b /= n }
  const dist = (i: number) => Math.hypot(d[i] - r, d[i + 1] - g, d[i + 2] - b)

  // Relleno desde los bordes (solo el fondo conectado al exterior)
  const seen = new Uint8Array(w * h)
  const stack: number[] = []
  const push = (x: number, y: number) => { const p = y * w + x; if (!seen[p]) { seen[p] = 1; stack.push(p) } }
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1) }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y) }
  const soft = tolerance * 1.7
  while (stack.length) {
    const p = stack.pop()!
    const i = p * 4
    const dd = d[i + 3] === 0 ? 0 : dist(i)
    if (dd > soft) continue
    // Cerca del color de fondo: transparente; en el borde del logo: semitransparente (antialias)
    d[i + 3] = dd <= tolerance ? 0 : Math.min(d[i + 3], Math.round(((dd - tolerance) / (soft - tolerance)) * 255))
    if (dd > tolerance) continue
    const x = p % w, y = (p / w) | 0
    if (x > 0) push(x - 1, y)
    if (x < w - 1) push(x + 1, y)
    if (y > 0) push(x, y - 1)
    if (y < h - 1) push(x, y + 1)
  }
  ctx.putImageData(img, 0, 0)

  // Recorta los márgenes transparentes
  let minX = w, minY = h, maxX = -1, maxY = -1
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 8) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y }
  }
  const out = document.createElement('canvas')
  if (maxX < 0) { out.width = w; out.height = h; out.getContext('2d')!.drawImage(canvas, 0, 0) } else {
    const pad = 4
    out.width = maxX - minX + 1 + pad * 2
    out.height = maxY - minY + 1 + pad * 2
    out.getContext('2d')!.drawImage(canvas, minX, minY, maxX - minX + 1, maxY - minY + 1, pad, pad, maxX - minX + 1, maxY - minY + 1)
  }
  const blob = await new Promise<Blob>((res, rej) => out.toBlob((bl) => (bl ? res(bl) : rej(new Error('No se pudo procesar la imagen'))), 'image/png'))
  return new File([blob], 'imagen-sin-fondo.png', { type: 'image/png' })
}

// ===== Recorte automático para el escenario oscuro de productos =====
const cutouts = new Map<string, Promise<string | null>>()

/**
 * Si la foto tiene un fondo liso (las 4 esquinas opacas y del mismo color), devuelve una versión sin fondo
 * (URL temporal en memoria). Si ya es transparente, es de otro dominio o el fondo no es liso, devuelve null
 * y se usa la foto original. Se calcula una sola vez por imagen.
 */
export function autoCutout(url: string): Promise<string | null> {
  let job = cutouts.get(url)
  if (!job) {
    job = (async () => {
      try {
        const blob = await fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject()))
        const bm = await createImageBitmap(blob)
        const c = document.createElement('canvas')
        c.width = c.height = 64
        const ctx = c.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(bm, 0, 0, 64, 64)
        const px = (x: number, y: number) => Array.from(ctx.getImageData(x, y, 1, 1).data)
        const corners = [px(1, 1), px(62, 1), px(1, 62), px(62, 62)]
        if (corners.some((p) => p[3] < 250)) return null // ya tiene transparencia
        const plain = corners.every((p) => corners.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 26))
        if (!plain) return null
        return URL.createObjectURL(await removeBackground(blob, 30, 900))
      } catch {
        return null
      }
    })()
    cutouts.set(url, job)
  }
  return job
}
