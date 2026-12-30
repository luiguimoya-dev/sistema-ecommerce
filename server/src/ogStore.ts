import sharp from 'sharp'
import { CYAN, NAVY, PAPER, SKY, TEAL, cutout, dots, productImage, type CatalogProduct } from './catalog/art.js'

/**
 * Vista previa de la tienda al compartir su enlace (WhatsApp, Facebook): Techi mostrando una laptop real.
 * En el chat se ve a un cuarto de su tamaño: pocos textos y grandes.
 */
export interface StoreCard { name: string; warrantyMonths: number; shipping: string; city: string }

const W = 1200, H = 630
const CX = 885 // eje de Techi y la laptop
const FLOOR = 566 // donde se apoya la laptop
const FONT = 'font-family="Arial, Helvetica, sans-serif"'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${NAVY}"/><stop offset=".55" stop-color="${NAVY}"/><stop offset="1" stop-color="${TEAL}"/></linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="${CYAN}" stop-opacity=".5"/><stop offset=".6" stop-color="${CYAN}" stop-opacity=".14"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
    <linearGradient id="white" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="${PAPER}"/><stop offset="1" stop-color="${SKY}"/></linearGradient>
    <linearGradient id="teal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${CYAN}"/><stop offset="1" stop-color="${TEAL}"/></linearGradient>
    <linearGradient id="visor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${NAVY}"/><stop offset="1" stop-color="#061a38"/></linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>${body}</svg>`)

/** Cabeza de Techi (la del logo, guiñando un ojo), dibujada en un cuadro de 512 */
const HEAD = `
  <path d="M233 118 L228 82" stroke="${NAVY}" stroke-width="30"/><path d="M234 122 L229 84" stroke="${TEAL}" stroke-width="13"/>
  <circle cx="227" cy="68" r="36" fill="url(#teal)" stroke="${NAVY}" stroke-width="12"/><ellipse cx="213" cy="57" rx="10" ry="7" fill="#fff"/>
  <g stroke="${NAVY}" stroke-width="12"><rect x="12" y="262" width="74" height="132" rx="32" fill="url(#teal)" transform="rotate(-5 49 328)"/><rect x="426" y="213" width="74" height="132" rx="32" fill="url(#teal)" transform="rotate(-5 463 279)"/></g>
  <path d="M36 302 L41 348 M473 249 L478 295" stroke="${SKY}" stroke-width="10" stroke-linecap="round"/>
  <g transform="rotate(-5 256 303)">
    <rect x="70" y="130" width="372" height="344" rx="164" fill="url(#white)" stroke="${NAVY}" stroke-width="13"/>
    <rect x="110" y="194" width="292" height="230" rx="104" fill="url(#visor)" stroke="${NAVY}" stroke-width="4"/>
    <path d="M139 282 Q146 226 208 214" fill="none" stroke="${SKY}" stroke-opacity=".5" stroke-width="11" stroke-linecap="round"/>
    <g filter="url(#glow)" fill="none" stroke="${CYAN}" stroke-width="24" stroke-linecap="round">
      <path d="M157 327 C157 272 220 272 222 327"/><path d="M294 318 Q322 288 362 283"/><path d="M236 364 Q262 398 296 364"/>
    </g>
  </g>`

/** Mano redonda de guante, con los dedos marcados */
const hand = (x: number, y: number, turn: number) => `<g transform="translate(${x} ${y}) rotate(${turn})" stroke="${NAVY}" stroke-width="6" stroke-linejoin="round">
  <rect x="-24" y="-31" width="54" height="22" rx="11" fill="url(#white)"/><rect x="-26" y="-11" width="60" height="22" rx="11" fill="url(#white)"/><rect x="-24" y="9" width="54" height="22" rx="11" fill="url(#white)"/>
