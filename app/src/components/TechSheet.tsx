import { useEffect, useMemo, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { Link } from 'react-router-dom'
import { Download, Printer, X } from 'lucide-react'
import qrcode from 'qrcode-generator'
import { useAdmin } from '../store/admin'
import { describeItem, sheetItems, sheetMissing, sheetTitle, type SheetIcon, type SheetItem } from '../lib/techSheet'
import type { Product } from '../types'

/**
 * Ficha técnica imprimible. El fondo (Techi y logo) es /ficha/fondo-12x15.webp; encima se dibujan el
 * nombre, el QR y las características de cada producto, lo más grandes posible.
 * Se imprime a 12 × 15 cm, girada en horizontal, arriba o abajo a la derecha de una hoja carta.
 */
const FONT = "'Noto Sans', 'Segoe UI', Arial, sans-serif"
const NAVY = '#071d49'
const TEAL = '#12b5bd'
const EDGE = '5mm' // margen para que la impresora no corte el borde

export const SHEET_BG = '/ficha/fondo-12x15.webp'
const W = 1086
const H = 1357.5

// ===== Texto que se ajusta solo a su espacio =====
let ctx: CanvasRenderingContext2D | null = null
function width(text: string, size: number, weight: number, italic = false) {
  ctx ??= document.createElement('canvas').getContext('2d')
  if (!ctx) return text.length * size * 0.56
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`
  return ctx.measureText(text).width
}
function wrap(text: string, max: number, size: number, weight: number) {
  const out: string[] = []
  let cur = ''
  for (const w of text.split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w
    if (cur && width(next, size, weight) > max) { out.push(cur); cur = w } else cur = next
  }
  if (cur) out.push(cur)
  return out
}

/** Nombre del dato, el dato lo más grande que quepa y su detalle */
function CardText({ item, product, x, cy, maxW, maxH }: { item: SheetItem; product: Product; x: number; cy: number; maxW: number; maxH: number }) {
  const d = describeItem(item, product)
  const { label } = d
  // Pantalla: 15,6" en grande y la resolución en dos líneas
  const value = item.icon === 'screen' ? item.main : d.main
  const extra = d.sub.flatMap((s) => s.split(/\s*\((?=\d+ x \d+\))/).map((t) => t.replace(/^(\d+ x \d+)\)$/, '$1')))
  const LABEL = 27
  const labels = wrap(label.toUpperCase(), maxW, LABEL, 700)
  const layout = (size: number) => {
    // El texto secundario se achica por su cuenta: una palabra larga no reduce el dato principal
    let subSize = Math.min(38, Math.max(22, Math.round(size * 0.68)))
    while (subSize > 22 && extra.some((s) => s.split(/\s+/).some((w) => width(w, subSize, 600) > maxW))) subSize--
    const main = wrap(value, maxW, size, 800)
    const sub = extra.flatMap((s) => wrap(s, maxW, subSize, 600))
    const height = labels.length * LABEL * 1.25 + main.length * size * 1.1 + sub.length * subSize * 1.22
    return { size, subSize, main, sub, height, fits: height <= maxH && main.length <= 4 && main.every((l) => width(l, size, 800) <= maxW) }
  }
  // De todos los tamaños que caben, el más grande; partir en más líneas solo si se gana bastante
  const sizes = Array.from({ length: 25 }, (_, i) => 68 - i * 2).map(layout)
  const best = sizes.filter((o) => o.fits).sort((a, b) => b.size - b.main.length * 14 - (a.size - a.main.length * 14))[0] ?? sizes.at(-1)!
  let y = cy - best.height / 2
  return (
    <g fontFamily={FONT} fill={NAVY}>
      {labels.map((l, i) => { y += LABEL * 1.25; return <text key={`l${i}`} x={x} y={y - LABEL * 0.35} fontSize={LABEL} fontWeight={700} fill="#0094b3" letterSpacing="0.5">{l}</text> })}
      {best.main.map((l, i) => { y += best.size * 1.1; return <text key={`m${i}`} x={x} y={y - best.size * 0.24} fontSize={best.size} fontWeight={800}>{l}</text> })}
      {best.sub.map((l, i) => { y += best.subSize * 1.22; return <text key={`s${i}`} x={x} y={y - best.subSize * 0.3} fontSize={best.subSize} fontWeight={600}>{l}</text> })}
    </g>
  )
}

// ===== Iconos (caja de 160 × 150, centrada en 0,0) =====
function CpuBadge({ name }: { name: string }) {
  const n = name.toLowerCase()
  const ryzen = n.match(/ryzen\s*(?:ai\s*)?(\d)/)
  const core = n.match(/core\s*(ultra\s*\d|i\d|\d)/)
  const t = (props: React.SVGProps<SVGTextElement>) => <text fontFamily={FONT} fill="#fff" textAnchor="middle" {...props} />
  if (ryzen) {
    return (
      <g>
        <rect x="-80" y="-76" width="160" height="152" rx="10" fill="#43434a" />
        {t({ x: -44, y: -48, fontSize: 21, fontWeight: 700, children: 'AMD' })}
        <circle r="36" fill="none" stroke="#f26522" strokeWidth="11" strokeDasharray="178 48" transform="rotate(-70)" />
        {t({ y: 10, fontSize: 30, fontWeight: 600, letterSpacing: 4, children: 'RYZEN' })}
        <path d="M80 36 V66 Q80 76 70 76 H12 L52 36 Z" fill="#f26522" />
        {t({ x: 58, y: 70, fontSize: 36, fontWeight: 800, children: ryzen[1] })}
      </g>
    )
  }
  // "Octa-core" / "quad core" son de tablets y celulares, no de Intel
  if (/intel|core|celeron/.test(n.replace(/(octa|quad|hexa|dual)[- ]?core/g, ''))) {
    return (
      <g>
        <rect x="-76" y="-76" width="152" height="152" rx="12" fill="#0068b5" />
        <path d="M76 22 V64 Q76 76 64 76 H22 Z" fill="#00c7fd" />
        {t({ y: -28, fontSize: 32, fontWeight: 700, children: 'intel' })}
        {t({ y: 12, fontSize: 30, fontWeight: 400, children: core ? 'CORE' : n.includes('celeron') ? 'Celeron' : '' })}
        {core && t({ y: 56, fontSize: 34, fontWeight: 700, children: core[1].replace('ultra', 'Ultra') })}
      </g>
    )
  }
  return <Chip label="CPU" />
}
function Chip({ label }: { label: string }) {
  const pins = [-36, -18, 0, 18, 36]
  return (
    <g fill="none" stroke={NAVY} strokeWidth="6" strokeLinecap="round">
      <rect x="-50" y="-50" width="100" height="100" rx="12" fill="#f3f7ff" />
      {pins.map((p) => <path key={p} d={`M${p} -50 V-62 M${p} 50 V62 M-50 ${p} H-62 M50 ${p} H62`} />)}
      <text y="12" textAnchor="middle" stroke="none" fill={NAVY} fontFamily={FONT} fontSize="34" fontWeight="600">{label}</text>
    </g>
  )
}
function Icon({ item }: { item: SheetItem }) {
  const line = { fill: 'none', stroke: NAVY, strokeWidth: 6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const icons: Record<SheetIcon, React.ReactNode> = {
    cpu: <CpuBadge name={item.main} />,
    gpu: <Chip label="GPU" />,
    cores: (
      <g>
        <Chip label="" />
        {[-20, 20].flatMap((x) => [-20, 20].map((y) => <rect key={`${x}${y}`} x={x - 15} y={y - 15} width="30" height="30" rx="5" fill={TEAL} stroke={NAVY} strokeWidth="4" />))}
      </g>
    ),
    ram: (
      <g>
        <path d="M-76 -32 H76 V-10 Q66 -6 66 2 Q66 10 76 12 V32 H-76 V12 Q-66 10 -66 2 Q-66 -6 -76 -10 Z" fill={TEAL} stroke={NAVY} strokeWidth="5" strokeLinejoin="round" />
        {[-58, -27, 5, 36].map((x) => <rect key={x} x={x} y="-20" width="22" height="26" fill="#3fd6d6" stroke={NAVY} strokeWidth="4" />)}
        <path d="M-60 24 H60" stroke="#fff" strokeWidth="10" strokeDasharray="7 5" />
      </g>
    ),
    storage: (
      <g {...line}>
        <rect x="-53" y="-60" width="106" height="120" rx="12" fill="#f3f7ff" />
        <path d="M-53 -38 H53 M-53 40 H53" />
        {[[-38, -49], [38, -49], [-38, 50], [38, 50]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" />)}
        <text y="14" textAnchor="middle" stroke="none" fill={NAVY} fontFamily={FONT} fontSize="34" fontWeight="600">{/hdd/i.test(item.main + item.sub.join()) ? 'HDD' : /ssd|nvme/i.test(item.main + item.sub.join()) ? 'SSD' : 'GB'}</text>
      </g>
    ),
    screen: (
      <g>
        <rect x="-62" y="-56" width="124" height="86" rx="8" fill="#e8f0ff" stroke={NAVY} strokeWidth="6" />
        <path d="M-72 36 H72 L80 50 Q80 56 72 56 H-72 Q-80 56 -80 50 Z" fill={NAVY} />
        <rect x="-17" y="44" width="34" height="5" rx="2" fill="#fff" />
      </g>
    ),
    os: /windows/i.test(item.main)
      ? <path d="M-54 -38 L-5 -45 V-3 H-54 Z M3 -46 L54 -54 V-3 H3 Z M-54 5 H-5 V47 L-54 40 Z M3 5 H54 V55 L3 48 Z" fill="#0f7be8" />
      : <g {...line}><rect x="-60" y="-48" width="120" height="96" rx="12" fill="#f3f7ff" /><path d="M-60 -22 H60 M-42 -35 H-42 M-28 -35 H-28" /><path d="M-26 -2 L-8 14 L-26 30 M2 30 H28" /></g>,
    battery: <g {...line}><rect x="-62" y="-32" width="112" height="64" rx="12" /><path d="M62 -12 V12" /><rect x="-48" y="-18" width="66" height="36" rx="5" fill={TEAL} stroke="none" /></g>,
    weight: <g {...line}><path d="M-44 -22 H44 L60 54 H-60 Z" fill="#f3f7ff" /><circle cy="-38" r="15" /><path d="M-22 20 H22" stroke={TEAL} /></g>,
    link: <g {...line}><path d="M-52 -14 Q0 -60 52 -14 M-32 8 Q0 -20 32 8" /><circle cy="34" r="9" fill={TEAL} stroke={TEAL} /></g>,
    camera: <g {...line}><rect x="-60" y="-32" width="120" height="82" rx="14" fill="#f3f7ff" /><path d="M-24 -32 L-12 -50 H12 L24 -32" /><circle cy="8" r="24" /><circle cy="8" r="9" fill={TEAL} stroke="none" /></g>,
    printer: <g {...line}><path d="M-34 -20 V-56 H34 V-20" /><rect x="-62" y="-20" width="124" height="52" rx="12" fill="#f3f7ff" /><rect x="-34" y="12" width="68" height="44" fill="#fff" /><circle cx="42" cy="-2" r="4" fill={TEAL} stroke={TEAL} /></g>,
    speed: <g {...line}><path d="M-56 34 A58 58 0 1 1 56 34" /><path d="M0 18 L26 -20" stroke={TEAL} strokeWidth="8" /><circle cy="18" r="7" fill={NAVY} /></g>,
    light: <g {...line}><circle r="24" fill="#3fd6d6" /><path d="M0 -42 V-58 M0 42 V58 M-42 0 H-58 M42 0 H58 M-30 -30 L-41 -41 M30 -30 L41 -41 M-30 30 L-41 41 M30 30 L41 41" /></g>,
    audio: <g {...line}><path d="M-50 18 V-2 A50 50 0 0 1 50 -2 V18" /><rect x="-60" y="10" width="26" height="46" rx="10" fill={TEAL} /><rect x="34" y="10" width="26" height="46" rx="10" fill={TEAL} /></g>,
    power: <g {...line}><path d="M8 -58 L-34 8 H-2 L-10 58 L34 -10 H2 Z" fill="#3fd6d6" /></g>,
    check: <g {...line}><circle r="54" fill="#f3f7ff" /><path d="M-24 2 L-7 20 L27 -18" stroke={TEAL} strokeWidth="11" /></g>,
  }
  return <>{icons[item.icon]}</>
}

function Title({ left, right }: { left: string; right: string }) {
  const max = 900
  let size = 92
  const rightSize = () => Math.round(size * 0.62)
  const total = () => width(left, size, 800, true) + (right ? 84 + width(right, rightSize(), 400, true) : 0)
  while (size > 30 && total() > max) size -= 2
  const x = W / 2 - total() / 2
  const bar = x + width(left, size, 800, true) + 42
  return (
    <g fontFamily={FONT} fill="#fff" fontStyle="italic">
      <text x={x} y={407 + size * 0.36} fontSize={size} fontWeight={800}>{left}</text>
      {right && (
        <>
          <path d={`M${bar + 2} 362 L${bar - 2} 450`} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
          <text x={bar + 42} y={407 + rightSize() * 0.38} fontSize={rightSize()}>{right}</text>
        </>
      )}
    </g>
  )
}

export function SheetArt({ product, selections, className }: { product: Product; selections?: Record<string, string>; className?: string }) {
  const items = useMemo(() => sheetItems(product, selections), [product, selections])
  const { left, right } = sheetTitle(product)
  const qr = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(`${window.location.origin}/producto/${product.slug}`)
    q.make()
    const n = q.getModuleCount()
    let d = ''
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
    return { n, d }
  }, [product.slug])

  const rows = Math.max(1, Math.ceil(items.length / 2))
  const top = 504
  const gap = 18
  const h = (1322 - top - gap * (rows - 1)) / rows

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={`Ficha técnica de ${product.name}`}>
      <image href={SHEET_BG} width={W} height={H} preserveAspectRatio="none" />
      <Title left={left} right={right} />
      <rect x="866" y="122" width="163" height="162" rx="14" fill="#fff" />
      <g transform={`translate(877 133) scale(${140 / qr.n})`}><path d={qr.d} fill="#000" shapeRendering="crispEdges" /></g>
      {items.map((item, i) => {
        const wide = i === items.length - 1 && items.length % 2 === 1
        const col = i % 2
        const x = col ? 552 : 34
        const w = wide ? 1018 : 500
        const y = top + Math.floor(i / 2) * (h + gap)
        const cy = y + h / 2
        const scale = Math.min(1.04, (h - 16) / 160)
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} rx="32" fill="#fff" stroke="#bfe3ef" strokeWidth="3" />
            <g transform={`translate(${x + 98} ${cy}) scale(${scale})`}><Icon item={item} /></g>
            <CardText item={item} product={product} x={x + 196} cy={cy} maxW={w - 196 - 14} maxH={h - 24} />
          </g>
        )
      })}
    </svg>
  )
}

/** Espera la tipografía y el fondo: las medidas del texto dependen de ellos (máximo 4 s) */
export function sheetAssets() {
  const img = new Image()
  img.src = SHEET_BG
  const fonts = ['400 30px', '600 30px', '700 30px', '800 30px', 'italic 400 30px', 'italic 800 30px'].map((f) => document.fonts.load(`${f} 'Noto Sans'`))
  return Promise.race([Promise.allSettled([...fonts, img.decode()]), new Promise((r) => setTimeout(r, 4000))])
}

/** Los clientes no imprimen la ficha: tampoco sale con Ctrl + P */
const NO_PRINT_CSS = '@media print { .sheet-dialog { display: none !important; } }'

const PRINT_CSS = `
@page { size: letter portrait; margin: 0; }
.sheet-print { display: none; }
@media print {
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; height: auto !important; overflow: hidden !important; }
  body > *:not(.sheet-print) { display: none !important; }
  .sheet-print { display: block !important; position: relative; width: 215.9mm; height: 279mm; overflow: hidden; }
  .sheet-print > div { position: absolute; right: ${EDGE}; width: 150mm; height: 120mm; overflow: hidden; }
  .sheet-print > .arriba { top: ${EDGE}; }
  .sheet-print > .abajo { bottom: ${EDGE}; }
  /* Girada a la izquierda: la cabecera queda del lado izquierdo */
  .sheet-print svg { position: absolute; top: 0; left: 0; width: 120mm; height: 150mm; transform-origin: 0 0; transform: translateY(120mm) rotate(-90deg); print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}`

type Corner = 'arriba' | 'abajo'

/** Ventana con la ficha. Imprimir y descargar, solo para el personal de la tienda */
export default function TechSheetDialog({ product, selections, onClose }: { product: Product; selections?: Record<string, string>; onClose: () => void }) {
  // Las medidas del texto dependen de la tipografía: se dibuja cuando terminó de cargar
  const [ready, setReady] = useState(false)
  const [corner, setCorner] = useState<Corner>('abajo')
  const [choosing, setChoosing] = useState(false)
  const print = (c: Corner) => {
    flushSync(() => { setCorner(c); setChoosing(false) })
    window.print()
  }
  useEffect(() => {
    let alive = true
    void sheetAssets().then(() => { if (alive) setReady(true) })
    return () => { alive = false }
  }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const admin = useAdmin((s) => !!s.token)
  const [busy, setBusy] = useState(false)
  const [fail, setFail] = useState(false)
  const download = async () => {
    setBusy(true)
    setFail(false)
    try {
      const { downloadSheets } = await import('../lib/sheetPdf')
      await downloadSheets([product], 'ficha', undefined, selections)
    } catch {
      setFail(true)
    } finally {
      setBusy(false)
    }
  }
  const missing = admin ? sheetMissing(product, selections) : []
  const local = admin && /^(localhost|127\.|192\.168\.|10\.)/.test(window.location.hostname)

  return createPortal(
    <>
      <style>{admin ? PRINT_CSS : NO_PRINT_CSS}</style>
      {admin && ready && <div className="sheet-print"><div className={corner}><SheetArt product={product} selections={selections} /></div></div>}
      <div className="sheet-dialog fixed inset-0 z-[60] grid place-items-center bg-ink/60 p-3 backdrop-blur-sm" onClick={onClose}>
        <div role="dialog" aria-modal="true" aria-label={`Ficha técnica de ${product.name}`} onClick={(e) => e.stopPropagation()} className="flex max-h-[96dvh] w-full max-w-lg flex-col gap-3 rounded-3xl bg-white p-4 shadow-lift">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-lg font-bold">Ficha técnica</p>
            <button type="button" onClick={onClose} aria-label="Cerrar ficha" className="rounded-full p-1.5 hover:bg-paper"><X size={20} /></button>
          </div>
          <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto">
            {ready
              ? <SheetArt product={product} selections={selections} className="mx-auto h-auto max-h-[calc(96dvh-14rem)] w-auto max-w-full rounded-xl shadow-soft" />
              : <div className="aspect-[4/5] h-[60dvh] max-w-full animate-pulse rounded-xl bg-line" />}
          </div>
          {admin && (choosing ? (
            <div className="grid grid-cols-2 gap-3" role="group" aria-label="Dónde imprimir la ficha">
              {(['arriba', 'abajo'] as const).map((c) => (
                <button key={c} type="button" onClick={() => print(c)} className="flex items-center gap-3 rounded-2xl border-2 border-line p-3 text-left text-sm font-semibold transition hover:border-brand hover:bg-brand-soft">
                  {/* Hoja carta en miniatura */}
                  <svg viewBox="0 0 216 279" className="h-16 w-auto shrink-0" aria-hidden>
                    <rect x="3" y="3" width="210" height="273" rx="6" fill="#fff" stroke={NAVY} strokeWidth="5" />
                    <g transform={`translate(59 ${c === 'arriba' ? 9 : 150})`}><rect width="150" height="120" fill={TEAL} /><rect width="44" height="120" fill={NAVY} /></g>
                  </svg>
                  <span>Horizontal<br />{c} a la derecha</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" disabled={!ready} onClick={() => setChoosing(true)} className="btn-brand py-3.5"><Printer size={18} />Imprimir</button>
              <button type="button" disabled={!ready || busy} onClick={download} className="btn-ghost py-3.5"><Download size={18} />{busy ? 'Creando…' : 'Descargar PDF'}</button>
            </div>
          ))}
          {admin && <p className="text-center text-xs text-ink-soft">12 × 15 cm. Hoja carta vertical, escala 100 % y color.</p>}
          {fail && <p role="alert" className="text-center text-xs font-semibold text-hot">No se pudo crear el PDF. Intenta de nuevo.</p>}
          {missing.length > 0 && (
            <p className="rounded-xl bg-sun/20 p-2.5 text-center text-xs font-semibold">
              Solo tú ves esto. Faltan datos: {missing.join(', ')}. <Link to={`/admin/productos/${product.id}`} className="text-brand-dark underline">Completar en el panel</Link>
            </p>
          )}
          {local && <p className="text-center text-xs font-semibold text-hot">El QR todavía apunta a esta PC. Para entregar la ficha a clientes, imprímela desde la página publicada.</p>}
        </div>
      </div>
    </>,
    document.body,
  )
}
