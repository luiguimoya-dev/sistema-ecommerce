import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useSpring } from 'motion/react'
import { cx } from '../lib/format'

/**
 * "Techi", la mascota del asesor inteligente: robot con audífonos, antenas y pantalla con ojos de luz.
 * - Sus ojos siguen el cursor / el dedo, parpadea y flota sobre un anillo de luz.
 * - Al pasar el mouse saluda; al tocarlo se ríe, levanta los brazos y suelta corazones.
 * - `mood` cambia su expresión: feliz (pulgar arriba), enamorado, pensando, sorprendido, emocionado.
 */
export type MascotMood = 'idle' | 'wave' | 'happy' | 'love' | 'thinking' | 'surprised' | 'excited'

// Paleta de la marca
const NAVY = '#0b2d5b'
const TEAL = '#0094b3'
const CYAN = '#00d1c1'
const GLOW = CYAN // ojos y luces
const SKY = '#a7e4f5' // mejillas y destellos suaves
const WHITE = '#f5faff'
// Solo colores de la paleta: #0B2D5B · #0094B3 · #00D1C1 · #A7E4F5 · #F5FAFF

type Props = {
  mood?: MascotMood
  size?: number
  message?: string
  className?: string
  /** false = sin espacio para el globo de diálogo (versión flotante) */
  bubble?: boolean
  label?: string
  onPoke?: () => void
}

