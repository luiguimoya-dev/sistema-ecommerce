/**
 * Techi para las hojas separadoras del catálogo (mismo dibujo que app/src/components/MiniTechi.tsx, sin animación).
 * Cada tipo de sección tiene su escena: juega, trabaja, estudia, diseña o acomoda cajas.
 * Medidas en el sistema del dibujo original: 120 × 130.
 */
import { CYAN, NAVY, PAPER, SKY, TEAL, compose, dots, type CatalogProduct } from './art.js'

export type TechiKind = 'gaming' | 'oficina' | 'estudio' | 'diseno' | 'cajas'

const HAND = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#fff" stroke="#cfe0ef"/>`

/** Lo que tiene en las manos (va delante del cuerpo) */
const PROPS: Record<TechiKind, string> = {
  // Control de videojuegos
  gaming: `
    <path d="M38 96 C38 89 44 86 50 87 H70 C76 86 82 89 82 96 L85 108 C86 114 80 117 76 112 L71 106 H49 L44 112 C40 117 34 114 35 108 Z" fill="${NAVY}" stroke="${CYAN}" stroke-width="1.4"/>
    <path d="M46 95 h8 M50 91 v8" stroke="${CYAN}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="70" cy="93" r="1.9" fill="${CYAN}"/><circle cx="74.5" cy="97" r="1.9" fill="${SKY}"/><circle cx="66" cy="97" r="1.9" fill="${SKY}"/><circle cx="70" cy="101" r="1.9" fill="${CYAN}"/>
    <rect x="57" y="99" width="6" height="2.4" rx="1.2" fill="${TEAL}"/>
    ${HAND(37, 104)}${HAND(83, 104)}`,
  // Corbata y maletín
  oficina: `
    <path d="M55 72 L60 77 L65 72 Z" fill="${TEAL}"/>
    <path d="M58 77 L62 77 L64.5 96 L60 101 L55.5 96 Z" fill="${TEAL}" stroke="#fff" stroke-width=".8"/>
    <path d="M57 84 L63 82 M56.4 90 L63.8 87.6" stroke="${CYAN}" stroke-width="1.3"/>
    <path d="M81 101 a5 5 0 0 1 10 0" fill="none" stroke="${NAVY}" stroke-width="2.4"/>
    <rect x="75" y="101" width="22" height="16" rx="3" fill="${NAVY}" stroke="${CYAN}" stroke-width="1.2"/>
    <path d="M75 107.5 H97" stroke="${CYAN}" stroke-width="1"/><rect x="84.5" y="105.5" width="3" height="4" rx="1" fill="${CYAN}"/>
    ${HAND(86, 98)}${HAND(34, 101)}`,
  // Libro abierto
  estudio: `
    <path d="M60 89 Q46 83 32 87 V111 Q46 107 60 113 Q74 107 88 111 V87 Q74 83 60 89 Z" fill="${NAVY}" stroke="${CYAN}" stroke-width="1.4"/>
    <path d="M60 91 Q48 86 36 89 V108 Q48 105 60 110 Z" fill="${SKY}" stroke="${TEAL}" stroke-width="1.2"/>
    <path d="M60 91 Q72 86 84 89 V108 Q72 105 60 110 Z" fill="${PAPER}" stroke="${TEAL}" stroke-width="1.2"/>
    ${[95, 100, 105].map((y) => `<path d="M41 ${y - 1} Q48 ${y - 3} 55 ${y}" stroke="${NAVY}" stroke-opacity=".5" stroke-width="1.3" fill="none"/><path d="M65 ${y} Q72 ${y - 3} 79 ${y - 1}" stroke="${NAVY}" stroke-opacity=".5" stroke-width="1.3" fill="none"/>`).join('')}
    <rect x="74" y="88" width="3" height="10" fill="${CYAN}"/>
    ${HAND(31, 100)}${HAND(89, 100)}`,
  // Tableta de dibujo y lápiz
  diseno: `
    <rect x="34" y="88" width="42" height="28" rx="4" fill="${NAVY}" stroke="${CYAN}" stroke-width="1.3"/>
    <rect x="38" y="92" width="34" height="20" rx="2" fill="${PAPER}"/>
    <path d="M41 108 C47 96 53 110 59 100 S67 96 69 104" fill="none" stroke="${TEAL}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="45" cy="97" r="2.6" fill="${CYAN}"/>
    <path d="M86 86 L76 104 L74.5 109 L78.5 105.5 L88.5 88 Z" fill="${CYAN}" stroke="${NAVY}" stroke-width="1"/>
    ${HAND(33, 104)}${HAND(86, 90)}`,
  // Caja de la tienda
  cajas: `
    <rect x="34" y="86" width="52" height="34" rx="4" fill="${TEAL}" stroke="#fff" stroke-width="1.6"/>
    <path d="M34 90 L28 82 H54 L60 90 Z M86 90 L92 82 H66 L60 90 Z" fill="${NAVY}" stroke="#fff" stroke-width="1.3" stroke-linejoin="round"/>
    <rect x="56" y="86" width="8" height="34" fill="${CYAN}" opacity=".9"/>
    <rect x="40" y="100" width="12" height="9" rx="1.5" fill="#fff" opacity=".9"/>
    ${HAND(32, 104)}${HAND(88, 104)}`,
}

