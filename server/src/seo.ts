import type { FastifyInstance, FastifyRequest } from 'fastify'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp, { type OverlayOptions } from 'sharp'
import { db, toProductDTO } from './db.js'
import { env } from './env.js'
import { getSettings } from './settings.js'
import { storeCard } from './ogStore.js'
import { UPLOAD_DIR } from './routes/admin.js'

/**
 * Visibilidad gratuita en buscadores y redes:
 * - Al compartir un producto por WhatsApp/Facebook se ve su foto, nombre y precio (etiquetas Open Graph).
 * - Imagen de vista previa generada al vuelo: /api/og/<slug>.jpg (y /api/og/tienda.jpg).
 * - /sitemap.xml y /robots.txt para que Google encuentre todo el catálogo.
 * - Datos estructurados (JSON-LD) de producto: Google puede mostrar precio y stock en los resultados.
 * Las etiquetas se insertan en index.html cuando el servidor entrega la tienda compilada (producción).
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const money = (n: number) => `Bs ${n.toLocaleString('es-BO')}`

export const siteOrigin = (req: FastifyRequest) => env.SITE_URL?.replace(/\/$/, '') || `${req.protocol}://${req.headers.host}`

let indexCache: string | null = null
const readIndex = (webDist: string) => (indexCache ??= readFileSync(join(webDist, 'index.html'), 'utf8'))

/** index.html con título, descripción y vista previa adecuados a la página pedida */
export async function renderIndex(req: FastifyRequest, webDist: string) {
  const s = await getSettings()
  const origin = siteOrigin(req)
  const path = req.url.split('?')[0]
  let title = `${s.name} · Laptops, PCs, impresoras y accesorios con garantía`
  let description = `${s.tagline} Equipos 100% originales con garantía oficial de ${s.warrantyMonths} meses, envío gratis desde ${money(s.freeShippingThreshold)} y asesoría por WhatsApp. ${s.city}.`
  let image = `${origin}/api/og/tienda.jpg?v=2` // al cambiar el diseño, sube el número: WhatsApp guarda la imagen anterior
  let type = 'website'
  let extra = ''

  if (path === '/arma-tu-pc') {
    title = `Arma tu PC · ${s.name}`
    description = `Elige un equipo base o cada componente y mira el precio al instante. PC de escritorio con garantía y asesoría por WhatsApp. ${s.city}.`
  }
  const slug = path.match(/^\/producto\/([a-z0-9-]+)/)?.[1]
  if (slug) {
    const row = await db.product.findUnique({ where: { slug } })
    if (row?.active) {
      const p = toProductDTO(row)
      title = `${p.name} · ${money(p.price)} · ${s.name}`
      description = [p.shortDescription, p.highlights.slice(0, 3).join(' · '), `Garantía oficial ${s.warrantyMonths} meses.`].filter(Boolean).join(' ')
      image = `${origin}/api/og/${p.slug}.jpg`
      type = 'product'
      const ld = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.name,
        brand: { '@type': 'Brand', name: p.brand },
        description: p.shortDescription,
        image: p.images.length ? p.images.map((i) => `${origin}${i}`) : [image],
        sku: p.id,
        ...(p.reviewCount ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount } } : {}),
        offers: {
          '@type': 'Offer',
          url: `${origin}/producto/${p.slug}`,
          priceCurrency: 'BOB',
          price: p.price,
          availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: s.name },
        },
      }
      extra = `<meta property="product:price:amount" content="${p.price}" /><meta property="product:price:currency" content="BOB" /><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
    }
  }

  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description.slice(0, 300))}" />`,
    `<link rel="canonical" href="${esc(origin + path)}" />`,
    `<meta property="og:site_name" content="${esc(s.name)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description.slice(0, 300))}" />`,
    `<meta property="og:url" content="${esc(origin + path)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    '<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />',
    '<meta property="og:locale" content="es_BO" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    extra,
  ].join('\n    ')

  return readIndex(webDist)
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '')
    .replace('</head>', `    ${tags}\n  </head>`)
}

// ===== Imagen de vista previa (1200x630) con la foto, el nombre y el precio =====
const ogCache = new Map<string, Buffer>()
let storeImage: { key: string; jpg: Buffer } | null = null

function card(title: string, subtitle: string, price: string, store: string, ringY = 470) {
  const lines = wrap(title, 22).slice(0, 3)
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b2d5b"/><stop offset="0.6" stop-color="#0b2d5b"/><stop offset="1" stop-color="#0094b3"/></linearGradient>
    <radialGradient id="s" cx="0.28" cy="0.5" r="0.45"><stop offset="0" stop-color="#00d1c1" stop-opacity="0.35"/><stop offset="1" stop-color="#00d1c1" stop-opacity="0"/></radialGradient></defs>
    <rect width="1200" height="630" fill="url(#g)"/><rect width="1200" height="630" fill="url(#s)"/>
    <ellipse cx="330" cy="${ringY}" rx="230" ry="26" fill="none" stroke="#00d1c1" stroke-opacity="0.7" stroke-width="3"/>
    <text x="640" y="110" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" fill="#00d1c1" letter-spacing="3">${esc(store.toUpperCase())}</text>
    ${lines.map((l, i) => `<text x="640" y="${190 + i * 62}" font-family="Arial, Helvetica, sans-serif" font-size="54" font-weight="800" fill="#ffffff">${esc(l)}</text>`).join('')}
    <text x="640" y="${200 + lines.length * 62 + 20}" font-family="Arial, Helvetica, sans-serif" font-size="28" fill="#a7e4f5">${esc(subtitle.slice(0, 48))}</text>
    ${price ? `<rect x="640" y="460" width="${Math.max(260, price.length * 34)}" height="92" rx="46" fill="#00d1c1"/><text x="680" y="522" font-family="Arial, Helvetica, sans-serif" font-size="52" font-weight="800" fill="#0b2d5b">${esc(price)}</text>` : ''}
  </svg>`)
}
function wrap(text: string, max: number) {
  const out: string[] = []
  let cur = ''
  for (const w of text.split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w } else cur = (cur + ' ' + w).trim()
  }
  if (cur) out.push(cur)
  return out
}

