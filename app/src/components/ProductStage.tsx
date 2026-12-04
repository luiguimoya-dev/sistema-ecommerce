import { useId, useMemo, type CSSProperties, type ReactNode } from 'react'
import type { Product } from '../types'

/**
 * Escenario tecnológico (fondo azul oscuro) para las fotos de productos, solo con la paleta de la marca:
 * #0B2D5B · #0094B3 · #00D1C1 · #A7E4F5 · #F5FAFF (y tonos más oscuros del azul marino).
 *
 * Hay tres composiciones inspiradas en fondos de circuitos y hologramas:
 *  - "circuitos": pistas que suben con nodos de luz, flechas y columnas de puntos.
 *  - "diagonal": pistas en diagonal desde las esquinas y partículas.
 *  - "holograma": paneles flotantes a los lados conectados a la plataforma.
 * Todas llevan un foco de luz detrás del producto y una plataforma de anillos de luz debajo.
 *
 * La composición y los colores dependen de las características del producto (estrategia de marketing):
 *  gaming → circuitos con turquesa intenso (energía); diseño → diagonal con celeste (creatividad);
 *  oficina/empresa → holograma azul petróleo (confianza); estudio → diagonal turquesa (frescura);
 *  hogar → circuitos celestes (calidez); oferta → pulso más rápido (urgencia); premium → destellos blancos.
 */
type Layout = 'circuitos' | 'diagonal' | 'holograma'
type Theme = { layout: Layout; colors: [string, string]; mood: string }

const NAVY = '#0b2d5b'
const TEAL = '#0094b3'
const CYAN = '#00d1c1'
const SKY = '#a7e4f5'
const WHITE = '#f5faff'

const BY_USE: Record<string, Theme> = {
  gaming: { layout: 'circuitos', colors: [CYAN, TEAL], mood: 'Energía' },
  diseno: { layout: 'diagonal', colors: [SKY, CYAN], mood: 'Creatividad' },
  empresa: { layout: 'holograma', colors: [TEAL, SKY], mood: 'Confianza' },
  oficina: { layout: 'holograma', colors: [TEAL, CYAN], mood: 'Productividad' },
  estudio: { layout: 'diagonal', colors: [CYAN, SKY], mood: 'Frescura' },
  hogar: { layout: 'circuitos', colors: [SKY, TEAL], mood: 'Calidez' },
}
const BY_CATEGORY: Record<string, Theme> = {
  tablets: { layout: 'diagonal', colors: [CYAN, SKY], mood: 'Ligereza' },
  projectors: { layout: 'holograma', colors: [SKY, CYAN], mood: 'Impacto' },
  printers: { layout: 'holograma', colors: [TEAL, SKY], mood: 'Eficiencia' },
  accessories: { layout: 'circuitos', colors: [CYAN, SKY], mood: 'Estilo' },
}
const USE_PRIORITY = ['gaming', 'diseno', 'empresa', 'oficina', 'estudio', 'hogar']
const LAYOUTS: Layout[] = ['circuitos', 'diagonal', 'holograma']

