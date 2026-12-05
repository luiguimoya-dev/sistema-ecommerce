import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { MiniTechi } from './MiniTechi'
import { whatsappLink } from '../lib/format'

/**
 * Categoría que todavía no tiene productos: Techi lleva cajas al estante y vuelve buscando más con su lupa.
 * Los estantes se van llenando y empiezan de nuevo. Solo colores de la paleta.
 */
const NAVY = '#0b2d5b'
const TEAL = '#0094b3'
const CYAN = '#00d1c1'
const SKY = '#a7e4f5'
const WHITE = '#f5faff'

const TRIP = 2800 // ms de cada viaje
const SLOTS = [[292, 112], [328, 112], [364, 112], [292, 62], [328, 62], [364, 62]] // huecos del estante (arriba-izquierda de cada caja)

function Box({ x, y, w = 30, h = 24, tone = TEAL }: { x: number; y: number; w?: number; h?: number; tone?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="3" fill={tone} stroke={WHITE} strokeWidth="1.4" />
      <rect x={x + w / 2 - 3} y={y} width="6" height={h} fill={CYAN} opacity="0.85" />
      <rect x={x + 4} y={y + h - 10} width="9" height="6" rx="1" fill={WHITE} opacity="0.85" />
    </g>
  )
}

export function TechiStocking({ category }: { category: string }) {
  const reduce = useReducedMotion()
  const [carrying, setCarrying] = useState(true)
  const [placed, setPlaced] = useState(2)

  useEffect(() => {
    if (reduce) return
    const t = window.setInterval(() => {
      setCarrying((c) => {
        if (c) setPlaced((n) => (n >= SLOTS.length ? 1 : n + 1)) // llegó al estante: deja la caja
        return !c
      })
    }, TRIP)
    return () => window.clearInterval(t)
  }, [reduce])

  return (
    <section className="overflow-hidden rounded-3xl bg-white p-6 text-center sm:p-10" aria-labelledby="pronto">
      <div className="relative mx-auto aspect-[420/190] w-full max-w-[460px]" aria-hidden>
        <svg viewBox="0 0 420 190" className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id="ts-floor" x1="0" x2="1">
              <stop offset="0" stopColor={SKY} stopOpacity="0" /><stop offset=".5" stopColor={SKY} /><stop offset="1" stopColor={SKY} stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Piso y camino de luz */}
          <rect x="0" y="168" width="420" height="3" rx="1.5" fill="url(#ts-floor)" />
          <motion.path d="M90 160 H270" stroke={CYAN} strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round"
            animate={reduce ? {} : { strokeDashoffset: [0, -28] }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} />

          {/* Pila de cajas por ordenar */}
          <Box x={14} y={120} w={40} h={30} tone={NAVY} />
          <Box x={56} y={128} w={32} h={22} />
          <Box x={22} y={92} w={32} h={26} />
          <motion.g animate={reduce ? {} : { rotate: [0, -3, 0, 2, 0] }} transition={{ duration: 3, repeat: Infinity }} style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}>
            <Box x={40} y={70} w={26} h={20} tone={NAVY} />
          </motion.g>

          {/* Estante que se va llenando */}
          <rect x="284" y="40" width="118" height="124" rx="6" fill={WHITE} stroke={SKY} strokeWidth="2" />
          {[88, 138].map((y) => <rect key={y} x="284" y={y} width="118" height="5" rx="2" fill={NAVY} />)}
          <rect x="284" y="160" width="118" height="6" rx="2" fill={NAVY} />
          {[288, 398].map((x) => <rect key={x} x={x - 4} y="40" width="5" height="128" rx="2" fill={NAVY} />)}
          {SLOTS.slice(0, placed).map(([x, y], i) => (
            <motion.g key={`${i}-${placed > i}`} initial={reduce ? false : { opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
              <Box x={x} y={y + 2} tone={i % 2 ? NAVY : TEAL} />
            </motion.g>
          ))}
          {/* Etiqueta del estante */}
          <rect x="314" y="24" width="58" height="14" rx="7" fill={TEAL} />
          <text x="343" y="34" textAnchor="middle" fontSize="8" fontWeight="800" fill={WHITE} fontFamily="Inter, Arial, sans-serif" letterSpacing="1">PRONTO</text>
        </svg>

        {/* Techi: va al estante con la caja y vuelve buscando más con la lupa */}
        <motion.div className="absolute bottom-[9%] w-[26%]"
          initial={false}
          animate={reduce ? { left: '38%' } : { left: carrying ? '50%' : '22%' }}
          transition={{ duration: TRIP / 1000 - 0.3, ease: 'easeInOut' }}>
          <div className="[&>svg]:h-auto [&>svg]:w-full" style={{ transform: carrying ? 'none' : 'scaleX(-1)' }}>
            <MiniTechi pose={carrying ? 'carry' : 'search'} active size={110} />
          </div>
        </motion.div>
      </div>

      <p className="eyebrow mt-4">Techi está trabajando</p>
      <h2 id="pronto" className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Estamos subiendo los productos de {category}</h2>
      <p className="mx-auto mt-3 max-w-lg text-ink-soft">
        Techi está organizando el inventario de esta sección. Mientras tanto, mira lo que ya tenemos o pídenos el equipo que buscas: lo conseguimos bajo pedido.
      </p>
      <div className="mx-auto mt-5 h-2 max-w-xs overflow-hidden rounded-full bg-brand-soft" role="progressbar" aria-label="Cargando productos" aria-valuetext="En proceso">
        <motion.div className="h-full w-1/3 rounded-full bg-gradient-to-r from-brand to-accent"
          animate={reduce ? {} : { x: ['-100%', '300%'] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} />
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/catalogo" className="btn-primary">Ver productos disponibles</Link>
        <a href={whatsappLink(`Hola, busco productos de ${category}. ¿Qué tienen disponible?`)} target="_blank" rel="noreferrer" className="btn-ghost">
          <MessageCircle size={16} className="text-brand" />Pedir por WhatsApp
        </a>
      </div>
    </section>
  )
}