export async function seoRoutes(app: FastifyInstance) {
  app.get('/api/og/:file', async (req, reply) => {
    const slug = (req.params as { file: string }).file.replace(/\.jpg$/, '')
    const s = await getSettings()
    if (slug === 'tienda') {
      const rows = await db.product.findMany({ where: { active: true, categoryId: 'laptops', stock: { gt: 0 } }, orderBy: [{ price: 'desc' }, { id: 'asc' }] })
      const card = { name: s.name, warrantyMonths: s.warrantyMonths, shipping: money(s.freeShippingThreshold), city: s.city }
      const key = JSON.stringify([card, rows.map((p) => [p.id, p.updatedAt.getTime()])])
      if (storeImage?.key !== key) storeImage = { key, jpg: await storeCard(card, rows.map(toProductDTO)) }
      return reply.header('Content-Type', 'image/jpeg').header('Cache-Control', 'public, max-age=3600').send(storeImage.jpg)
    }
    const row = await db.product.findUnique({ where: { slug } })
    const key = `${slug}:${row?.updatedAt.getTime() ?? 0}:${s.name}`
    let jpg = ogCache.get(key)
    if (!jpg) {
      const p = row ? toProductDTO(row) : null
      const photo = p?.images[0] && join(UPLOAD_DIR, p.images[0].split('/').pop()!)
      let product: OverlayOptions | null = null
      let ringY = 470
      if (photo && existsSync(photo)) {
        const img = await sharp(await sharp(photo).trim({ threshold: 12 }).toBuffer()).resize({ width: 520, height: 420, fit: 'inside' }).png().toBuffer() // sin márgenes vacíos
        const meta = await sharp(img).metadata()
        const top = Math.round(300 - (meta.height ?? 420) / 2)
        product = { input: img, top, left: Math.round(330 - (meta.width ?? 520) / 2) }
        ringY = top + (meta.height ?? 420) + 18 // anillo de luz justo debajo del producto
      }
      const layers: OverlayOptions[] = [
        { input: card(p?.name ?? s.name, p ? `${p.brand} · Garantía oficial ${s.warrantyMonths} meses` : s.tagline, p ? money(p.price) : '', s.name, ringY), top: 0, left: 0 },
        ...(product ? [product] : []),
      ]
      jpg = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#0b2d5b' } }).composite(layers).jpeg({ quality: 84, mozjpeg: true }).toBuffer()
      if (ogCache.size > 200) ogCache.clear()
      ogCache.set(key, jpg)
    }
    return reply.header('Content-Type', 'image/jpeg').header('Cache-Control', 'public, max-age=3600').send(jpg)
  })

  app.get('/robots.txt', async (req, reply) =>
    reply.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /checkout\nDisallow: /api/\nAllow: /api/og/\n\nSitemap: ${siteOrigin(req)}/sitemap.xml\n`),
  )

  app.get('/sitemap.xml', async (req, reply) => {
    const origin = siteOrigin(req)
    const [products, cats] = await Promise.all([db.product.findMany({ where: { active: true }, select: { slug: true, updatedAt: true } }), db.category.findMany({ select: { id: true } })])
    const url = (loc: string, lastmod?: Date, priority = '0.6') => `<url><loc>${esc(origin + loc)}</loc>${lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ''}<priority>${priority}</priority></url>`
    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      url('/', undefined, '1.0'),
      url('/catalogo', undefined, '0.9'),
      url('/arma-tu-pc', undefined, '0.9'),
      url('/asesor', undefined, '0.7'),
      ...cats.map((c) => url(`/catalogo/${c.id}`, undefined, '0.8')),
      ...products.map((p) => url(`/producto/${p.slug}`, p.updatedAt, '0.8')),
      '</urlset>',
    ].join('\n')
    return reply.type('application/xml').send(xml)
  })
}