/** Lo que flota alrededor (detrás de Techi) */
const AROUND: Record<TechiKind, string> = {
  gaming: `
    <g fill="none" stroke="${CYAN}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 30 l7 -12 l7 12 z"/><circle cx="114" cy="22" r="6"/><path d="M104 58 l9 9 M113 58 l-9 9"/><rect x="0" y="62" width="11" height="11" rx="1.5"/>
    </g>
    <g fill="${SKY}"><path d="M20 2 l1.6 4 l4 1.6 l-4 1.6 l-1.6 4 l-1.6 -4 l-4 -1.6 l4 -1.6 z"/><path d="M98 -4 l1.3 3.2 l3.2 1.3 l-3.2 1.3 l-1.3 3.2 l-1.3 -3.2 l-3.2 -1.3 l3.2 -1.3 z"/></g>`,
  oficina: `
    <rect x="-6" y="18" width="30" height="34" rx="4" fill="${PAPER}" opacity=".95"/>
    <rect x="-1" y="38" width="5" height="9" rx="1" fill="${TEAL}"/><rect x="6" y="32" width="5" height="15" rx="1" fill="${CYAN}"/><rect x="13" y="26" width="5" height="21" rx="1" fill="${NAVY}"/>
    <path d="M-2 31 L6 25 L11 28 L20 20" fill="none" stroke="${TEAL}" stroke-width="1.6" stroke-linecap="round"/>
    <g transform="translate(106 0)"><circle r="12" fill="${PAPER}" opacity=".95"/><path d="M0 0 V-12 A12 12 0 0 1 11.4 3.7 Z" fill="${CYAN}"/><path d="M0 0 L11.4 3.7 A12 12 0 0 1 -6 10.4 Z" fill="${TEAL}"/></g>
    <g transform="translate(10 70)"><rect x="-8" y="-6" width="16" height="12" rx="2" fill="none" stroke="${CYAN}" stroke-width="1.8"/><path d="M-8 -5 L0 1 L8 -5" fill="none" stroke="${CYAN}" stroke-width="1.8"/></g>`,
  estudio: `
    <g transform="translate(104 14)"><circle r="7" fill="${CYAN}" fill-opacity=".25" stroke="${CYAN}" stroke-width="1.8"/><path d="M-2.4 7.5 h4.8 M-1.8 10 h3.6" stroke="${CYAN}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M-12 -6 l-4 -2 M12 -6 l4 -2 M0 -11 v-4" stroke="${SKY}" stroke-width="1.6" stroke-linecap="round"/></g>
    <g transform="translate(6 34) rotate(-30)"><rect x="-3" y="-14" width="6" height="22" rx="1" fill="${CYAN}"/><path d="M-3 8 L0 14 L3 8 Z" fill="${PAPER}"/><rect x="-3" y="-17" width="6" height="4" rx="1" fill="${SKY}"/></g>
    <text x="96" y="60" font-family="Arial" font-weight="700" font-size="11" fill="${SKY}">A+</text>`,
  diseno: `
    <g transform="translate(6 26)"><path d="M0 -12 C10 -12 16 -5 14 2 C13 6 8 5 6 7 C4 10 7 13 2 13 C-8 13 -13 5 -12 -2 C-11 -8 -6 -12 0 -12 Z" fill="${PAPER}"/>
      <circle cx="-5" cy="-4" r="2.4" fill="${NAVY}"/><circle cx="2" cy="-7" r="2.4" fill="${TEAL}"/><circle cx="8" cy="-3" r="2.4" fill="${CYAN}"/><circle cx="-6" cy="4" r="2.4" fill="${SKY}"/></g>
    <g fill="none" stroke="${CYAN}" stroke-width="1.8"><rect x="96" y="6" width="14" height="14" rx="2"/><circle cx="110" cy="52" r="7"/><path d="M100 70 l6 -10 l6 10 z"/></g>`,
  cajas: `
    <rect x="-2" y="40" width="20" height="16" rx="2" fill="${TEAL}" stroke="#fff" stroke-width="1"/><rect x="6" y="40" width="4" height="16" fill="${CYAN}"/>
    <rect x="100" y="20" width="18" height="14" rx="2" fill="${NAVY}" stroke="#fff" stroke-width="1"/><rect x="107" y="20" width="4" height="14" fill="${CYAN}"/>`,
}