</g>`

export async function storeCard(s: StoreCard, candidates: CatalogProduct[]) {
  // La primera laptop con foto recortada (con fondo se vería como un parche); si no hay, la ilustración
  let laptop = candidates[0]
  for (const p of candidates) if ((await cutout(p)).images.length) { laptop = await cutout(p); break }
  const photo = laptop ? await productImage(laptop, 440 / 2.4, 318 / 2.4) : null
  const lw = photo?.w ?? 0, lh = photo?.h ?? 0
  const left = Math.round(CX - lw / 2), top = Math.round(FLOOR - lh)

  const chips = [`Garantía de ${s.warrantyMonths} meses`, `Envío gratis desde ${s.shipping}`]
  const back = svg(`
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <path d="M1200 0 V120 L1080 0 Z" fill="${TEAL}" opacity=".5"/><path d="M1080 0 H1100 L1200 100 V120 Z" fill="${CYAN}"/>
    <circle cx="${CX}" cy="330" r="370" fill="url(#halo)"/>
    <circle cx="${CX}" cy="330" r="268" fill="none" stroke="${SKY}" stroke-opacity=".28" stroke-width="3" stroke-dasharray="4 14" stroke-linecap="round"/>
    <g transform="translate(470 34) scale(2)">${dots(0, 0, 6, 3, 'rgba(255,255,255,.22)', 11)}</g>
    <ellipse cx="${CX}" cy="${FLOOR + 6}" rx="282" ry="34" fill="${NAVY}" stroke="${CYAN}" stroke-width="5" filter="url(#glow)"/>

    <text x="60" y="112" ${FONT} font-size="46" font-weight="700" fill="${CYAN}" letter-spacing="3">${esc(s.name.toUpperCase())}</text>
    <rect x="62" y="132" width="92" height="7" rx="3.5" fill="${CYAN}"/>
    ${['Tu próxima', 'laptop está aquí'].map((l, i) => `<text x="58" y="${238 + i * 82}" ${FONT} font-size="70" font-weight="700" fill="#fff">${l}</text>`).join('')}
    ${chips.map((c, i) => `<g transform="translate(60 ${404 + i * 56})"><circle cx="17" cy="0" r="17" fill="${CYAN}"/><path d="M9 0 L15 6 L25 -6" fill="none" stroke="${NAVY}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><text x="48" y="12" ${FONT} font-size="34" fill="#fff">${esc(c)}</text></g>`).join('')}
    <text x="60" y="556" ${FONT} font-size="32" font-weight="700" fill="${SKY}">${esc(s.city)}</text>

    <g stroke-linecap="round" fill="none">
      <path d="M${CX + 90} 330 C${CX + 190} 350 ${CX + 232} 320 ${CX + 236} 248" stroke="${NAVY}" stroke-width="54"/><path d="M${CX + 90} 330 C${CX + 190} 350 ${CX + 232} 320 ${CX + 236} 248" stroke="${PAPER}" stroke-width="40"/>
      <path d="M${CX - 90} 330 C${CX - 190} 330 ${CX - 225} 345 ${CX - 190} 374" stroke="${NAVY}" stroke-width="54"/><path d="M${CX - 90} 330 C${CX - 190} 330 ${CX - 225} 345 ${CX - 190} 374" stroke="${PAPER}" stroke-width="40"/>
    </g>
    <rect x="${CX - 130}" y="262" width="260" height="270" rx="110" fill="url(#white)" stroke="${NAVY}" stroke-width="7"/>
    <g transform="translate(${CX - 143} 4) scale(.56)">${HEAD}</g>
    <!-- mano que saluda -->
    <g transform="translate(${CX + 238} 214) rotate(12)" stroke="${NAVY}" stroke-width="6">
      ${[-24, 0, 24].map((a) => `<rect x="-11" y="-62" width="22" height="58" rx="11" fill="url(#white)" transform="rotate(${a})"/>`).join('')}
      <rect x="-46" y="-14" width="50" height="22" rx="11" fill="url(#white)" transform="rotate(18)"/>
      <circle r="28" fill="url(#white)"/><rect x="-24" y="20" width="48" height="18" rx="9" fill="url(#teal)"/>
    </g>
    <ellipse cx="${CX}" cy="${FLOOR}" rx="${lw * 0.5}" ry="14" fill="#04152d" opacity=".7" filter="url(#soft)"/>`)
  // La mano va delante: así se nota que sostiene la pantalla
  const front = svg(hand(left + lw * 0.1, top + lh * 0.38, 4))

  return sharp(back)
    .composite([...(photo ? [{ input: photo.data, left, top }] : []), { input: front, left: 0, top: 0 }])
    .jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toBuffer()
}
