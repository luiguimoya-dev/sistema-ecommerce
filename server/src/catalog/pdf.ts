import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import type { FastifyInstance } from 'fastify'
import PDFDocument from 'pdfkit'
import qrcode from 'qrcode-generator'
import { buildsAsProducts } from '../cotizador/publico.js'
import { db, toProductDTO } from '../db.js'
import { siteOrigin } from '../seo.js'
import { getSettings, type StoreSettings } from '../settings.js'
import { CYAN, NAVY, PAPER, SKY, TEAL, coverArt, cutout, darkArt, logoImage, panelArt, tileArt, type CatalogProduct } from './art.js'
import { ICONS, WHATSAPP, type IconName } from './icons.js'
import { DEVICES, catalogSpecs, giftOf, hasUpgrades } from './specs.js'
import { DIVIDER_PANEL, dividerArt, type TechiKind } from './techi.js'

/**
 * Catálogos en PDF, uno por tipo de producto (laptops, PC de escritorio…); no hay uno general.
 * Se arman en el momento con los productos visibles, con stock y con precio. El de PC de escritorio lleva los equipos base de «Precios de PC».
 * Siempre coincide con la base de datos; si nada cambió, se reutiliza el último archivo.
 * Tamaño carta vertical. Laptops, escritorio y All in One: 1 o 2 por página; tablets, impresoras y
 * proyectores: hasta 4; accesorios y demás: hasta 6.
 */
const require = createRequire(import.meta.url)
const FONTS = {
  head: '@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff',
  title: '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff',
  body: '@fontsource/inter/files/inter-latin-400-normal.woff',
  semi: '@fontsource/inter/files/inter-latin-600-normal.woff',
  bold: '@fontsource/inter/files/inter-latin-700-normal.woff',
}
type Font = keyof typeof FONTS

const W = 612, H = 792, M = 36, CW = W - M * 2
const INK = '#48607f', LINE = '#d5e6f2'
const BODY_TOP = 102, BODY_BOTTOM = 700

