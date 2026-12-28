import type { AccessoryShape, CategoryId } from '../types'
import { cx } from '../lib/format'

/**
 * Render ilustrado del producto (SVG). Sirve mientras no tengas fotos reales:
 * cuando un producto tenga `images`, ProductImage muestra la foto en su lugar.
 */
interface Props {
  category: CategoryId
  colors: string[]
  className?: string
  backdrop?: boolean
  variant?: number
  shape?: AccessoryShape
}

const BACKDROPS: Record<string, [string, string]> = {
  laptops: ['#e2f5fc', '#a7e4f5'],
  desktops: ['#d8f8f5', '#7fe6dd'],
  'all-in-one': ['#e6eefa', '#b5cdea'],
  printers: ['#e0f1f6', '#8fd0e2'],
  tablets: ['#dcf7f5', '#8ee9e0'],
  projectors: ['#e4f0fb', '#a7e4f5'],
  accessories: ['#dcf7fb', '#94e0ec'],
}

export function ProductVisual({ category: rawCategory, colors, className, backdrop = true, variant = 0, shape }: Props) {
  // Categorías nuevas creadas desde el panel usan la ilustración de laptop hasta tener fotos
  const category = rawCategory in BACKDROPS ? rawCategory : 'laptops'
  const [body = '#2b2f3a', accent = '#0094b3'] = colors
  const [b1, b2] = BACKDROPS[category]
  const id = `${category}-${body.slice(1)}-${variant}`
  const rot = [0, -6, 6][variant % 3]
  return (
    <div className={cx('relative aspect-square w-full overflow-hidden', className)} style={backdrop ? { background: `radial-gradient(120% 90% at 30% 20%, ${b1}, ${b2})` } : undefined}>
      {backdrop && <div className="absolute -right-10 -bottom-10 h-2/3 w-2/3 rounded-full opacity-50 blur-2xl" style={{ background: accent }} />}
      <svg viewBox="0 0 400 400" className="relative h-full w-full drop-shadow-[0_30px_30px_rgba(11,45,91,0.25)]" style={{ transform: `rotate(${rot}deg)` }} aria-hidden>
        <defs>
          <linearGradient id={`g-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={body} stopOpacity="0.85" />
            <stop offset="1" stopColor={body} />
          </linearGradient>
          <linearGradient id={`s-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1b1e2e" />
            <stop offset="0.55" stopColor={accent} stopOpacity="0.9" />
            <stop offset="1" stopColor="#0f1222" />
          </linearGradient>
        </defs>
        {category === 'laptops' && (
          <g>
            <rect x="85" y="95" width="230" height="150" rx="12" fill={`url(#g-${id})`} />
            <rect x="96" y="106" width="208" height="128" rx="5" fill={`url(#s-${id})`} />
            <path d="M60 252 h280 l-14 22 a8 8 0 0 1 -7 4 h-238 a8 8 0 0 1 -7 -4z" fill={`url(#g-${id})`} />
            <rect x="175" y="252" width="50" height="6" rx="3" fill="#000" opacity=".15" />
            <circle cx="200" cy="101" r="2" fill="#000" opacity=".4" />
            <path d="M110 120 l60 0" stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
          </g>
        )}
        {category === 'desktops' && (
          <g>
            <rect x="60" y="90" width="200" height="130" rx="10" fill={`url(#g-${id})`} />
            <rect x="69" y="99" width="182" height="112" rx="4" fill={`url(#s-${id})`} />
            <rect x="145" y="220" width="30" height="34" fill={body} />
            <rect x="115" y="252" width="90" height="10" rx="5" fill={body} />
            <rect x="275" y="110" width="78" height="170" rx="10" fill={`url(#g-${id})`} />
            <rect x="285" y="122" width="58" height="80" rx="6" fill={accent} opacity=".85" />
            <circle cx="314" cy="250" r="8" fill="none" stroke={accent} strokeWidth="3" />
            <rect x="95" y="290" width="150" height="16" rx="5" fill={body} opacity=".9" />
          </g>
        )}
        {category === 'all-in-one' && (
          <g>
            <rect x="65" y="80" width="270" height="180" rx="14" fill={`url(#g-${id})`} />
            <rect x="75" y="90" width="250" height="148" rx="6" fill={`url(#s-${id})`} />
            <rect x="75" y="238" width="250" height="16" fill={body} opacity=".6" />
            <path d="M180 260 h40 l14 50 h-68z" fill={body} />
            <rect x="140" y="308" width="120" height="10" rx="5" fill={body} />
            <rect x="196" y="72" width="8" height="10" rx="3" fill="#1b1e2e" />
          </g>
        )}
        {category === 'tablets' && (
          <g>
            <rect x="118" y="62" width="164" height="252" rx="22" fill={`url(#g-${id})`} />
            <rect x="130" y="80" width="140" height="214" rx="10" fill={`url(#s-${id})`} />
            <circle cx="200" cy="71" r="3" fill="#000" opacity=".45" />
            <path d="M145 104 l50 0" stroke="#fff" strokeOpacity=".35" strokeWidth="6" strokeLinecap="round" />
            <rect x="145" y="210" width="50" height="50" rx="10" fill="#fff" opacity=".16" />
            <rect x="205" y="210" width="50" height="50" rx="10" fill="#fff" opacity=".1" />
            <path d="M300 120 l14 -6 l-6 190 l-6 12 l-6 -12z" fill={accent} />
            <rect x="302" y="104" width="10" height="16" rx="3" fill={body} />
          </g>
        )}
        {category === 'projectors' && (
          <g>
            <path d="M262 186 L392 120 L392 300 L262 232 Z" fill={accent} opacity=".22" />
            <path d="M262 196 L360 158 L360 262 L262 224 Z" fill={accent} opacity=".2" />
            <rect x="40" y="170" width="250" height="110" rx="22" fill={`url(#g-${id})`} />
            <rect x="40" y="170" width="250" height="26" rx="13" fill="#fff" opacity=".18" />
            <circle cx="232" cy="226" r="38" fill="#0b2d5b" />
            <circle cx="232" cy="226" r="28" fill={`url(#s-${id})`} />
            <circle cx="222" cy="216" r="8" fill="#fff" opacity=".55" />
            {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={64 + i * 18} y="210" width="8" height="44" rx="4" fill="#000" opacity=".14" />)}
            <circle cx="160" cy="196" r="6" fill={accent} />
            <rect x="70" y="280" width="26" height="12" rx="4" fill={body} />
            <rect x="234" y="280" width="26" height="12" rx="4" fill={body} />
          </g>
        )}
        {category === 'printers' && (
          <g>
            <rect x="120" y="70" width="160" height="70" rx="4" fill="#ffffff" />
            <rect x="70" y="130" width="260" height="120" rx="18" fill={`url(#g-${id})`} />
            <rect x="70" y="130" width="260" height="30" rx="14" fill="#000" opacity=".08" />
            <rect x="110" y="230" width="180" height="70" rx="4" fill="#ffffff" />
            <rect x="130" y="250" width="110" height="6" rx="3" fill={accent} />
            <rect x="130" y="266" width="80" height="6" rx="3" fill="#cfd3dc" />
            <circle cx="290" cy="160" r="7" fill={accent} />
            <rect x="85" y="175" width="40" height="40" rx="6" fill={accent} opacity=".7" />
          </g>
        )}
        {category === 'accessories' && shape === 'mouse' && (
          <g>
            <path d="M200 80 c70 0 95 60 95 130 v40 c0 60 -45 90 -95 90 s-95 -30 -95 -90 v-40 c0 -70 25 -130 95 -130z" fill={`url(#g-${id})`} />
            <path d="M200 80 v95" stroke="#000" strokeOpacity=".2" strokeWidth="3" />
            <rect x="191" y="110" width="18" height="40" rx="9" fill={accent} />
            <path d="M120 230 h160" stroke="#fff" strokeOpacity=".15" strokeWidth="4" />
            <path d="M130 120 c10 -20 30 -30 50 -32" stroke="#fff" strokeOpacity=".4" strokeWidth="6" fill="none" strokeLinecap="round" />
          </g>
        )}
        {category === 'accessories' && shape === 'keyboard' && (
          <g>
            <rect x="30" y="140" width="290" height="110" rx="16" fill={`url(#g-${id})`} />
            {Array.from({ length: 36 }).map((_, i) => (
              <rect key={i} x={44 + (i % 12) * 22.5} y={154 + Math.floor(i / 12) * 24} width="18" height="18" rx="4" fill={i === 15 ? accent : '#000'} opacity={i === 15 ? 0.9 : 0.12} />
            ))}
            <rect x="100" y="226" width="150" height="14" rx="5" fill="#000" opacity=".12" />
            <path d="M335 190 c0 -30 50 -30 50 0 v55 c0 30 -50 30 -50 0z" fill={`url(#g-${id})`} />
            <rect x="356" y="182" width="8" height="22" rx="4" fill={accent} />
          </g>
        )}
        {category === 'accessories' && shape === 'monitor' && (
          <g>
            <path d="M45 95 q155 -25 310 0 v155 q-155 -25 -310 0z" fill={`url(#g-${id})`} />
            <path d="M55 104 q145 -22 290 0 v137 q-145 -22 -290 0z" fill={`url(#s-${id})`} />
            <path d="M180 238 h40 l10 60 h-60z" fill={body} />
            <ellipse cx="200" cy="305" rx="70" ry="10" fill={body} />
          </g>
        )}
        {category === 'accessories' && shape === 'case' && (
          <g>
            <rect x="140" y="322" width="28" height="12" rx="4" fill={body} />
            <rect x="232" y="322" width="28" height="12" rx="4" fill={body} />
            <rect x="118" y="56" width="164" height="270" rx="16" fill={`url(#g-${id})`} />
            <rect x="132" y="84" width="136" height="226" rx="10" fill={`url(#s-${id})`} />
            {[126, 197, 268].map((y) => (
              <g key={y}>
                <circle cx="200" cy={y} r="29" fill="#0b2d5b" opacity=".55" />
                <circle cx="200" cy={y} r="29" fill="none" stroke="#a7e4f5" strokeWidth="5" />
                <path d={`M200 ${y - 20} v40 M180 ${y} h40`} stroke="#a7e4f5" strokeOpacity=".6" strokeWidth="6" strokeLinecap="round" />
              </g>
            ))}
            <circle cx="142" cy="70" r="5" fill={accent} />
            <rect x="156" y="67" width="26" height="6" rx="3" fill="#fff" opacity=".35" />
          </g>
        )}
        {category === 'accessories' && shape === 'bag' && (
          <g>
            <path d="M150 95 a50 50 0 0 1 100 0" fill="none" stroke={body} strokeWidth="14" />
            <rect x="105" y="90" width="190" height="230" rx="48" fill={`url(#g-${id})`} />
            <rect x="130" y="200" width="140" height="90" rx="24" fill="#000" opacity=".15" />
            <rect x="150" y="215" width="100" height="8" rx="4" fill={accent} />
            <rect x="185" y="130" width="30" height="40" rx="8" fill={accent} opacity=".8" />
          </g>
        )}
        {category === 'accessories' && (!shape || shape === 'headset') && (
          <g>
            <rect x="40" y="200" width="250" height="90" rx="14" fill={`url(#g-${id})`} />
            {Array.from({ length: 24 }).map((_, i) => (
              <rect key={i} x={54 + (i % 8) * 28} y={214 + Math.floor(i / 8) * 22} width="22" height="16" rx="4" fill="#fff" opacity=".22" />
            ))}
            <path d="M300 150 c0 -40 70 -40 70 0 v80 c0 40 -70 40 -70 0z" fill={`url(#g-${id})`} />
            <line x1="335" y1="125" x2="335" y2="165" stroke={accent} strokeWidth="4" strokeLinecap="round" />
            <path d="M110 160 a90 90 0 0 1 180 0" fill="none" stroke={body} strokeWidth="14" strokeLinecap="round" />
            <rect x="92" y="140" width="40" height="64" rx="16" fill={accent} />
            <rect x="268" y="140" width="40" height="64" rx="16" fill={accent} />
          </g>
        )}
      </svg>
    </div>
  )
}