export function Mascot({ mood = 'idle', size = 200, message, className, bubble = true, label, onPoke }: Props) {
  const uid = useId().replace(/:/g, '')
  const ref = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion()
  const [blink, setBlink] = useState(false)
  const [reaction, setReaction] = useState<MascotMood | null>(null)
  const [hearts, setHearts] = useState<{ id: number; x: number }[]>([])
  const timer = useRef<number>(undefined)
  const lookX = useSpring(0, { stiffness: 180, damping: 18 })
  const lookY = useSpring(0, { stiffness: 180, damping: 18 })

  const current = reaction ?? mood
  const happyEyes = current === 'happy' || current === 'wave' || current === 'excited'
  const blushing = happyEyes || current === 'love'
  const thumbsUp = current === 'happy'

  // Los ojos siguen el puntero
  useEffect(() => {
    if (reduce) return
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height * 0.4)
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 260)
      lookX.set((dx / d) * 9 * k)
      lookY.set((dy / d) * 6 * k)
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [reduce, lookX, lookY])

  // Al pensar mira hacia arriba
  useEffect(() => {
    if (current === 'thinking') { lookX.set(7); lookY.set(-6) }
  }, [current, lookX, lookY])

  // Parpadeo natural
  useEffect(() => {
    let t: number
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true)
        window.setTimeout(() => setBlink(false), 140)
        loop()
      }, 2200 + Math.random() * 2800)
    }
    loop()
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const react = (m: MascotMood, ms: number) => {
    setReaction(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setReaction(null), ms)
  }

  const poke = () => {
    react(Math.random() < 0.5 ? 'love' : 'excited', 1600)
    setHearts((h) => [...h, ...[0, 1, 2].map((i) => ({ id: Date.now() + i, x: (Math.random() - 0.5) * 80 }))])
    onPoke?.()
  }

  const float = reduce
    ? {}
    : current === 'excited'
      ? { y: [0, -16, 0, -10, 0], rotate: [0, -6, 6, -3, 0], transition: { duration: 0.9, repeat: Infinity, repeatDelay: 0.3 } }
      : { y: [0, -7, 0], rotate: 0, transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const } }

  const leftArm = current === 'excited' ? [150, 120, 150] : current === 'love' ? 40 : 14
  const rightArm =
    current === 'wave' ? [-140, -110, -140, -110, -140]
      : current === 'excited' ? [-150, -120, -150]
        : thumbsUp ? -100
          : current === 'thinking' ? -70
            : current === 'love' ? -40 : -14
  const armTransition = (v: unknown) => (Array.isArray(v) ? { duration: 0.8, repeat: Infinity, ease: 'easeInOut' as const } : { type: 'spring' as const, stiffness: 160, damping: 12 })
  const pivot = (origin: string) => ({ transformBox: 'fill-box' as const, transformOrigin: origin })

  const thinkingBubble = current === 'thinking'

  return (
    <div className={cx('relative flex flex-col items-center', className)}>
      {/* Globo de diálogo (tipografía Orbitron). Al pensar cambia a turquesa brillante para resaltar */}
      {bubble && (
        <div className="flex min-h-[3.5rem] items-end justify-center" aria-live="polite">
          <AnimatePresence mode="wait">
            {message && (
              <motion.p
                key={message}
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                className={cx(
                  'relative mb-2 max-w-[250px] rounded-2xl px-4 py-2.5 text-center font-techi text-[12.5px] leading-snug font-semibold tracking-wide shadow-[0_10px_30px_-10px_rgba(11,45,91,0.45)]',
                  thinkingBubble ? 'bg-accent text-ink ring-4 ring-accent/30 shadow-[0_0_28px_-4px_var(--color-accent)]' : 'bg-white text-ink',
                )}
              >
                {message}
                <span className={cx('absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45', thinkingBubble ? 'bg-accent' : 'bg-white')} />
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}

      <button
        ref={ref}
        type="button"
        onClick={poke}
        onPointerEnter={() => { if (!reaction && current === 'idle') react('wave', 1800) }}
        aria-label={label ?? 'Techi, tu asesor virtual. Tócalo para saludar'}
        className="relative cursor-pointer rounded-full outline-none focus-visible:ring-4 focus-visible:ring-brand/40"
        style={{ width: size, height: size * 1.2 }}
      >
        {/* Corazones al tocarlo */}
        <AnimatePresence>
          {hearts.map((h) => (
            <motion.span
              key={h.id}
              initial={{ opacity: 0, y: 0, x: 0, scale: 0.6 }}
              animate={{ opacity: [0, 1, 0], y: -size * 0.45, x: h.x, scale: 1.1 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              onAnimationComplete={() => setHearts((list) => list.filter((x) => x.id !== h.id))}
              className="pointer-events-none absolute top-[18%] left-1/2 text-xl"
            >
              <svg viewBox="0 0 24 24" className="size-5 drop-shadow-[0_0_6px_rgba(0,209,193,0.8)]"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.3 3 4.5 6.7 4.5c2.2 0 3.6 1.2 5.3 3.1 1.7-1.9 3.1-3.1 5.3-3.1 3.7 0 5.8 3.8 4.3 7.3C19.5 16.4 12 21 12 21z" fill={CYAN} stroke={WHITE} strokeWidth="1.5" /></svg>
            </motion.span>
          ))}
        </AnimatePresence>

        <svg viewBox="0 0 200 240" width={size} height={size * 1.2} role="img" aria-hidden className="overflow-visible">
          <defs>
            <linearGradient id={`shell-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#dcebf7" />
            </linearGradient>
            <radialGradient id={`visor-${uid}`} cx="0.5" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#123a6e" />
              <stop offset="1" stopColor="#061936" />
            </radialGradient>
            <linearGradient id={`ring-${uid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={TEAL} />
              <stop offset="1" stopColor={CYAN} />
            </linearGradient>
            <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.6" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Anillo de luz en el piso */}
          <motion.g animate={reduce ? {} : { scaleX: [1, 0.86, 1], opacity: [1, 0.7, 1] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }} style={pivot('50% 50%')}>
            <ellipse cx="100" cy="229" rx="50" ry="8" fill={TEAL} opacity="0.18" />
            <ellipse cx="100" cy="229" rx="46" ry="6.5" fill="none" stroke={`url(#ring-${uid})`} strokeWidth="2.5" filter={`url(#glow-${uid})`} />
          </motion.g>

          {/* Destellos cuando está emocionado o enamorado */}
          <AnimatePresence>
            {(current === 'excited' || current === 'love') &&
              [[18, 60, 1], [182, 120, 0.8], [26, 150, 0.7]].map(([x, y, s], i) => (
                <motion.path key={i} d="M0 -9 Q1.5 -1.5 9 0 Q1.5 1.5 0 9 Q-1.5 1.5 -9 0 Q-1.5 -1.5 0 -9Z" fill={CYAN} filter={`url(#glow-${uid})`}
                  initial={{ opacity: 0, scale: 0 }} animate={{ opacity: [0, 1, 0.6, 1], scale: [0, s, s * 0.8, s], rotate: [0, 45] }} exit={{ opacity: 0, scale: 0 }}
                  transition={{ duration: 0.9, delay: i * 0.12 }} style={{ x, y }} />
              ))}
          </AnimatePresence>

          <motion.g animate={float} style={pivot('50% 100%')}>
            {/* Brazos flotantes con mano (pulgar arriba cuando está feliz) */}
            <motion.g animate={{ rotate: leftArm }} transition={armTransition(leftArm)} style={pivot('50% 4%')}>
              <ellipse cx="52" cy="164" rx="9.5" ry="20" fill={`url(#shell-${uid})`} stroke="#c7d9ea" />
              <rect x="43" y="168" width="19" height="6" rx="3" fill={NAVY} />
              <circle cx="52" cy="186" r="9" fill="#fff" stroke="#c7d9ea" />
            </motion.g>
            <motion.g animate={{ rotate: rightArm }} transition={armTransition(rightArm)} style={pivot('50% 4%')}>
              <ellipse cx="148" cy="164" rx="9.5" ry="20" fill={`url(#shell-${uid})`} stroke="#c7d9ea" />
              <rect x="138.5" y="168" width="19" height="6" rx="3" fill={NAVY} />
              <circle cx="148" cy="186" r="9" fill="#fff" stroke="#c7d9ea" />
              <AnimatePresence>
                {thumbsUp && (
                  <motion.rect x="152" y="182" width="13" height="7" rx="3.5" fill="#fff" stroke="#c7d9ea"
                    initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} exit={{ scaleX: 0 }} style={pivot('0% 50%')} />
                )}
              </AnimatePresence>
            </motion.g>

            {/* Cuerpo */}
            <path d="M100 126 C136 126 148 158 142 182 C136 204 120 212 100 212 C80 212 64 204 58 182 C52 158 64 126 100 126 Z" fill={`url(#shell-${uid})`} stroke="#cfe0ef" />
            <path d="M64 168 C66 192 80 206 100 208 C82 200 72 186 70 166 Z" fill={NAVY} opacity="0.9" />
            <path d="M136 168 C134 192 120 206 100 208 C118 200 128 186 130 166 Z" fill={NAVY} opacity="0.9" />
            <ellipse cx="86" cy="148" rx="9" ry="14" fill="#fff" opacity="0.85" />
            {/* Botón de encendido en el pecho */}
            <circle cx="100" cy="170" r="13" fill={NAVY} />
            <motion.g filter={`url(#glow-${uid})`} animate={reduce ? {} : { opacity: [1, 0.55, 1] }} transition={{ duration: 2, repeat: Infinity }}>
              <circle cx="100" cy="170" r="10" fill="none" stroke={GLOW} strokeWidth="1.5" opacity="0.5" />
              <path d="M95.5 165.5 A6.5 6.5 0 1 0 104.5 165.5" fill="none" stroke={GLOW} strokeWidth="2.6" strokeLinecap="round" />
              <line x1="100" y1="162" x2="100" y2="169" stroke={GLOW} strokeWidth="2.6" strokeLinecap="round" />
            </motion.g>

            {/* Cabeza */}
            <motion.g
              animate={{ rotate: current === 'thinking' ? 8 : current === 'love' ? -6 : 0, y: current === 'surprised' ? -5 : 0 }}
              transition={{ type: 'spring', stiffness: 160, damping: 12 }}
              style={pivot('50% 100%')}
            >
              {/* Antenas */}
              <motion.g animate={reduce ? {} : { rotate: current === 'surprised' ? [-8, 8, -8] : [0, -4, 0] }} transition={{ duration: current === 'surprised' ? 0.3 : 2.4, repeat: Infinity }} style={pivot('100% 100%')}>
                <path d="M66 36 Q56 20 52 8" stroke={WHITE} strokeWidth="7" strokeLinecap="round" fill="none" />
                <path d="M66 36 Q56 20 52 8" stroke={NAVY} strokeWidth="4" strokeLinecap="round" fill="none" />
                <circle cx="52" cy="7" r="5" fill={current === 'love' ? SKY : CYAN} filter={`url(#glow-${uid})`} />
              </motion.g>
              <motion.g animate={reduce ? {} : { rotate: current === 'surprised' ? [8, -8, 8] : [0, 4, 0] }} transition={{ duration: current === 'surprised' ? 0.3 : 2.4, repeat: Infinity, delay: 0.3 }} style={pivot('0% 100%')}>
                <path d="M134 36 Q144 20 148 8" stroke={WHITE} strokeWidth="7" strokeLinecap="round" fill="none" />
                <path d="M134 36 Q144 20 148 8" stroke={NAVY} strokeWidth="4" strokeLinecap="round" fill="none" />
                <circle cx="148" cy="7" r="5" fill={current === 'love' ? SKY : CYAN} filter={`url(#glow-${uid})`} />
              </motion.g>

              {/* Cabeza */}
              <rect x="32" y="28" width="136" height="106" rx="50" fill={`url(#shell-${uid})`} stroke="#cfe0ef" />
              <rect x="80" y="31" width="40" height="5" rx="2.5" fill={CYAN} filter={`url(#glow-${uid})`} opacity="0.9" />
              <ellipse cx="68" cy="44" rx="22" ry="6" fill="#fff" opacity="0.95" />

              {/* Audífonos: diadema y orejeras con aro de luz */}
              <path d="M30 86 C28 40 60 18 100 18 C140 18 172 40 170 86" fill="none" stroke={WHITE} strokeWidth="11" strokeLinecap="round" />
              <path d="M30 86 C28 40 60 18 100 18 C140 18 172 40 170 86" fill="none" stroke={NAVY} strokeWidth="7" strokeLinecap="round" />
              <path d="M30 86 C28 40 60 18 100 18 C140 18 172 40 170 86" fill="none" stroke={TEAL} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
              {[24, 176].map((cx) => (
                <g key={cx}>
                  <rect x={cx - 13} y="62" width="26" height="44" rx="13" fill={NAVY} stroke={WHITE} strokeWidth="2.5" />
                  <motion.ellipse cx={cx} cy="84" rx="7.5" ry="13" fill="none" stroke={GLOW} strokeWidth="3" filter={`url(#glow-${uid})`}
                    animate={reduce ? {} : { opacity: [1, 0.5, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />
                </g>
              ))}

              {/* Pantalla */}
              <rect x="46" y="48" width="108" height="72" rx="32" fill={`url(#visor-${uid})`} stroke={NAVY} strokeWidth="3" />
              <path d="M60 58 Q80 51 104 53" stroke="#fff" strokeOpacity="0.14" strokeWidth="5" strokeLinecap="round" fill="none" />

              {/* Mejillas */}
              <AnimatePresence>
                {blushing && (
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} exit={{ opacity: 0 }}>
                    <ellipse cx="63" cy="103" rx="8" ry="4" fill={SKY} />
                    <ellipse cx="137" cy="103" rx="8" ry="4" fill={SKY} />
                  </motion.g>
                )}
              </AnimatePresence>

              {/* Ojos y boca */}
              <motion.g style={{ x: lookX, y: lookY }} filter={`url(#glow-${uid})`}>
                {[76, 124].map((cx) => (
                  <g key={cx} transform={`translate(${cx} 82)`}>
                    {happyEyes ? (
                      <path d="M-12 5 Q0 -12 12 5" stroke={GLOW} strokeWidth="6.5" strokeLinecap="round" fill="none" />
                    ) : current === 'love' ? (
                      <motion.path d="M0 9 C-15 -1 -11 -14 0 -6 C11 -14 15 -1 0 9 Z" fill={SKY}
                        animate={reduce ? {} : { scale: [1, 1.2, 1] }} transition={{ duration: 0.6, repeat: Infinity }} style={pivot('50% 50%')} />
                    ) : current === 'surprised' ? (
                      <circle r="11" fill="none" stroke={GLOW} strokeWidth="5" />
                    ) : (
                      <motion.rect x="-9" y="-13" width="18" height="26" rx="9" fill={GLOW}
                        animate={{ scaleY: blink ? 0.1 : 1 }} transition={{ duration: 0.08 }} style={pivot('50% 50%')} />
                    )}
                  </g>
                ))}
                {current === 'surprised' ? (
                  <ellipse cx="100" cy="106" rx="4.5" ry="5.5" fill="none" stroke={GLOW} strokeWidth="2.5" />
                ) : current === 'thinking' ? (
                  <path d="M93 107 L107 104" stroke={GLOW} strokeWidth="3" strokeLinecap="round" />
                ) : blushing ? (
                  // Sonrisa abierta como en la imagen de referencia
                  <path d="M90 100 Q100 100 110 100 Q109 111 100 111 Q91 111 90 100 Z" fill={GLOW} />
                ) : (
                  <path d="M94 104 Q100 109 106 104" stroke={GLOW} strokeWidth="3" strokeLinecap="round" fill="none" />
                )}
              </motion.g>
            </motion.g>

            {/* Burbujas de pensamiento: turquesa brillante para que resalten */}
            {current === 'thinking' &&
              [0, 1, 2].map((i) => (
                <motion.circle key={i} cx={166 + i * 10} cy={30 - i * 11} r={3.5 + i * 1.6} fill={CYAN} stroke={WHITE} strokeWidth="1.5" filter={`url(#glow-${uid})`}
                  animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.1, 0.85] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} style={pivot('50% 50%')} />
              ))}
          </motion.g>
        </svg>
      </button>
    </div>
  )
}