const money = (n: number) => `Bs ${n.toLocaleString('es-BO')}`
/** Solo letras que existen en la tipografía (sin emojis ni símbolos raros) */
const clean = (s: string) => s.replace(/[^ -ÿ–—‘’“”•…]/g, '').replace(/\s+/g, ' ').trim()
const monthYear = (d: Date) => d.toLocaleDateString('es-BO', { month: 'long', year: 'numeric', timeZone: 'America/La_Paz' }).replace(' de ', ' ')
const longDate = (d: Date) => d.toLocaleDateString('es-BO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/La_Paz' })
const isLocal = (origin: string) => /\/\/(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(origin)

type Category = { id: string; name: string; description: string }
/** Sección del catálogo: una categoría, o una parte de ella según el uso (laptops gaming, de oficina…) */
type Group = { key: string; cat: Category; title: string; sub: string; lines: [string, string]; bullets: string[]; icon: IconName; kind: TechiKind; items: CatalogProduct[]; pages: CatalogProduct[][] }

/** Usos que separan laptops, PCs y All in One. El primer uso del producto decide su sección. */
const USES: { id: string; match: string[]; kind: TechiKind; icon: IconName; title: (c: string) => string; line2: string; joiner: boolean; sub: string; bullets: string[] }[] = [
  { id: 'gaming', match: ['gaming'], kind: 'gaming', icon: 'gpu', title: (c) => `${c} Gaming`, line2: 'GAMING', joiner: false,
    sub: 'Potencia para jugar, transmitir y crear sin límites.', bullets: ['Tarjeta de video dedicada', 'Procesadores de alto rendimiento', 'También rinden en diseño y edición'] },
  { id: 'diseno', match: ['diseno'], kind: 'diseno', icon: 'layers', title: (c) => `${c} para Diseño`, line2: 'DISEÑO Y CREACIÓN', joiner: true,
    sub: 'Pantalla y potencia para crear sin esperas.', bullets: ['Edición de foto y video', 'Programas de diseño y 3D', 'Colores y detalle en pantalla'] },
  { id: 'oficina', match: ['empresa', 'oficina'], kind: 'oficina', icon: 'laptop', title: (c) => `${c} para Oficina y Empresa`, line2: 'OFICINA Y EMPRESA', joiner: true,
    sub: 'Equipos confiables para trabajar todo el día.', bullets: ['Office, correo y videollamadas', 'Resistentes al uso diario', 'Originales y con garantía'] },
  { id: 'estudio', match: ['estudio', 'hogar'], kind: 'estudio', icon: 'monitor', title: (c) => `${c} para Estudio y Hogar`, line2: 'ESTUDIO Y HOGAR', joiner: true,
    sub: 'Para clases, tareas y entretenimiento en casa.', bullets: ['Clases virtuales y tareas', 'Livianas y fáciles de llevar', 'Precios accesibles'] },
]
const useOf = (p: CatalogProduct) => {
  for (const u of p.useCases) { const found = USES.find((x) => x.match.includes(u)); if (found) return found }
  return null
}
type Opts = { font?: Font; size?: number; color?: string; w?: number; align?: 'left' | 'center' | 'right'; lines?: number; min?: number; spacing?: number; link?: string; goTo?: string }

/** Reparte los productos en páginas según el tipo */
function paginate(id: string, items: CatalogProduct[]) {
  const pages: CatalogProduct[][] = []
  if (DEVICES.includes(id) || items.length <= 2) {
    const rest = [...items]
    if (rest.length % 2) pages.push(rest.splice(0, 1)) // impar: el primero se luce solo en su página
    while (rest.length) pages.push(rest.splice(0, 2))
    return pages
  }
  const per = ['tablets', 'printers', 'projectors'].includes(id) ? 4 : 6
  for (let i = 0; i < items.length; i += per) pages.push(items.slice(i, i + per))
  return pages
}

const CAT_ICON: Record<string, IconName> = { laptops: 'laptop', desktops: 'pc-case', 'all-in-one': 'monitor', tablets: 'tablet', printers: 'printer', projectors: 'projector', accessories: 'headphones' }

async function build(kind: string, warranty: string, products: CatalogProduct[], cats: Category[], s: StoreSettings, origin: string): Promise<Buffer> {
  const doc = new PDFDocument({ size: [W, H], margin: 0, autoFirstPage: false, info: { Title: `Catálogo de ${kind} · ${s.name}`, Author: s.name, Subject: 'Productos disponibles y precios' } })
  const chunks: Buffer[] = []
  const done = new Promise<Buffer>((ok, bad) => { doc.on('data', (c: Buffer) => chunks.push(c)); doc.on('end', () => ok(Buffer.concat(chunks))); doc.on('error', bad) })
  for (const [k, f] of Object.entries(FONTS)) doc.registerFont(k, require.resolve(f))

  const now = new Date()
  const logo = await logoImage(s.logo.imageUrl)
  const local = isLocal(origin)
  const host = origin.replace(/^https?:\/\//, '')
  const wa = (text: string) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}`
  const groups: Group[] = []
  for (const cat of cats) {
    const all = products.filter((p) => p.category === cat.id)
    if (!all.length) continue
    const parts = DEVICES.includes(cat.id) ? USES.map((u) => ({ u, items: all.filter((p) => useOf(p) === u) })) : []
    const rest = all.filter((p) => !parts.some((x) => x.items.includes(p)))
    for (const { u, items } of parts) {
      if (!items.length) continue
      groups.push({ key: `${cat.id}-${u.id}`, cat, title: u.title(cat.name), sub: u.sub, lines: [u.joiner ? `${cat.name} para` : cat.name, u.line2], bullets: u.bullets, icon: u.icon, kind: u.kind, items, pages: paginate(cat.id, items) })
    }
    if (rest.length) {
      const named = parts.some((x) => x.items.length) // si hay secciones por uso, el resto va como "Otros"
      groups.push({ key: cat.id, cat, title: named ? `Otros ${cat.name.toLowerCase()}` : cat.name, sub: cat.description || `${rest.length} productos disponibles`, lines: [named ? `Otros ${cat.name}` : cat.name, ''], bullets: [], icon: CAT_ICON[cat.id] ?? 'tag', kind: 'cajas', items: rest, pages: paginate(cat.id, rest) })
    }
  }
  const hasIndex = groups.length > 1
  const total = 1 + (hasIndex ? 1 : 0) + groups.reduce((n, g) => n + 1 + g.pages.length, 0) + 1
  let pageNo = 0
  const pays = [s.payments.qr.enabled && 'QR', s.payments.transfer.enabled && 'transferencia', s.payments.cod.enabled && 'contra entrega'].filter(Boolean) as string[]
  const payText = pays.length > 1 ? `${pays.slice(0, -1).join(', ')} o ${pays.at(-1)}` : pays[0] ?? ''

  // ===== Piezas de dibujo =====
  /** Escribe texto; si no entra, baja el tamaño hasta `min` y al final recorta con "…". Devuelve el alto usado. */
  const text = (str: string, x: number, y: number, o: Opts = {}) => {
    const { font = 'body', color = NAVY, w = CW, align = 'left', lines = 1, spacing = 0 } = o
    const t = clean(str).replace(/(\d) (?=(?:GB|MB|TB|MHz|Hz)\b)/g, '$1\u00a0') // "4 GB" nunca se parte en dos renglones
    if (!t) return 0
    let size = o.size ?? 10
    const min = o.min ?? size
    const opt = { width: w, characterSpacing: spacing, lineGap: font === 'head' ? -size * 0.12 : 1 }
    const fits = () => {
      doc.font(font).fontSize(size)
      if (lines === 1) return doc.widthOfString(t, { characterSpacing: spacing }) <= w
      const lh = doc.currentLineHeight(true) + opt.lineGap
      return doc.heightOfString(t, opt) <= lh * lines + 1 && t.split(' ').every((x) => doc.widthOfString(x) <= w)
    }
    while (!fits() && size > min) size -= 0.5
    doc.font(font).fontSize(size).fillColor(color)
    const lh = doc.currentLineHeight(true) + opt.lineGap
    if (lines === 1) {
      // Una línea: se coloca a mano para que nunca salte de renglón
      let line = t
      while (doc.widthOfString(line, { characterSpacing: spacing }) > w && line.length > 1) line = `${line.replace(/…$/, '').slice(0, -1).trimEnd()}…`
      const tw = doc.widthOfString(line, { characterSpacing: spacing })
      const tx = align === 'center' ? x + (w - tw) / 2 : align === 'right' ? x + w - tw : x
      doc.text(line, tx, y, { lineBreak: false, characterSpacing: spacing })
      if (o.link) doc.link(tx, y, tw, lh, o.link)
      if (o.goTo) doc.goTo(tx, y, tw, lh, o.goTo)
      return lh
    }
    const height = Math.min(doc.heightOfString(t, opt), lh * lines + 1)
    const room = font === 'head' ? size * 0.4 : 0 // el interlineado apretado necesita aire para no recortar el último renglón
    doc.text(t, x, y, { ...opt, align, height: height + room, ellipsis: true })
    return height
  }
  const textW = (str: string, font: Font, size: number, spacing = 0) => doc.font(font).fontSize(size).widthOfString(clean(str), { characterSpacing: spacing })
  const icon = (name: IconName, x: number, y: number, size: number, color: string, stroke = 2) => {
    doc.save().translate(x, y).scale(size / 24).lineWidth(stroke).lineCap('round').lineJoin('round').strokeColor(color)
    for (const sh of ICONS[name]) {
      if (sh.d) doc.path(sh.d).stroke()
      else if (sh.rect) doc.roundedRect(sh.rect[0], sh.rect[1], sh.rect[2], sh.rect[3], sh.rect[4]).stroke()
      else if (sh.circle) doc.circle(sh.circle[0], sh.circle[1], sh.circle[2]).stroke()
    }
    doc.restore()
  }
  const badge = (name: IconName, cx: number, cy: number, r: number, bg: string, fg = '#ffffff') => {
    doc.circle(cx, cy, r).fill(bg)
    icon(name, cx - r * 0.55, cy - r * 0.55, r * 1.1, fg)
  }
  const pill = (str: string, x: number, y: number, o: { bg: string; fg: string; size?: number; right?: boolean }) => {
    const size = o.size ?? 8
    const w = textW(str, 'bold', size, 0.3) + size * 2
    const px = o.right ? x - w : x
    doc.roundedRect(px, y, w, size * 2.1, size * 1.05).fill(o.bg)
    text(str, px, y + size * 0.48, { font: 'bold', size, color: o.fg, w, align: 'center', spacing: 0.3 })
    return w
  }
  const qr = (url: string, x: number, y: number, size: number) => {
    const q = qrcode(0, 'M')
    q.addData(url)
    q.make()
    const n = q.getModuleCount(), k = (size - 8) / n
    doc.roundedRect(x, y, size, size, 5).fill('#ffffff')
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) doc.rect(x + 4 + c * k, y + 4 + r * k, k + 0.05, k + 0.05)
    doc.fill(NAVY)
    doc.link(x, y, size, size, url)
  }
  const image = (buf: Buffer, x: number, y: number, w: number, h: number, r = 0) => {
    doc.save()
    if (r) doc.roundedRect(x, y, w, h, r).clip()
    doc.image(buf, x, y, { width: w, height: h })
    doc.restore()
  }
  /** Nombre de la marca con la "o" como botón de encendido */
  const wordmark = (x: number, y: number, size: number, color: string, accent: string) => {
    const name = clean(s.name), i = name.toLowerCase().indexOf('o', 1)
    doc.font('bold').fontSize(size)
    if (i < 0) { text(name, x, y, { font: 'bold', size, color }); return doc.widthOfString(name) }
    const pre = name.slice(0, i), post = name.slice(i + 1), pw = doc.widthOfString(pre), ow = size * 0.62
    text(pre, x, y, { font: 'bold', size, color })
    const r = size * 0.23, cx = x + pw + ow / 2, cy = y + size * 0.695
    doc.lineWidth(size * 0.1).lineCap('round').strokeColor(accent)
    const a = Math.PI / 4
    doc.path(`M${cx - r * Math.sin(a)} ${cy - r * Math.cos(a)} A${r} ${r} 0 1 0 ${cx + r * Math.sin(a)} ${cy - r * Math.cos(a)}`).stroke()
    doc.moveTo(cx, cy - r * 1.25).lineTo(cx, cy - r * 0.1).strokeColor(CYAN).stroke()
    text(post, x + pw + ow, y, { font: 'bold', size, color })
    doc.font('bold').fontSize(size)
    return pw + ow + doc.widthOfString(post)
  }
  const brand = (x: number, y: number, h: number, size: number, color: string, accent: string) => {
    let dx = 0
    if (logo) {
      const w = (logo.info.width / logo.info.height) * h
      doc.image(logo.data, x, y, { width: w, height: h })
      dx = w + h * 0.22
    }
    if (!logo || s.logo.showName) dx += wordmark(x + dx, y + h / 2 - size * 0.62, size, color, accent)
    return dx
  }
  const newPage = (bg = PAPER) => {
    doc.addPage()
    pageNo++
    doc.rect(0, 0, W, H).fill(bg)
  }
  /** Pie: WhatsApp grande con el número, dónde estamos, beneficios y una franja con vigencia y página */
  const footer = () => {
    const top = H - 72, strip = H - 16
    doc.path(`M0 ${top} L${W * 0.42} ${top - 9} L${W} ${top} L${W} ${H} L0 ${H} Z`).fill(NAVY)
    doc.path(`M0 ${top} L${W * 0.42} ${top - 9} L${W} ${top}`).lineWidth(2.5).stroke(CYAN)
    doc.rect(0, strip, W, H - strip).fill(TEAL)
    const mid = (top + strip) / 2

    // WhatsApp
    const r = 21
    doc.circle(M + r - 6, mid, r).fill(CYAN)
    doc.save().translate(M + r - 6 - 13, mid - 13).scale(26 / 24)
    doc.path(WHATSAPP).fill(NAVY)
    doc.restore()
    const num = s.whatsapp.replace(/\D/g, ''), cc = s.phoneCountryCode
    const shown = cc && num.startsWith(cc) ? `+${cc} ${num.slice(cc.length)}` : `+${num}`
    text('Pídelo por WhatsApp', M + 44, mid - 18, { font: 'semi', size: 9, color: SKY, w: 128 })
    text(shown, M + 44, mid - 8, { font: 'head', size: 23, min: 16, color: '#ffffff', w: 128 })
    doc.link(M - 6, mid - r, 178, r * 2, wa(`Hola ${s.name}, vi el catálogo y quiero información`))

    // Dónde y cuándo
    const cx = M + 182
    doc.moveTo(cx - 10, top + 9).lineTo(cx - 10, strip - 9).lineWidth(0.6).stroke(TEAL)
    icon('map-pin', cx, top + 7, 12, CYAN)
    text(`${s.address}. ${s.city}`, cx + 18, top + 6, { size: 8, min: 7, color: '#ffffff', w: 174, lines: 2, ...(s.mapsUrl ? { link: s.mapsUrl } : {}) })
    if (s.mapsUrl) doc.link(cx, top + 4, 192, 24, s.mapsUrl)
    icon('clock', cx, top + 35, 12, CYAN)
    text(s.hours, cx + 18, top + 36, { size: 8, min: 7, color: '#ffffff', w: 174 })

    // Por qué comprar
    const bx = cx + 210, bw = W - M + 8 - bx - 18
    doc.moveTo(bx - 10, top + 9).lineTo(bx - 10, strip - 9).lineWidth(0.6).stroke(TEAL)
    const perks: [IconName, string][] = [
      ['shield-check', `Garantía de ${warranty}`],
      ...(payText ? [['hand-coins', `Pago: ${payText}`] as [IconName, string]] : []),
      ['message-circle', 'Asesoría sin costo'],
    ]
    const ph = 15.5, py = mid - (perks.length * ph) / 2
    perks.forEach(([ic, label], i) => {
      icon(ic, bx, py + i * ph + 2, 11, CYAN)
      text(label, bx + 18, py + i * ph + 2.5, { font: 'semi', size: 8, min: 6.5, color: '#ffffff', w: bw })
    })

    // Franja
    text(`Precios al ${longDate(now)}, sujetos a disponibilidad`, M, strip + 3.5, { font: 'semi', size: 7.5, color: '#ffffff', w: 260 })
    if (!local) text(host, M + 265, strip + 3.5, { font: 'semi', size: 7.5, color: '#ffffff', w: 170, align: 'center', link: origin })
    text(`Página ${pageNo} de ${total}`, W - M - 100, strip + 3.5, { font: 'bold', size: 7.5, color: '#ffffff', w: 100, align: 'right' })
  }
  /** Encabezado: la categoría a la izquierda y la marca, grande, sobre una cinta azul a la derecha */
  const header = (title: string, sub: string, ic: IconName) => {
    const hh = 86, x0 = 322, x1 = 346
    const g = doc.linearGradient(x0, 0, W, hh)
    g.stop(0, NAVY).stop(0.6, NAVY).stop(1, TEAL)
    doc.path(`M${x0} 0 L${W} 0 L${W} ${hh} L${x1} ${hh} Z`).fill(g)
    doc.path(`M${x0 - 9} 0 L${x0} 0 L${x1} ${hh} L${x1 - 9} ${hh} Z`).fill(CYAN)
    doc.rect(x1 - 9, hh, W - x1 + 9, 3).fill(CYAN)
    badge(ic, M + 22, 52, 22, NAVY)
    const long = textW(title.toUpperCase(), 'head', 28) > 224 // título largo: dos renglones
    text(title.toUpperCase(), M + 56, long ? 10 : 18, { font: 'head', size: long ? 26 : 34, min: 19, w: 224, lines: long ? 2 : 1 })
    text(sub, M + 57, long ? 68 : 64, { size: 10, min: 8, color: INK, w: 236 })

    // Marca: dibujo sobre una placa blanca (conserva sus colores) y nombre en blanco
    let bx = x1 + 18
    const right = W - 18
    const named = !logo || s.logo.showName
    if (logo) {
      const mh = 58, mw = Math.min((logo.info.width / logo.info.height) * mh, named ? 92 : right - bx - 16), plate = mw + 14
      if (!named) bx += (right - bx - plate) / 2
      doc.roundedRect(bx, 8, plate, 70, 14).fill('#ffffff')
      doc.image(logo.data, bx + 7, 14, { fit: [mw, mh], align: 'center', valign: 'center' })
      bx += plate + 12
    }
    if (named) {
      const room = right - bx, slogan = s.tagline.split('.')[0].trim()
      let size = 32
      while (size > 14 && textW(s.name, 'bold', size) > room) size -= 0.5
      wordmark(bx, 43 - size * 0.62 - (slogan ? 7 : 0), size, '#ffffff', CYAN)
      if (slogan) text(slogan, bx + 1, 54, { font: 'semi', size: 10, min: 7.5, color: SKY, w: room })
    }
  }
  const priceLabel = (p: CatalogProduct) => (hasUpgrades(p) ? 'Desde' : 'Precio')
  const saving = (p: CatalogProduct) => (p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice - p.price : 0)
  const strike = (str: string, x: number, y: number, size: number, color: string) => {
    const w = textW(str, 'body', size)
    text(str, x, y, { size, color, w: w + 2 })
    doc.moveTo(x, y + size * 0.66).lineTo(x + w, y + size * 0.66).lineWidth(0.9).stroke(color)
    return w
  }
  const model = (p: CatalogProduct) => p.specs.Modelo?.trim() ?? ''
  /** El mensaje lleva modelo y procesador: hay equipos con el mismo nombre */
  const orderLink = (p: CatalogProduct) => wa(`Hola ${s.name}, quiero: ${clean(p.id.startsWith('pc-') ? p.name : [clean(p.name).toLowerCase().startsWith(p.brand.toLowerCase()) ? '' : p.brand, p.name, model(p), DEVICES.includes(p.category) ? p.specs.Procesador ?? '' : ''].join(' '))}`)
  const productUrl = (p: CatalogProduct) => (local ? orderLink(p) : `${origin}/${p.slug.startsWith('arma-tu-pc') ? '' : 'producto/'}${p.slug}`)
  /** Etiqueta honesta: la que puso la tienda, o stock bajo real */
  const labelOf = (p: CatalogProduct) => (p.stock <= 3 ? (p.stock === 1 ? 'Última unidad' : `Últimas ${p.stock} unidades`) : p.badges.find((b) => b !== 'Oferta' || saving(p) > 0) ?? '')

  /** Franja de precio: azul con el monto grande y el QR para pedir */
  const priceBand = (p: CatalogProduct, x: number, y: number, w: number, h: number) => {
    doc.roundedRect(x, y, w, h, 12).fill(NAVY)
    const q = h - 12
    qr(orderLink(p), x + w - q - 6, y + 6, q)
    text('Escanea', x + w - q - 70, y + h / 2 - 11, { font: 'semi', size: 8.5, color: CYAN, w: 58, align: 'right' })
    text('y pídelo', x + w - q - 70, y + h / 2, { font: 'semi', size: 8.5, color: CYAN, w: 58, align: 'right' })
    const left = x + 14, tw = w - q - 92
    const save = saving(p)
    const top = y + h / 2 - (save ? 21 : 25)
    text(priceLabel(p), left, top, { font: 'semi', size: 8.5, color: SKY, w: 40 })
    if (save) strike(money(p.compareAtPrice!), left + textW(priceLabel(p), 'semi', 8.5) + 8, top, 8.5, SKY)
    text(money(p.price), left, top + 9, { font: 'head', size: 32, min: 20, color: '#ffffff', w: tw })
    if (save) pill(`Ahorras ${money(save)}`, x + 12, y - 11, { bg: CYAN, fg: NAVY, size: 7.5 })
    doc.link(x, y, w - q - 8, h, productUrl(p))
  }

  const specGrid = (p: CatalogProduct, x: number, y: number, w: number, h: number, cols: number, size: number) => {
    const specs = catalogSpecs(p)
    const rows = Math.ceil(specs.length / cols)
    const ch = Math.min(h / rows, size * 5.4), cw = w / cols, r = size * 1.2
    specs.forEach((sp, i) => {
      const cx = x + (i % cols) * cw, cy = y + Math.floor(i / cols) * ch
      badge(sp.icon, cx + r, cy + ch / 2 - 2, r, i % 2 === (cols === 2 ? Math.floor(i / 2) % 2 : 0) ? TEAL : NAVY)
      const tx = cx + r * 2 + 7, tw = cw - r * 2 - 13
      if (sp.label) text(sp.label, tx, cy + ch / 2 - size * 1.75, { size: size * 0.78, color: INK, w: tw })
      text(sp.value, tx, cy + ch / 2 - size * 0.8, { font: 'semi', size, min: size * 0.74, w: tw, lines: 2 })
    })
  }

  /** Dos por página: imagen a un lado y datos al otro, alternando */
  const half = async (p: CatalogProduct, y: number, h: number, flip: boolean) => {
    doc.roundedRect(M, y + 3, CW, h, 18).fill('#dcebf5')
    doc.roundedRect(M, y, CW, h, 18).fill('#ffffff')
    const iw = 226
    const ix = flip ? M + CW - iw : M
    const art = await panelArt(p, iw, h, { flip, tone: TEAL })
    doc.save().roundedRect(M, y, CW, h, 18).clip()
    doc.image(art, ix, y, { width: iw, height: h })
    doc.restore()
    doc.roundedRect(M, y, CW, h, 18).lineWidth(0.8).stroke(LINE)
    const label = labelOf(p)
    if (label) pill(label, ix + 14, y + 14, { bg: NAVY, fg: '#ffffff', size: 8 })
    const gift = giftOf(p)
    if (gift) pill(`Regalo: ${gift}`.slice(0, 40), ix + 14, y + h - 30, { bg: CYAN, fg: NAVY, size: 8 })
    const x = flip ? M + 20 : M + iw + 20, w = CW - iw - 38
    text([p.brand.toUpperCase(), model(p)].filter(Boolean).join('  ·  '), x, y + 18, { font: 'semi', size: 8.5, color: TEAL, w, spacing: 0.8 })
    let cy = y + 31
    cy += text(p.name, x, cy, { font: 'head', size: 27, min: 18, w, lines: 2 })
    cy += text(p.shortDescription, x, cy + 6, { size: 8.8, color: INK, w, lines: 2 }) + 12
    const bandH = 66, bandY = y + h - bandH - 16
    specGrid(p, x, cy, w, bandY - cy - 10, 2, 8.8)
    priceBand(p, x, bandY, w, bandH)
  }

  /** Uno por página */
  const full = async (p: CatalogProduct) => {
    const y = BODY_TOP, h = BODY_BOTTOM - BODY_TOP, ih = 292
    doc.roundedRect(M, y + 3, CW, h, 20).fill('#dcebf5')
    doc.roundedRect(M, y, CW, h, 20).fill('#ffffff')
    const art = await panelArt(p, CW, ih, { tone: TEAL })
    doc.save().roundedRect(M, y, CW, h, 20).clip()
    doc.image(art, M, y, { width: CW, height: ih })
    doc.restore()
    doc.roundedRect(M, y, CW, h, 20).lineWidth(0.8).stroke(LINE)
    const label = labelOf(p)
    if (label) pill(label, M + 20, y + 20, { bg: NAVY, fg: '#ffffff', size: 10 })
    const gift = giftOf(p)
    if (gift) pill(`Regalo: ${gift}`.slice(0, 46), M + 20, y + ih - 36, { bg: CYAN, fg: NAVY, size: 9.5 })
    const x = M + 26, w = CW - 52
    text([p.brand.toUpperCase(), model(p)].filter(Boolean).join('  ·  '), x, y + ih + 18, { font: 'semi', size: 10, color: TEAL, w, spacing: 1 })
    let cy = y + ih + 33
    cy += text(p.name, x, cy, { font: 'head', size: 38, min: 24, w, lines: 1 })
    cy += text(p.shortDescription, x, cy + 7, { size: 10.5, color: INK, w, lines: 2 }) + 18
    const bandH = 78, bandY = y + h - bandH - 20
    specGrid(p, x, cy, w, bandY - cy - 10, 3, 10.2)
    priceBand(p, x, bandY, w, bandH)
  }

  /** Espacio libre: invitación a consultar */
  const invite = (x: number, y: number, cw: number, ch: number) => {
    const cy = y + ch / 2
    if (ch < 150) {
      doc.roundedRect(x, y, cw, ch, 12).fill(NAVY)
      badge('message-circle', x + 30, cy, 16, CYAN, NAVY)
      text('¿BUSCAS OTRO MODELO?', x + 56, cy - 22, { font: 'head', size: 17, min: 12, color: '#ffffff', w: cw - 70 })
      pill('Consultar por WhatsApp', x + 56, cy + 2, { bg: CYAN, fg: NAVY, size: 8 })
      doc.link(x, y, cw, ch, wa(`Hola ${s.name}, busco un producto que no vi en el catálogo`))
      return
    }
    doc.roundedRect(x, y, cw, ch, 16).fill(NAVY)
    badge('message-circle', x + cw / 2, cy - 50, 20, CYAN, NAVY)
    text('¿BUSCAS OTRO MODELO?', x + 16, cy - 20, { font: 'head', size: 22, color: '#ffffff', w: cw - 32, align: 'center' })
    text('Escríbenos y te ayudamos a encontrarlo.', x + 16, cy + 8, { size: 9, color: SKY, w: cw - 32, align: 'center' })
    pill('Consultar por WhatsApp', x + cw / 2 - (textW('Consultar por WhatsApp', 'bold', 9, 0.3) + 18) / 2, cy + 30, { bg: CYAN, fg: NAVY, size: 9 })
    doc.link(x, y, cw, ch, wa(`Hola ${s.name}, busco un producto que no vi en el catálogo`))
  }

  /** Varios por página (2 columnas) */
  const grid = async (items: CatalogProduct[], per: number) => {
    const gap = 14, rows = per / 2, cw = (CW - gap) / 2, ch = (BODY_BOTTOM - BODY_TOP - gap * (rows - 1)) / rows
    const at = (i: number) => ({ x: M + (i % 2) * (cw + gap), y: BODY_TOP + Math.floor(i / 2) * (ch + gap) })
    for (const [i, p] of items.entries()) {
      const { x, y } = at(i), ih = per === 4 ? 136 : 72
      doc.roundedRect(x, y + 2.5, cw, ch, 16).fill('#dcebf5')
      doc.roundedRect(x, y, cw, ch, 16).fill('#ffffff')
      const art = await tileArt(p, cw, ih)
      doc.save().roundedRect(x, y, cw, ch, 16).clip()
      doc.image(art, x, y, { width: cw, height: ih })
      doc.restore()
      doc.roundedRect(x, y, cw, ch, 16).lineWidth(0.8).stroke(LINE)
      const label = labelOf(p)
      if (label) pill(label, x + 10, y + 10, { bg: NAVY, fg: '#ffffff', size: 7 })
      const save = saving(p)
      if (save) pill(`Ahorras ${money(save)}`, x + cw - 10, y + 10, { bg: CYAN, fg: NAVY, size: 7, right: true })
      const tx = x + 14, w = cw - 28
      text(p.brand.toUpperCase(), tx, y + ih + 8, { font: 'semi', size: 7, color: TEAL, w, spacing: 0.7 })
      let cy = y + ih + 17
      cy += text(p.name, tx, cy, { font: 'head', size: per === 4 ? 21 : 18, min: 14, w }) + 5
      const n = Math.max(1, Math.min(4, Math.floor((y + ch - 43 - cy) / 13)))
      const facts = (p.highlights.length ? p.highlights : catalogSpecs(p).map((sp) => sp.value)).slice(0, n)
      for (const f of facts) {
        icon('check', tx, cy + 0.5, 9, CYAN, 3)
        text(f, tx + 13, cy, { size: 8, color: INK, w: w - 13 })
        cy += 13
      }
      const by = y + ch - 42
      doc.roundedRect(x + 8, by, cw - 16, 34, 10).fill(NAVY)
      text(money(p.price), x + 18, by + 4, { font: 'head', size: 22, min: 14, color: '#ffffff', w: 105 })
      if (save) strike(money(p.compareAtPrice!), x + 24 + textW(money(p.price), 'head', 22), by + 13, 8, SKY)
      else if (hasUpgrades(p)) text('precio base', x + 24 + textW(money(p.price), 'head', 22), by + 13, { size: 8, color: SKY, w: 60 })
      pill('Pedir', x + cw - 16, by + 8.5, { bg: CYAN, fg: NAVY, size: 8, right: true })
      doc.link(x, y, cw, ch, productUrl(p))
    }
    // Espacio libre: invitación a consultar
    if (items.length % 2 && items.length < per) {
      const { x, y } = at(items.length)
      invite(x, y, cw, ch)
    }
  }

  // ===== Portada =====
  // Estrella: primero con foto real, después la de mayor precio; los otros dos, de categorías distintas
  const photo = (p: CatalogProduct) => Number(p.images.length > 0)
  const ranked = [...products].sort((a, b) => Number(DEVICES.includes(b.category)) - Number(DEVICES.includes(a.category)) || photo(b) - photo(a) || b.price - a.price)
  const hero: CatalogProduct[] = []
  for (const p of ranked) if (hero.length < 3 && !hero.some((x) => x.category === p.category)) hero.push(p)

  newPage()
  image(await coverArt(await Promise.all(hero.map(cutout)), W, H), 0, 0, W, H)
  brand(M, 32, 58, 27, NAVY, TEAL)
  doc.moveTo(M, 106).lineTo(M + 40, 106).moveTo(M + 178, 106).lineTo(M + 218, 106).lineWidth(0.8).stroke(INK)
  text(`Catálogo de ${kind}`, M + 44, 101, { size: 10, min: 7.5, w: 130, align: 'center' })
  text('TU PRÓXIMO', M, 138, { font: 'head', size: 58, color: NAVY, w: 320 })
  text('EQUIPO', M, 194, { font: 'head', size: 58, color: TEAL, w: 320 })
  text('ESTÁ AQUÍ', M, 252, { font: 'head', size: 58, color: NAVY, w: 320 })
  doc.roundedRect(M, 332, 64, 4, 2).fill(CYAN)
  text(s.tagline, M, 350, { size: 13, color: NAVY, w: 190, lines: 4 })
  pill(monthYear(now).replace(/^./, (c) => c.toUpperCase()), M, 412, { bg: NAVY, fg: '#ffffff', size: 10 })

  // Tarjeta de beneficios
  const benefits: [IconName, string, string][] = [
    ['shield-check', 'Garantía', warranty],
    ['tag', `${products.length} productos`, 'con precio al día'],
    ...(payText ? [['hand-coins', 'Pago fácil', payText.replace(/^./, (c) => c.toUpperCase())] as [IconName, string, string]] : []),
    ['message-circle', 'Asesoría', 'por WhatsApp'],
  ]
  const by = 540, bh = 150
  doc.roundedRect(M - 6, by + 4, CW + 12, bh, 18).fill('#c5dfee')
  doc.roundedRect(M - 6, by, CW + 12, bh, 18).fill('#ffffff')
  text('¿POR QUÉ COMPRAR CON NOSOTROS?', M, by + 13, { font: 'title', size: 15, color: TEAL, w: CW, align: 'center', spacing: 0.5 })
  const bw = CW / benefits.length
  benefits.forEach(([ic, a, b], i) => {
    const x = M + i * bw
    if (i) doc.moveTo(x, by + 44).lineTo(x, by + bh - 18).lineWidth(0.6).stroke(LINE)
    badge(ic, x + bw / 2, by + 65, 24, i % 2 ? TEAL : NAVY)
    text(a.toUpperCase(), x + 6, by + 96, { font: 'head', size: 17, min: 12, w: bw - 12, align: 'center' })
    text(b, x + 8, by + 119, { size: 9, color: INK, w: bw - 16, align: 'center', lines: 2 })
  })
  doc.path(`M0 ${H - 78} L${W * 0.5} ${H - 92} L${W} ${H - 78} L${W} ${H} L0 ${H} Z`).fill(NAVY)
  doc.path(`M0 ${H - 78} L${W * 0.5} ${H - 92} L${W} ${H - 78}`).lineWidth(2.5).stroke(CYAN)
  badge('zap', M + 24, H - 38, 24, TEAL)
  text('ELIGE. ESCRÍBENOS.', M + 60, H - 62, { font: 'head', size: 20, color: '#ffffff', w: 200 })
  text('ESTRÉNALO.', M + 60, H - 40, { font: 'head', size: 20, color: CYAN, w: 200 })
  doc.moveTo(W / 2 - 24, H - 62).lineTo(W / 2 - 24, H - 16).lineWidth(0.6).stroke(SKY)
  icon('map-pin', W / 2, H - 60, 13, CYAN)
  text(`${s.address}. ${s.city}`, W / 2 + 20, H - 61, { size: 8.5, min: 7.5, color: '#ffffff', w: W / 2 - M - 20, lines: 2 })
  icon(local ? 'clock' : 'monitor', W / 2, H - 31, 13, CYAN)
  text(local ? s.hours : host, W / 2 + 20, H - 30, { size: 8.5, color: '#ffffff', w: W / 2 - M - 20, ...(local ? {} : { link: origin }) })

  // ===== Índice =====
  if (hasIndex) {
    newPage()
    header('¿Qué buscas hoy?', 'Toca una sección para ir directo a ella', 'layers')
    const cols = groups.length > 4 ? 2 : 1, rows = Math.ceil(groups.length / cols), gap = rows > 4 ? 10 : 14
    const cw = (CW - gap * (cols - 1)) / cols, ch = Math.min(190, (BODY_BOTTOM - BODY_TOP - gap * (rows - 1)) / rows)
    // Con muchas secciones los recuadros quedan bajitos: ícono y cantidad en una fila, y el precio en otra
    const compact = ch < 150
    let start = 3
    for (const [i, g] of groups.entries()) {
      const x = M + (i % cols) * (cw + gap), y = BODY_TOP + Math.floor(i / cols) * (ch + gap), iw = cw * (compact ? 0.33 : 0.42)
      const r = compact ? 12 : 16
      doc.roundedRect(x, y + 2.5, cw, ch, r).fill('#dcebf5')
      doc.roundedRect(x, y, cw, ch, r).fill('#ffffff')
      doc.save().roundedRect(x, y, cw, ch, r).clip()
      doc.image(await tileArt(g.items.find(photo) ?? g.items[0], iw, ch), x + cw - iw, y, { width: iw, height: ch })
      doc.restore()
      doc.roundedRect(x, y, cw, ch, r).lineWidth(0.8).stroke(LINE)
      const tw = cw - iw - 24
      const count = `${g.items.length} ${g.items.length === 1 ? 'producto' : 'productos'}`
      if (compact) {
        const short = ch < 95 // 7 filas o más: todo un poco más arriba
        const top = short ? 31 : 39
        badge(g.icon, x + 24, y + (short ? 17 : 23), short ? 9.5 : 11, i % 2 ? TEAL : NAVY)
        text(count, x + (short ? 39 : 43), y + (short ? 13 : 19), { size: 8.5, color: INK, w: tw - 30 })
        // El título usa el espacio que queda; los muy largos (computadoras de escritorio para oficina…) van en 3 renglones
        const long = textW(g.title.toUpperCase(), 'head', 15) > tw * 1.8
        const lines = long ? 3 : 2, room = ch - top - 6
        const size = Math.min(long ? 17 : 23, room / (lines * 0.96))
        text(g.title.toUpperCase(), x + 14, y + top, { font: 'head', size, min: Math.min(size, 11), w: tw, lines })
      } else {
        badge(g.icon, x + 30, y + 32, 17, i % 2 ? TEAL : NAVY)
        let cy = y + 56
        cy += text(g.title.toUpperCase(), x + 14, cy, { font: 'head', size: 21, min: 15, w: tw, lines: 2 })
        text(count, x + 14, cy + 3, { size: 9, color: INK, w: tw })
      }
      pill(`Pág. ${start}`, x + cw - 10, y + ch - (compact ? 21 : 24), { bg: NAVY, fg: '#ffffff', size: 7.5, right: true })
      doc.goTo(x, y, cw, ch, `sec-${g.key}`)
      start += 1 + g.pages.length
    }
    if (cols === 2 && groups.length % 2) invite(M + cw + gap, BODY_TOP + (rows - 1) * (ch + gap), cw, ch)
    footer()
  }

  /** Hoja separadora: título grande, para qué sirve, Techi en acción y una muestra de la sección */
  const divider = async (g: Group, gi: number) => {
    newPage(NAVY)
    doc.addNamedDestination(`sec-${g.key}`)
    doc.outline.addItem(clean(g.title))
    image(await dividerArt(g.kind, g.items.filter(photo).concat(g.items.filter((p) => !photo(p))), W, H), 0, 0, W, H)
    pill(groups.length > 1 ? `SECCIÓN ${gi + 1} DE ${groups.length}` : 'NUESTROS EQUIPOS', M, 40, { bg: CYAN, fg: NAVY, size: 9 })
    const [l1, l2] = g.lines
    text(l1.toUpperCase(), M, 72, { font: 'head', size: l2 ? 40 : 60, min: 26, color: '#ffffff', w: CW })
    if (l2) text(l2, M, 108, { font: 'head', size: 66, min: 34, color: CYAN, w: CW })
    doc.roundedRect(M, 188, 56, 4, 2).fill(CYAN)
    text(g.sub, M, 204, { size: 13, min: 10, color: SKY, w: 250, lines: 3 })
    g.bullets.forEach((b, i) => {
      const y = 272 + i * 46
      badge('check', M + 15, y + 15, 15, i % 2 ? TEAL : CYAN, i % 2 ? '#ffffff' : NAVY)
      text(b, M + 40, y + 6, { font: 'semi', size: 12, min: 9.5, color: '#ffffff', w: 210, lines: 2 })
    })
    // Panel blanco: cuántos hay, desde cuánto y una muestra (las fotos ya vienen dibujadas en el fondo)
    const P = DIVIDER_PANEL, px = P.x + 22, pw = P.text - 36
    text(`${g.items.length}`, px, P.y + 22, { font: 'head', size: 54, color: NAVY, w: pw })
    text(g.items.length === 1 ? 'modelo disponible' : 'modelos disponibles', px, P.y + 80, { font: 'semi', size: 10, color: INK, w: pw })
    text('Desde', px, P.y + 102, { size: 9, color: INK, w: pw })
    text(money(Math.min(...g.items.map((p) => p.price))), px, P.y + 112, { font: 'head', size: 28, min: 18, color: TEAL, w: pw })
    pill(`Ver modelos · pág. ${pageNo + 1}`, px, P.y + P.h - 34, { bg: NAVY, fg: '#ffffff', size: 8.5 })
    doc.goTo(P.x, P.y, P.w, P.h, `sec-${g.key}-1`)
    footer()
  }

  // ===== Productos =====
  for (const [gi, g] of groups.entries()) {
    await divider(g, gi)
    for (const [n, items] of g.pages.entries()) {
      newPage()
      if (n === 0) doc.addNamedDestination(`sec-${g.key}-1`)
      header(g.title, g.sub, g.icon)
      const per = ['tablets', 'printers', 'projectors'].includes(g.cat.id) ? 4 : 6
      if (DEVICES.includes(g.cat.id) || g.items.length <= 2) {
        if (items.length === 1) await full(items[0])
        else {
          const gap = 16, h = (BODY_BOTTOM - BODY_TOP - gap) / 2
          await half(items[0], BODY_TOP, h, false)
          await half(items[1], BODY_TOP + h + gap, h, true)
        }
      } else await grid(items, per)
      footer()
    }
  }

  // ===== Contraportada =====
  newPage(NAVY)
  image(await darkArt(W, H), 0, 0, W, H)
  doc.roundedRect(W / 2 - 130, 60, 260, 96, 22).fill('#ffffff')
  const lw = (logo ? (logo.info.width / logo.info.height) * 62 + 62 * 0.22 : 0) + (!logo || s.logo.showName ? textW(s.name, 'bold', 27) : 0)
  brand(W / 2 - lw / 2, 77, 62, 27, NAVY, TEAL)
  text('¿LISTO PARA', M, 172, { font: 'head', size: 56, color: '#ffffff', align: 'center' })
  text('ESTRENAR?', M, 236, { font: 'head', size: 56, color: CYAN, align: 'center' })
  text('Pedir es así de fácil:', M, 310, { size: 12, color: SKY, align: 'center' })
  const steps: [IconName, string, string][] = [
    ['laptop', '1. Elige', 'Escanea el QR del producto que te gustó'],
    ['message-circle', '2. Escríbenos', 'Te confirmamos precio y disponibilidad'],
    ['hand-coins', '3. Paga', payText ? `Con ${payText}` : 'Coordina tu pago con nosotros'],
  ]
  const sw = (CW - 28) / 3
  steps.forEach(([ic, a, b], i) => {
    const x = M + i * (sw + 14)
    doc.roundedRect(x, 338, sw, 122, 16).fillOpacity(0.12).fill('#ffffff').fillOpacity(1)
    badge(ic, x + sw / 2, 372, 20, CYAN, NAVY)
    text(a.toUpperCase(), x + 8, 400, { font: 'head', size: 20, color: '#ffffff', w: sw - 16, align: 'center' })
    text(b, x + 12, 425, { size: 9, color: SKY, w: sw - 24, align: 'center', lines: 2 })
  })
  doc.roundedRect(M, 484, CW, 190, 20).fill('#ffffff')
  qr(wa(`Hola ${s.name}, vi el catálogo y quiero información`), M + 24, 506, 124)
  text('Escríbenos por WhatsApp', M + 12, 636, { font: 'semi', size: 9, w: 148, align: 'center' })
  const info: [IconName, string, string, string?][] = [
    ['map-pin', 'Visítanos', `${s.address}. ${s.city}`, s.mapsUrl || undefined],
    ['clock', 'Horario', s.hours],
    ...(local ? [] : [['monitor', 'Compra en línea', host, origin] as [IconName, string, string, string]]),
    ['refresh-cw', 'Precios actualizados', `${longDate(now)}. Sujetos a disponibilidad.`],
  ]
  const ih = 158 / info.length
  info.forEach(([ic, a, b, link], i) => {
    const y = 500 + i * ih + (ih - 32) / 2, x = M + 186
    badge(ic, x + 14, y + 15, 14, i % 2 ? TEAL : NAVY)
    text(a, x + 40, y - 1, { font: 'bold', size: 10, w: CW - 250 })
    text(b, x + 40, y + 13, { size: 9, color: INK, w: CW - 250, lines: 2 })
    if (link) doc.link(x, y - 2, CW - 210, 34, link)
  })
  text(s.tagline, M, 706, { font: 'title', size: 18, color: '#ffffff', align: 'center' })

  doc.end()
  return done
}

/** El último PDF de cada tipo */
const last = new Map<string, { key: string; pdf: Promise<Buffer> }>()
const available = { active: true, stock: { gt: 0 }, price: { gt: 0 } }
const title = (c: { id: string; name: string }) => (c.id === 'desktops' ? 'PC de escritorio' : c.name)

export async function catalogRoutes(app: FastifyInstance) {
  /** Tipos que tienen algo para mostrar: son las opciones del botón «Catálogo PDF» */
  app.get('/api/catalogos', async () => {
    const [cats, counts, builds] = await Promise.all([
      db.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
      db.product.groupBy({ by: ['categoryId'], where: available, _count: true }),
      buildsAsProducts(''),
    ])
    return cats.map((c) => ({ id: c.id, name: title(c), count: (counts.find((x) => x.categoryId === c.id)?._count ?? 0) + (c.id === 'desktops' ? builds.length : 0) })).filter((c) => c.count)
  })

  // El catálogo general ya no existe: un enlace antiguo lleva a la tienda
  app.get('/api/catalogo.pdf', (_req, reply) => reply.redirect('/catalogo'))

  app.get('/api/catalogo/:tipo.pdf', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req, reply) => {
    const { tipo } = req.params as { tipo: string }
    const [cat, rows, s] = await Promise.all([
      db.category.findUnique({ where: { id: tipo }, select: { id: true, name: true, description: true } }),
      db.product.findMany({ where: { ...available, categoryId: tipo }, orderBy: [{ price: 'desc' }, { name: 'asc' }] }),
      getSettings(),
    ])
    const products: CatalogProduct[] = rows.map((r) => toProductDTO(r))
    const builds = cat?.id === 'desktops' ? await buildsAsProducts(s.name) : []
    products.push(...builds)
    products.sort((a, b) => b.price - a.price)
    if (!cat || !products.length) return reply.code(404).send({ error: 'Todavía no hay productos disponibles para ese catálogo' })
    // Los equipos armados tienen su propia garantía, distinta a la general de la tienda
    const own = new Set(builds.map((b) => b.id.replace(/^pc-/, '')))
    const months = own.size && !rows.length ? [...new Set((await db.pcBuild.findMany({ where: { id: { in: [...own] } }, select: { warrantyMonths: true } })).map((b) => b.warrantyMonths))] : []
    const warranty = months.length === 1 && months[0] > 0 ? `${months[0]} meses en hardware` : `${s.warrantyMonths} meses`
    const description = builds.length ? 'Equipos completos, listos para usar. Imágenes de referencia.' : cat.description
    const name = title(cat), origin = siteOrigin(req)
    // La huella cambia con cualquier producto, categoría, dato de la tienda o día: entonces se arma de nuevo
    const key = createHash('sha1').update(JSON.stringify([products, cat, warranty, s, origin, longDate(new Date())])).digest('hex')
    if (last.get(tipo)?.key !== key) {
      const pdf = build(name.replace(/^(?!PC|All)./, (c) => c.toLowerCase()), warranty, products, [{ ...cat, name, description }], s, origin)
      last.set(tipo, { key, pdf })
      pdf.catch(() => { if (last.get(tipo)?.key === key) last.delete(tipo) })
    }
    const pdf = await last.get(tipo)!.pdf
    const word = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-zA-Z0-9]+/g, '-')
    const file = `Catalogo-${word(name)}-${word(s.name)}-${new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' })}.pdf`
    return reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="${file}"`)
      .header('Cache-Control', 'no-store')
      .send(pdf)
  })
}