/** Gorro de graduación (sobre la cabeza) */
const CAP = `
  <path d="M60 2 L90 13 L60 24 L30 13 Z" fill="${NAVY}" stroke="${CYAN}" stroke-width="1.2"/>
  <path d="M44 18 V25 Q60 31 76 25 V18 L60 24 Z" fill="${NAVY}"/>
  <path d="M60 13 L84 17 V27" fill="none" stroke="${CYAN}" stroke-width="1.4"/><circle cx="84" cy="28.5" r="2.2" fill="${CYAN}"/>`

/** Techi completo en un grupo SVG; (x, y) arriba a la izquierda y `k` la escala (1 = 120 × 130) */
export function techiSvg(kind: TechiKind, x: number, y: number, k: number, id = 't') {
  const look = kind === 'estudio' ? 4 : kind === 'cajas' ? 2 : 0
  return `<g transform="translate(${x} ${y}) scale(${k})">
  <defs>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dcebf7"/></linearGradient>
    <radialGradient id="${id}v" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#123a6e"/><stop offset="1" stop-color="#061936"/></radialGradient>
    <filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <g filter="url(#${id}g)">${AROUND[kind]}</g>
  <ellipse cx="60" cy="124" rx="30" ry="4.5" fill="none" stroke="${CYAN}" stroke-width="1.6" filter="url(#${id}g)"/>
  <path d="M60 70 C80 70 86 88 83 100 C80 110 71 114 60 114 C49 114 40 110 37 100 C34 88 40 70 60 70 Z" fill="url(#${id}b)" stroke="#cfe0ef"/>
  <path d="M41 96 C43 106 50 111 60 112 C52 108 47 102 46 94 Z" fill="${NAVY}" opacity=".85"/>
  <path d="M79 96 C77 106 70 111 60 112 C68 108 73 102 74 94 Z" fill="${NAVY}" opacity=".85"/>
  <circle cx="60" cy="91" r="6.5" fill="${NAVY}"/>
  <g filter="url(#${id}g)"><path d="M57.4 88.4 A3.8 3.8 0 1 0 62.6 88.4" fill="none" stroke="${CYAN}" stroke-width="1.7" stroke-linecap="round"/><line x1="60" y1="86.2" x2="60" y2="90.4" stroke="${CYAN}" stroke-width="1.7" stroke-linecap="round"/></g>
  ${[[43, 36, -1], [77, 84, 1]].map(([from, tip, s]) => `
    <path d="M${from} 22 Q${from + 5 * s} 14 ${tip} 8" stroke="${PAPER}" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M${from} 22 Q${from + 5 * s} 14 ${tip} 8" stroke="${NAVY}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <circle cx="${tip}" cy="7" r="3.2" fill="${CYAN}" filter="url(#${id}g)"/>`).join('')}
  <rect x="20" y="18" width="80" height="56" rx="27" fill="url(#${id}b)" stroke="#cfe0ef"/>
  <rect x="48" y="20.5" width="24" height="3" rx="1.5" fill="${CYAN}" opacity=".85"/>
  <ellipse cx="40" cy="27" rx="11" ry="3" fill="#fff" opacity=".95"/>
  <path d="M19 48 C18 26 36 14 60 14 C84 14 102 26 101 48" fill="none" stroke="${PAPER}" stroke-width="6" stroke-linecap="round"/>
  <path d="M19 48 C18 26 36 14 60 14 C84 14 102 26 101 48" fill="none" stroke="${NAVY}" stroke-width="3.6" stroke-linecap="round"/>
  ${[16, 104].map((cx) => `<rect x="${cx - 7}" y="36" width="14" height="24" rx="7" fill="${NAVY}" stroke="${PAPER}" stroke-width="1.4"/><ellipse cx="${cx}" cy="48" rx="3.6" ry="7" fill="none" stroke="${CYAN}" stroke-width="1.8" filter="url(#${id}g)"/>`).join('')}
  <rect x="28" y="26" width="64" height="40" rx="19" fill="url(#${id}v)" stroke="${NAVY}" stroke-width="2"/>
  <path d="M35 32 Q46 28 60 29" stroke="#fff" stroke-opacity=".14" stroke-width="3" stroke-linecap="round" fill="none"/>
  <ellipse cx="38" cy="56" rx="4.5" ry="2.2" fill="${SKY}" opacity=".75"/><ellipse cx="82" cy="56" rx="4.5" ry="2.2" fill="${SKY}" opacity=".75"/>
  <g filter="url(#${id}g)" transform="translate(0 ${look})">
    ${[48, 72].map((ex) => `<path d="M${ex - 6} 48 Q${ex} 40 ${ex + 6} 48" stroke="${CYAN}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`).join('')}
    <path d="M54 55 Q60 62 66 55 Z" fill="${CYAN}"/>
  </g>
  ${kind === 'estudio' ? CAP : ''}
  ${PROPS[kind]}
</g>`
}

/** Panel blanco de abajo en la hoja separadora (para que pdf.ts escriba encima en el mismo lugar) */
export const DIVIDER_PANEL = { x: 36, y: 508, w: 540, h: 178, text: 188 }

/**
 * Hoja separadora: fondo azul con la diagonal de la marca, Techi grande a la derecha haciendo lo suyo
 * y un panel blanco abajo con hasta 3 productos de la sección.
 */
export function dividerArt(kind: TechiKind, items: CatalogProduct[], w: number, h: number) {
  const P = DIVIDER_PANEL, k = 2.15, tx = w - 36 - 120 * k + 6, ty = 196
  const bg = `<defs>
      <linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${NAVY}"/><stop offset=".6" stop-color="${NAVY}"/><stop offset="1" stop-color="${TEAL}"/></linearGradient>
      <radialGradient id="c"><stop offset="0" stop-color="${CYAN}" stop-opacity=".34"/><stop offset=".6" stop-color="${CYAN}" stop-opacity=".08"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></radialGradient>
      <linearGradient id="d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dff3fb"/></linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#a)"/>
    <path d="M${w} 0 L${w} 150 L${w - 150} 0 Z" fill="${TEAL}" opacity=".45"/>
    <path d="M${w - 150} 0 L${w - 132} 0 L${w} 132 L${w} 150 Z" fill="${CYAN}"/>
    <circle cx="${tx + 60 * k}" cy="${ty + 66 * k}" r="170" fill="url(#c)"/>
    <circle cx="${tx + 60 * k}" cy="${ty + 66 * k}" r="128" fill="none" stroke="${SKY}" stroke-opacity=".18" stroke-width="1.2" stroke-dasharray="3 7"/>
    ${dots(40, 452, 7, 3, 'rgba(255,255,255,.22)', 11)}${dots(w - 110, 330, 6, 4, 'rgba(255,255,255,.18)', 11)}
    ${techiSvg(kind, tx, ty, k)}
    <rect x="${P.x}" y="${P.y + 4}" width="${P.w}" height="${P.h}" rx="20" fill="#06203f" opacity=".5"/>
    <rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" rx="20" fill="url(#d)"/>
    <path d="M${P.x + P.text} ${P.y + 22} V${P.y + P.h - 22}" stroke="#d5e6f2" stroke-width="1"/>`
  const shown = items.slice(0, 3)
  const zone = P.w - P.text - 12, cw = zone / Math.max(shown.length, 1)
  return compose(w, h, bg, shown.map((p, i) => ({ p, cx: P.x + P.text + 6 + cw * (i + 0.5), cy: P.y + P.h / 2 + 4, w: Math.min(cw - 14, 150), h: P.h - 50 })))
}
