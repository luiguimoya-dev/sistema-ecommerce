import { useId, type CSSProperties } from 'react'
import { STORE } from '../config/store'
import { cx } from '../lib/format'
import { assetUrl } from '../lib/api'

/**
 * Identidad de marca.
 * - BrandMark: monograma "NT" de un solo trazo (la última pata de la N se convierte en el techo de la T)
 *   con el degradado de la paleta y los dos destellos del logo original.
 * - Wordmark: el nombre de la tienda con la letra "o" reemplazada por un botón de encendido.
 */
export function BrandMark({ size = 32, className, tile = true, onDark = false }: { size?: number; className?: string; tile?: boolean; onDark?: boolean }) {
  const uid = useId().replace(/:/g, '')
  // Con cuadro o sobre fondo oscuro: trazo claro. Sin cuadro sobre fondo claro: trazo con el degradado de la marca.
  const light = tile || onDark
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cx('shrink-0', className)} role="img" aria-label="NovaTech">
      <defs>
        <linearGradient id={`nt-${uid}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={light ? '#ffffff' : '#0b2d5b'} />
          <stop offset="0.55" stopColor={light ? '#a7e4f5' : '#0094b3'} />
          <stop offset="1" stopColor={light ? '#00d1c1' : '#00d1c1'} />
        </linearGradient>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b2d5b" />
          <stop offset="0.6" stopColor="#0094b3" />
          <stop offset="1" stopColor="#00d1c1" />
        </linearGradient>
      </defs>
      {tile && <rect width="64" height="64" rx="16" fill={`url(#bg-${uid})`} />}
      <path d="M13 49 V19 L33 47 V19 H53 M43 19 V49" fill="none" stroke={`url(#nt-${uid})`} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M52 8 l3 -4 M57 12 l4 -2" stroke={tile ? '#a7f3ec' : '#00d1c1'} strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

/** Botón de encendido del tamaño de una letra minúscula */
export function PowerO({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx('inline-block h-[0.74em] w-[0.74em] align-[-0.04em]', className)} aria-hidden>
      <path d="M6.6 6.4 A8.2 8.2 0 1 0 17.4 6.4" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="12" y1="2.6" x2="12" y2="11.2" stroke="var(--color-accent)" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  )
}

/** Nombre de la tienda con la primera "o" (después de la inicial) como botón de encendido */
export function Wordmark({ name = STORE.name, className, oClassName = 'text-brand', style }: { name?: string; className?: string; oClassName?: string; style?: CSSProperties }) {
  const i = name.toLowerCase().indexOf('o', 1)
  return (
    <span className={cx('font-display font-extrabold tracking-tight whitespace-nowrap', className)} style={style} aria-label={name}>
      {i < 0 ? name : (<>{name.slice(0, i)}<PowerO className={oClassName} />{name.slice(i + 1)}</>)}
    </span>
  )
}

type LogoSettings = typeof STORE.logo

/**
 * Logo de la tienda (editable en /admin → Configuración):
 * imagen subida por el administrador o, si no hay, el monograma NT; con o sin nombre al lado.
 * `height` fuerza un alto (pie de página, menú); `maxHeight` lo limita (encabezado en celular).
 */
export function Logo({ className, dark = false, height, maxHeight, logo = STORE.logo, name = STORE.name }: {
  className?: string; dark?: boolean; height?: number; maxHeight?: number; logo?: LogoSettings; name?: string
}) {
  const h = Math.min(height ?? logo.height, maxHeight ?? Infinity)
  return (
    <span className={cx('inline-flex items-center', className)} style={{ gap: h * 0.22 }}>
      {logo.imageUrl
        ? <img src={assetUrl(logo.imageUrl)} alt={logo.showName ? '' : name} style={{ height: h }} className="w-auto max-w-[220px] shrink-0 object-contain" />
        : <BrandMark size={h} tile={logo.markBackground} onDark={dark} />}
      {logo.showName && (
        <Wordmark name={name} className={dark ? 'text-white' : 'text-ink'} oClassName={dark ? 'text-sky' : 'text-brand'} style={{ fontSize: Math.max(16, h * 0.56) }} />
      )}
    </span>
  )
}
