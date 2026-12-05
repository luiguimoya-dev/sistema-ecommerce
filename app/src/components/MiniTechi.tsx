import { useEffect, useId, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

/**
 * Techi pequeño que recorre los pasos del asesor. Poses:
 *  - "study":     lee un libro (pasa las páginas, se le prende un foco de idea) y se turna con un control
 *                 de videojuegos (botones que se iluminan, chispas) → paso 1, uso
 *  - "search":    busca con una lupa con brillo; arriba aparece "?" y luego "!" al encontrar → paso 2, tipo
 *  - "wallet":    abre su billetera, salen monedas "Bs" y las sigue con la mirada → paso 3, presupuesto
 *  - "celebrate": brazos arriba y destellos → final ("te recomiendo los 3 mejores")
 *  - "carry":     carga una caja de la tienda → categorías que todavía se están llenando
 * Con `moving` vuela inclinado hacia `direction` con propulsores de luz. Solo colores de la paleta.
 */
export type MiniPose = 'study' | 'search' | 'wallet' | 'celebrate' | 'carry'

const NAVY = '#0b2d5b'
const TEAL = '#0094b3'
const CYAN = '#00d1c1'
const SKY = '#a7e4f5'
const WHITE = '#f5faff'

type Props = { pose: MiniPose; active?: boolean; moving?: boolean; direction?: 1 | -1; size?: number }

export function MiniTechi({ pose, active = false, moving = false, direction = 1, size = 96 }: Props) {
  const uid = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const [gaming, setGaming] = useState(false)
  const [blink, setBlink] = useState(false)
  const [found, setFound] = useState(false)

  // Paso 1: se turna entre estudiar y jugar
  useEffect(() => {
    if (pose !== 'study' || reduce) return setGaming(false)
    const t = window.setInterval(() => setGaming((g) => !g), 2400)
    return () => window.clearInterval(t)
  }, [pose, reduce])
  // Paso 2: "?" mientras busca, "!" cuando encuentra
  useEffect(() => {
    if (pose !== 'search' || reduce) return setFound(false)
    const t = window.setInterval(() => setFound((f) => !f), 1600)
    return () => window.clearInterval(t)
  }, [pose, reduce])
  // Parpadeo
  useEffect(() => {
    if (reduce) return
    let t: number
    const loop = () => {
      t = window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 120); loop() }, 1800 + Math.random() * 2200)
    }
    loop()
    return () => window.clearTimeout(t)
  }, [reduce])

  const loop = (duration: number, delay = 0) => (reduce ? { duration: 0 } : { duration, delay, repeat: Infinity, ease: 'easeInOut' as const })
  const show = moving ? null : pose
  const happy = gaming || pose === 'celebrate' || pose === 'carry' || (pose === 'search' && found)
  const eyeY = show === 'study' && !gaming ? 4 : show === 'wallet' ? -2 : show === 'carry' ? 2 : 0

  return (
    <motion.svg
      viewBox="0 0 120 130"
      width={size}
      height={size * (130 / 120)}
      aria-hidden
      className="overflow-visible"
      animate={reduce ? {} : moving ? { rotate: 10 * direction, y: -10 } : active ? { rotate: 0, y: [0, -4, 0] } : { rotate: 0, y: [0, -2, 0] }}
      transition={moving ? { type: 'spring', stiffness: 160, damping: 14 } : { duration: active ? 1 : 3, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '50% 80%' }}
    >
      <defs>
        <linearGradient id={`b-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dcebf7" />
        </linearGradient>
        <radialGradient id={`v-${uid}`} cx="0.5" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#123a6e" />
          <stop offset="1" stopColor="#061936" />
        </radialGradient>
        <radialGradient id={`f-${uid}`} cx="0.5" cy="0" r="1">
          <stop offset="0" stopColor={WHITE} />
          <stop offset="0.4" stopColor={CYAN} />
          <stop offset="1" stopColor={CYAN} stopOpacity="0" />
        </radialGradient>
        <filter id={`g-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* Anillo de luz en el piso (se achica al volar) */}
      <motion.ellipse cx="60" cy="124" rx="30" ry="4.5" fill="none" stroke={CYAN} strokeWidth="1.6" filter={`url(#g-${uid})`}
        animate={{ opacity: moving ? 0.2 : active ? 0.95 : 0.5, scaleX: moving ? 0.6 : 1 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />

      {/* Propulsores mientras vuela */}
      <AnimatePresence>
        {moving && [50, 70].map((x, i) => (
          <motion.ellipse key={x} cx={x} cy="118" rx="4" ry="9" fill={`url(#f-${uid})`} initial={{ opacity: 0, scaleY: 0 }}
            animate={{ opacity: [0.7, 1, 0.7], scaleY: [0.8, 1.2, 0.8] }} exit={{ opacity: 0, scaleY: 0 }} transition={{ duration: 0.25, repeat: Infinity, delay: i * 0.08 }}
            style={{ transformBox: 'fill-box', transformOrigin: '50% 0%' }} />
        ))}
      </AnimatePresence>

      {/* Cuerpo */}
      <path d="M60 70 C80 70 86 88 83 100 C80 110 71 114 60 114 C49 114 40 110 37 100 C34 88 40 70 60 70 Z" fill={`url(#b-${uid})`} stroke="#cfe0ef" />
      <path d="M41 96 C43 106 50 111 60 112 C52 108 47 102 46 94 Z" fill={NAVY} opacity="0.85" />
      <path d="M79 96 C77 106 70 111 60 112 C68 108 73 102 74 94 Z" fill={NAVY} opacity="0.85" />
      <circle cx="60" cy="91" r="6.5" fill={NAVY} />
      <motion.g filter={`url(#g-${uid})`} animate={reduce ? {} : { opacity: [1, 0.55, 1] }} transition={loop(1.8)}>
        <path d="M57.4 88.4 A3.8 3.8 0 1 0 62.6 88.4" fill="none" stroke={CYAN} strokeWidth="1.7" strokeLinecap="round" />
        <line x1="60" y1="86.2" x2="60" y2="90.4" stroke={CYAN} strokeWidth="1.7" strokeLinecap="round" />
      </motion.g>

      {/* Cabeza con audífonos y antenas */}
      <motion.g
        animate={reduce ? {} : show === 'search' ? { rotate: [0, 7, 0, -5, 0] } : show === 'study' && !gaming ? { rotate: [0, -4, 0] } : { rotate: 0 }}
        transition={loop(show === 'search' ? 3.2 : 2.6)}
        style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
      >
        {[[43, 36, -1], [77, 84, 1]].map(([from, tip, s]) => (
          <motion.g key={from} animate={reduce ? {} : { rotate: moving ? [-10 * s, 10 * s, -10 * s] : [0, 5 * s, 0] }} transition={loop(moving ? 0.3 : 2.4)}
            style={{ transformBox: 'fill-box', transformOrigin: s < 0 ? '100% 100%' : '0% 100%' }}>
            <path d={`M${from} 22 Q${from + 5 * s} 14 ${tip} 8`} stroke={WHITE} strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d={`M${from} 22 Q${from + 5 * s} 14 ${tip} 8`} stroke={NAVY} strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <circle cx={tip} cy="7" r="3.2" fill={CYAN} filter={`url(#g-${uid})`} />
          </motion.g>
        ))}
        <rect x="20" y="18" width="80" height="56" rx="27" fill={`url(#b-${uid})`} stroke="#cfe0ef" />
        <rect x="48" y="20.5" width="24" height="3" rx="1.5" fill={CYAN} opacity="0.85" filter={`url(#g-${uid})`} />
        <ellipse cx="40" cy="27" rx="11" ry="3" fill="#fff" opacity="0.95" />
        <path d="M19 48 C18 26 36 14 60 14 C84 14 102 26 101 48" fill="none" stroke={WHITE} strokeWidth="6" strokeLinecap="round" />
        <path d="M19 48 C18 26 36 14 60 14 C84 14 102 26 101 48" fill="none" stroke={NAVY} strokeWidth="3.6" strokeLinecap="round" />
        {[16, 104].map((x) => (
          <g key={x}>
            <rect x={x - 7} y="36" width="14" height="24" rx="7" fill={NAVY} stroke={WHITE} strokeWidth="1.4" />
            <motion.ellipse cx={x} cy="48" rx="3.6" ry="7" fill="none" stroke={CYAN} strokeWidth="1.8" filter={`url(#g-${uid})`}
              animate={reduce ? {} : { opacity: [1, 0.5, 1] }} transition={loop(1.6)} />
          </g>
        ))}
        <rect x="28" y="26" width="64" height="40" rx="19" fill={`url(#v-${uid})`} stroke={NAVY} strokeWidth="2" />
        <path d="M35 32 Q46 28 60 29" stroke="#fff" strokeOpacity="0.14" strokeWidth="3" strokeLinecap="round" fill="none" />

        {/* Mejillas al estar feliz */}
        <AnimatePresence>
          {happy && (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 0.75 }} exit={{ opacity: 0 }}>
              <ellipse cx="38" cy="56" rx="4.5" ry="2.2" fill={SKY} />
              <ellipse cx="82" cy="56" rx="4.5" ry="2.2" fill={SKY} />
            </motion.g>
          )}
        </AnimatePresence>

        {/* Ojos: leen de lado a lado, siguen la lupa o miran las monedas */}
        <motion.g
          filter={`url(#g-${uid})`}
          animate={reduce ? {} : show === 'search' ? { x: [-5, 5, -5], y: 0 } : show === 'study' && !gaming ? { x: [-3, 3, -3], y: eyeY } : { x: 0, y: eyeY }}
          transition={show === 'study' && !gaming ? loop(1.3) : loop(3.2)}
        >
          {happy ? (
            [48, 72].map((x) => <path key={x} d={`M${x - 6} 48 Q${x} 40 ${x + 6} 48`} stroke={CYAN} strokeWidth="3.4" strokeLinecap="round" fill="none" />)
          ) : moving ? (
            [48, 72].map((x) => <path key={x} d={`M${x - 5} 44 L${x + 5} 46 L${x - 5} 48`} stroke={CYAN} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" transform={direction < 0 ? `rotate(180 ${x} 46)` : undefined} />)
          ) : (
            [48, 72].map((x) => (
              <motion.rect key={x} x={x - 4.5} y="39" width="9" height="13" rx="4.5" fill={CYAN}
                animate={{ scaleY: blink ? 0.12 : show === 'study' ? 0.75 : 1 }} transition={{ duration: 0.08 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            ))
          )}
          {show === 'wallet' ? (
            <ellipse cx="60" cy="58" rx="2.8" ry="3.4" fill="none" stroke={CYAN} strokeWidth="1.6" />
          ) : happy ? (
            <path d="M54 55 Q60 62 66 55 Z" fill={CYAN} />
          ) : (
            <path d="M56 57 Q60 60 64 57" stroke={CYAN} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          )}
        </motion.g>
      </motion.g>

      {/* Manos al volar: hacia atrás */}
      {moving && (
        <g>
          <circle cx={60 - 26 * direction} cy="98" r="5.5" fill="#fff" stroke="#cfe0ef" />
          <circle cx={60 - 20 * direction} cy="106" r="5" fill="#fff" stroke="#cfe0ef" />
        </g>
      )}

      {/* ===== Paso 1: estudia (libro + foco) o juega (control + chispas) ===== */}
      <AnimatePresence initial={false}>
        {show === 'study' && !gaming && (
          <motion.g key="book" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6, transition: { duration: 0.2 } }} transition={{ duration: 0.3 }}>
            <path d="M60 89 Q46 83 32 87 V111 Q46 107 60 113 Q74 107 88 111 V87 Q74 83 60 89 Z" fill={NAVY} stroke={CYAN} strokeWidth="1.4" />
            <path d="M60 91 Q48 86 36 89 V108 Q48 105 60 110 Z" fill={SKY} stroke={TEAL} strokeWidth="1.2" />
            <path d="M60 91 Q72 86 84 89 V108 Q72 105 60 110 Z" fill={SKY} stroke={TEAL} strokeWidth="1.2" />
            {[95, 100, 105].map((y) => <path key={y} d={`M41 ${y - 1} Q48 ${y - 3} 55 ${y}`} stroke={NAVY} strokeOpacity="0.5" strokeWidth="1.3" fill="none" />)}
            {[95, 100, 105].map((y) => <path key={y + 1} d={`M65 ${y} Q72 ${y - 3} 79 ${y - 1}`} stroke={NAVY} strokeOpacity="0.5" strokeWidth="1.3" fill="none" />)}
            <rect x="74" y="88" width="3" height="10" fill={CYAN} />{/* marcapáginas */}
            <motion.path d="M60 91 Q70 87 80 89 V106 Q70 104 60 109 Z" fill={WHITE} stroke={TEAL} strokeWidth="1.2"
              animate={reduce ? {} : { scaleX: [1, 1, -1, -1, 1] }} transition={loop(2.4)} style={{ transformBox: 'fill-box', transformOrigin: '0% 50%' }} />
            <circle cx="31" cy="100" r="5.5" fill="#fff" stroke="#cfe0ef" />
            <circle cx="89" cy="100" r="5.5" fill="#fff" stroke="#cfe0ef" />
            {/* Foco de idea */}
            <motion.g animate={reduce ? {} : { opacity: [0, 0, 1, 1, 0], y: [4, 4, 0, 0, -2] }} transition={loop(2.4)} filter={`url(#g-${uid})`}>
              <circle cx="104" cy="14" r="6" fill={CYAN} fillOpacity="0.25" stroke={CYAN} strokeWidth="1.6" />
              <path d="M101.5 15 L104 11 L106.5 15" stroke={WHITE} strokeWidth="1.2" fill="none" strokeLinecap="round" />
              <rect x="101.5" y="20.5" width="5" height="3" rx="1" fill={SKY} />
              {[[-9, -2], [9, -2], [0, -10]].map(([dx, dy], k) => <line key={k} x1={104 + dx * 0.75} y1={14 + dy * 0.75} x2={104 + dx} y2={14 + dy} stroke={CYAN} strokeWidth="1.4" strokeLinecap="round" />)}
            </motion.g>
          </motion.g>
        )}

        {show === 'study' && gaming && (
          <motion.g key="pad" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: reduce ? 0 : [0, -1.5, 0, 1, 0], rotate: reduce ? 0 : [0, -3, 3, 0] }} exit={{ opacity: 0, y: 6, transition: { duration: 0.2 } }}
            transition={{ opacity: { duration: 0.3 }, y: loop(0.35), rotate: loop(0.7) }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <path d="M36 96 Q36 88 44 88 H76 Q84 88 84 96 L86 106 Q87 113 80 111 L73 105 H47 L40 111 Q33 113 34 106 Z" fill={NAVY} stroke={TEAL} strokeWidth="1.4" />
            <path d="M46 96 h8 M50 92 v8" stroke={SKY} strokeWidth="2.2" strokeLinecap="round" />
            {[[70, 94], [76, 98], [70, 101], [64, 98]].map(([cx, cy], k) => (
              <motion.circle key={k} cx={cx} cy={cy} r="2" fill={CYAN} filter={`url(#g-${uid})`}
                animate={reduce ? {} : { opacity: [0.35, 1, 0.35] }} transition={loop(0.6, k * 0.15)} />
            ))}
            <circle cx="33" cy="101" r="5.5" fill="#fff" stroke="#cfe0ef" />
            <circle cx="87" cy="101" r="5.5" fill="#fff" stroke="#cfe0ef" />
            {/* Chispas de "¡gané!" */}
            {[[24, 76], [98, 72], [104, 92]].map(([x, y], k) => (
              <motion.path key={k} d={`M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2} Z`}
                fill={CYAN} filter={`url(#g-${uid})`} animate={reduce ? {} : { opacity: [0, 1, 0], scale: [0.4, 1.1, 0.4] }} transition={loop(0.9, k * 0.25)}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            ))}
          </motion.g>
        )}

        {/* ===== Paso 2: lupa con brillo + "?" / "!" ===== */}
        {show === 'search' && (
          <motion.g key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <motion.g animate={reduce ? {} : { x: [-7, 7, -7], y: [0, -3, 0] }} transition={loop(3.2)}>
              <line x1="95" y1="88" x2="107" y2="104" stroke={NAVY} strokeWidth="5.5" strokeLinecap="round" />
              <line x1="95" y1="88" x2="99" y2="93.5" stroke={TEAL} strokeWidth="5.5" strokeLinecap="round" />
              <circle cx="86" cy="78" r="13.5" fill={SKY} fillOpacity="0.3" stroke={TEAL} strokeWidth="3.6" />
              <circle cx="86" cy="78" r="13.5" fill="none" stroke={WHITE} strokeWidth="1" strokeOpacity="0.8" />
              <motion.path d="M77 73 Q80 68 86 68" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none"
                animate={reduce ? {} : { opacity: [0.3, 1, 0.3] }} transition={loop(1.2)} />
              <circle cx="104" cy="101" r="5.5" fill="#fff" stroke="#cfe0ef" />
            </motion.g>
            <circle cx="35" cy="96" r="5.5" fill="#fff" stroke="#cfe0ef" />
            <AnimatePresence mode="wait">
              <motion.text key={found ? '!' : '?'} x="102" y="20" textAnchor="middle" fontSize="18" fontWeight="900" fill={found ? CYAN : SKY} fontFamily="Arial, sans-serif"
                filter={`url(#g-${uid})`} initial={{ opacity: 0, scale: 0.4, y: 4 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.4 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                {found ? '!' : '?'}
              </motion.text>
            </AnimatePresence>
          </motion.g>
        )}

        {/* ===== Paso 3: billetera que se abre y monedas ===== */}
        {show === 'wallet' && (
          <motion.g key="wallet" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6, transition: { duration: 0.2 } }} transition={{ duration: 0.3 }}>
            {[0, 1, 2].map((k) => (
              <motion.g key={k} initial={{ opacity: 0 }}
                animate={reduce ? { opacity: 0 } : { opacity: [0, 1, 1, 0], y: [0, -26 - k * 5, -30 - k * 5, -22], x: [0, (k - 1) * 11, (k - 1) * 14, (k - 1) * 16], rotate: [0, 180, 360, 400] }}
                transition={{ duration: 1.8, repeat: Infinity, delay: k * 0.55, ease: 'easeOut' }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                <circle cx="60" cy="92" r="6.5" fill={CYAN} stroke={WHITE} strokeWidth="1.3" filter={`url(#g-${uid})`} />
                <circle cx="60" cy="92" r="4.4" fill="none" stroke={NAVY} strokeOpacity="0.35" strokeWidth="0.8" />
                <text x="60" y="94.4" textAnchor="middle" fontSize="6" fontWeight="800" fill={NAVY} fontFamily="Arial, sans-serif">Bs</text>
              </motion.g>
            ))}
            <rect x="34" y="90" width="52" height="26" rx="6" fill={TEAL} stroke={WHITE} strokeWidth="1.6" />
            <path d="M38 108 h30" stroke={SKY} strokeWidth="1.2" strokeDasharray="2 2" opacity="0.8" />
            <rect x="74" y="98" width="12" height="11" rx="3" fill={NAVY} stroke={WHITE} strokeWidth="1" />
            <circle cx="79" cy="103.5" r="2.6" fill={CYAN} filter={`url(#g-${uid})`} />
            <motion.path d="M34 96 Q34 88 42 88 H78 Q86 88 86 96 V99 H34 Z" fill={NAVY} stroke={WHITE} strokeWidth="1.4"
              animate={reduce ? {} : { rotate: [0, -20, -20, 0] }} transition={loop(1.8)} style={{ transformBox: 'fill-box', transformOrigin: '0% 0%' }} />
            <circle cx="33" cy="104" r="5.5" fill="#fff" stroke="#cfe0ef" />
            <circle cx="87" cy="104" r="5.5" fill="#fff" stroke="#cfe0ef" />
          </motion.g>
        )}

        {/* ===== Carga una caja (sube un poco con cada paso) ===== */}
        {show === 'carry' && (
          <motion.g key="carry" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: reduce ? 0 : [0, -2, 0] }} exit={{ opacity: 0, y: 6, transition: { duration: 0.2 } }}
            transition={{ opacity: { duration: 0.3 }, y: loop(0.45) }}>
            <rect x="34" y="86" width="52" height="34" rx="4" fill={TEAL} stroke={WHITE} strokeWidth="1.6" />
            <path d="M34 92 H86" stroke={NAVY} strokeOpacity="0.35" strokeWidth="1.2" />
            <path d="M34 90 L28 82 H54 L60 90 Z M86 90 L92 82 H66 L60 90 Z" fill={NAVY} stroke={WHITE} strokeWidth="1.3" strokeLinejoin="round" />
            <rect x="56" y="86" width="8" height="34" fill={CYAN} opacity="0.9" />
            <rect x="40" y="100" width="12" height="9" rx="1.5" fill={WHITE} opacity="0.9" />
            <path d="M42.5 103 h7 M42.5 106 h5" stroke={NAVY} strokeWidth="1" strokeLinecap="round" />
            <path d="M70 108 l3 -4 l3 4 M73 104 v7" stroke={WHITE} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="32" cy="104" r="5.5" fill="#fff" stroke="#cfe0ef" />
            <circle cx="88" cy="104" r="5.5" fill="#fff" stroke="#cfe0ef" />
          </motion.g>
        )}

        {/* ===== Final: celebra con los brazos arriba ===== */}
        {show === 'celebrate' && (
          <motion.g key="cheer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
            <path d="M40 84 Q18 66 10 30" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M80 84 Q102 66 110 30" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
            <motion.circle cx="8" cy="22" r="6.5" fill="#fff" stroke="#cfe0ef" animate={reduce ? {} : { y: [0, -6, 0] }} transition={loop(0.5)} />
            <motion.circle cx="112" cy="22" r="6.5" fill="#fff" stroke="#cfe0ef" animate={reduce ? {} : { y: [0, -6, 0] }} transition={loop(0.5, 0.25)} />
            {[[14, 30, CYAN], [106, 34, SKY], [20, 92, SKY], [104, 86, CYAN], [60, 2, CYAN]].map(([x, y, c], k) => (
              <motion.path key={k} d={`M${x} ${Number(y) - 5} L${Number(x) + 1.5} ${Number(y) - 1.5} L${Number(x) + 5} ${y} L${Number(x) + 1.5} ${Number(y) + 1.5} L${x} ${Number(y) + 5} L${Number(x) - 1.5} ${Number(y) + 1.5} L${Number(x) - 5} ${y} L${Number(x) - 1.5} ${Number(y) - 1.5} Z`}
                fill={String(c)} filter={`url(#g-${uid})`} animate={reduce ? {} : { opacity: [0, 1, 0], scale: [0.3, 1.2, 0.3], rotate: [0, 90] }} transition={loop(1, k * 0.18)}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
            ))}
          </motion.g>
        )}
      </AnimatePresence>
    </motion.svg>
  )
}