export function productTheme(p: Pick<Product, 'id' | 'useCases' | 'category' | 'badges' | 'price'>) {
  const use = USE_PRIORITY.find((u) => p.useCases?.includes(u as never))
  const theme: Theme = (use && BY_USE[use]) || BY_CATEGORY[p.category] || { layout: LAYOUTS[hash(p.id) % 3], colors: [TEAL, CYAN], mood: 'Tecnología' }
  const sale = !!p.badges?.includes('Oferta')
  const premium = !!p.badges?.includes('Elección del experto') || p.price >= 10000
  return { ...theme, sale, premium }
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
/** Números pseudoaleatorios estables por producto (mismo dibujo en cada visita) */
function seeded(seed: number) {
  let a = seed || 1
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function ProductStage({ product, className, children }: { product: Product; className?: string; children: ReactNode }) {
  const uid = useId().replace(/:/g, '')
  const theme = productTheme(product)
  const [c1, c2] = theme.colors
  const art = useMemo(() => buildArt(theme.layout, hash(product.id)), [theme.layout, product.id])
  const speed = theme.sale ? 0.55 : 1 // oferta: todo pulsa más rápido (urgencia)
  const vars = { '--stage-speed': speed } as CSSProperties

  return (
    <div className={`tech-stage relative aspect-square w-full overflow-hidden ${className ?? ''}`} style={vars} data-mood={theme.mood} data-layout={theme.layout}>
      <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`bg-${uid}`} cx="0.5" cy="0.4" r="0.78">
            <stop offset="0" stopColor="#12508a" />
            <stop offset="0.5" stopColor={NAVY} />
            <stop offset="1" stopColor="#051631" />
          </radialGradient>
          {[c1, c2, theme.premium ? WHITE : c1].map((c, i) => (
            <radialGradient key={i} id={`spot${i}-${uid}`} cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={c} stopOpacity="0.55" />
              <stop offset="0.45" stopColor={c} stopOpacity="0.18" />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          ))}
          <radialGradient id={`core-${uid}`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={WHITE} stopOpacity="0.95" />
            <stop offset="0.35" stopColor={CYAN} stopOpacity="0.7" />
            <stop offset="1" stopColor={CYAN} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`beam-${uid}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={CYAN} stopOpacity="0.3" />
            <stop offset="1" stopColor={CYAN} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`band-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={TEAL} stopOpacity="0" />
            <stop offset="0.5" stopColor={TEAL} stopOpacity="0.22" />
            <stop offset="1" stopColor={TEAL} stopOpacity="0" />
          </linearGradient>
          <filter id={`soft-${uid}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
          <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.2" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        <rect width="400" height="400" fill={`url(#bg-${uid})`} />

        {/* Composición (circuitos / diagonal / holograma) */}
        <g filter={`url(#glow-${uid})`}>
          {art.bands.map((b, i) => <rect key={i} x="-100" y={b.y} width="600" height={b.h} fill={`url(#band-${uid})`} transform={`rotate(${b.angle} 200 200)`} />)}
          {art.panels.map((p, i) => (
            <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="5" fill={TEAL} fillOpacity={p.fill} stroke={i % 3 ? TEAL : SKY} strokeOpacity="0.35" strokeWidth="1" />
          ))}
          {art.traces.map((d, i) => <path key={i} d={d} fill="none" stroke={i % 3 === 0 ? CYAN : TEAL} strokeOpacity={i % 3 === 0 ? 0.45 : 0.3} strokeWidth="1.3" strokeLinejoin="round" />)}
          {art.nodes.map((n, i) => (
            n.ring
              ? <circle key={i} cx={n.x} cy={n.y} r={n.r} fill="none" stroke={CYAN} strokeWidth="1.6" className="stage-pulse" style={{ animationDelay: `${-n.delay}s` }} />
              : <circle key={i} cx={n.x} cy={n.y} r={n.r} fill={i % 3 ? CYAN : SKY} className="stage-pulse" style={{ animationDelay: `${-n.delay}s` }} />
          ))}
          {art.chevrons.map((c, i) => (
            <g key={i} transform={`translate(${c.x} ${c.y})`} stroke={CYAN} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.8">
              {[0, 6, 12].map((dy) => <path key={dy} d={`M-5 ${dy + 4} L0 ${dy} L5 ${dy + 4}`} />)}
            </g>
          ))}
          {art.dots.map((c, i) => (
            <g key={i} fill={CYAN} opacity="0.75">
              {Array.from({ length: c.n }).map((_, k) => <rect key={k} x={c.x - 1.5} y={c.y + k * 6} width="3" height="3" rx="0.6" />)}
            </g>
          ))}
        </g>

        {/* Foco de luz detrás del producto: alterna entre los colores del tema */}
        {[0, 1, 2].map((i) => (
          <ellipse key={i} cx="200" cy="200" rx="175" ry="150" fill={`url(#spot${i}-${uid})`} className="stage-spot" style={{ animationDelay: `${-i * 4 * speed}s` }} />
        ))}

        {/* Partículas */}
        {art.particles.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={i % 2 ? SKY : CYAN} className="stage-twinkle" style={{ animationDelay: `${-p.delay}s` }} />
        ))}

        {/* Haces de luz y plataforma holográfica */}
        <path d="M140 362 L176 220 L224 220 L260 362 Z" fill={`url(#beam-${uid})`} filter={`url(#soft-${uid})`} />
        <g transform="translate(200 362)">
          <ellipse rx="130" ry="20" fill="none" stroke={CYAN} strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="14 9" className="stage-spin" />
          <ellipse rx="62" ry="10" fill={CYAN} fillOpacity="0.12" stroke={CYAN} strokeOpacity="0.9" strokeWidth="1.6" filter={`url(#glow-${uid})`} />
          <ellipse rx="44" ry="7" fill={`url(#core-${uid})`} className="stage-core" />
        </g>
      </svg>
      {children}
    </div>
  )
}

type Art = {
  traces: string[]
  nodes: { x: number; y: number; r: number; ring: boolean; delay: number }[]
  chevrons: { x: number; y: number }[]
  dots: { x: number; y: number; n: number }[]
  panels: { x: number; y: number; w: number; h: number; fill: number }[]
  bands: { y: number; h: number; angle: number }[]
  particles: { x: number; y: number; r: number; delay: number }[]
}

/** Dibuja la composición con números estables por producto. El centro (zona del producto) queda libre. */
function buildArt(layout: Layout, seed: number): Art {
  const rnd = seeded(seed)
  const art: Art = { traces: [], nodes: [], chevrons: [], dots: [], panels: [], bands: [], particles: [] }
  const node = (x: number, y: number) => art.nodes.push({ x, y, r: 2.4 + rnd() * 2.4, ring: rnd() < 0.35, delay: rnd() * 3 })

  if (layout === 'circuitos') {
    // Pistas que suben desde abajo (izquierda y derecha) con un quiebre en diagonal
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const x0 = side < 0 ? 16 + i * 30 : 384 - i * 30
        const y1 = 250 + rnd() * 90
        const jog = (rnd() < 0.5 ? -1 : 1) * (10 + rnd() * 10)
        const y2 = 40 + rnd() * 150
        art.traces.push(`M${x0} 410 V${y1} L${x0 + jog} ${y1 - Math.abs(jog)} V${y2}`)
        node(x0 + jog, y2)
      }
    }
  }

  if (layout === 'diagonal') {
    art.bands.push({ y: 20, h: 70, angle: -38 }, { y: 320, h: 60, angle: -38 })
    // Pistas en diagonal desde la esquina superior izquierda y la inferior derecha
    for (const corner of [0, 1]) {
      for (let i = 0; i < 3; i++) {
        const t = i * 22 + rnd() * 8
        const len = 50 + rnd() * 70
        const step = 14 + rnd() * 12
        const [sx, sy] = corner === 0 ? [-10, t + 10] : [410, 390 - t]
        const dir = corner === 0 ? 1 : -1
        const ex = sx + dir * len
        const ey = sy - dir * len
        const fx = ex + dir * step
        art.traces.push(`M${sx} ${sy} L${ex} ${ey} H${fx}`)
        node(fx + dir * 3, ey)
      }
    }
  }

  if (layout === 'holograma') {
    // Paneles flotantes a los lados, conectados a la plataforma
    for (const side of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const w = 30 + rnd() * 22
        const h = 18 + rnd() * 26
        const x = side < 0 ? 8 + rnd() * 30 : 392 - w - rnd() * 30
        const y = 50 + i * 120 + rnd() * 20
        art.panels.push({ x, y, w, h, fill: rnd() < 0.5 ? 0.22 : 0.06 })
      }
      for (let i = 0; i < 2; i++) {
        const x = 200 + side * (150 + i * 16)
        art.traces.push(`M${x} 360 V${230 - i * 20}`)
        node(x, 230 - i * 20)
      }
    }
  }

  // Partículas (más arriba y a los costados)
  for (let i = 0; i < 14; i++) {
    const x = rnd() * 400
    const y = rnd() * 320
    if (x > 70 && x < 330 && y > 50 && y < 340) continue // nada detrás del producto
    art.particles.push({ x, y, r: 0.6 + rnd() * 1.6, delay: rnd() * 4 })
  }
  return art
}
