import { Star, ShieldCheck, Truck, QrCode, Headphones, RotateCcw, BadgeCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Badge } from '../types'
import { enabledPayments, PAYMENT_METHODS, paymentsText, STORE } from '../config/store'
import { cx, money, savePct } from '../lib/format'

export function Stars({ rating, count, size = 14, className }: { rating: number; count?: number; size?: number; className?: string }) {
  if (count === 0) return <span className={cx('text-xs text-ink-soft', className)}>Sin reseñas aún</span>
  return (
    <div className={cx('flex items-center gap-1.5', className)} aria-label={`${rating} de 5 estrellas`}>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={size} className={i <= Math.round(rating) ? 'fill-sun text-sun' : 'fill-line text-line'} />
        ))}
      </div>
      {count !== undefined && <span className="text-xs text-ink-soft">{rating.toFixed(1)} ({count.toLocaleString('es')})</span>}
    </div>
  )
}

const BADGE_STYLES: Record<Badge, string> = {
  'Más vendido': 'bg-ink text-white',
  Nuevo: 'bg-brand text-white',
  Oferta: 'bg-hot text-white',
  'Elección del experto': 'bg-sun text-ink',
  'Últimas unidades': 'bg-white text-hot ring-1 ring-hot/30',
}
export const BadgePill = ({ badge }: { badge: Badge }) => (
  <span className={cx('rounded-full px-2.5 py-1 text-[11px] font-bold tracking-wide', BADGE_STYLES[badge])}>{badge}</span>
)

export function Price({ price, compareAt, size = 'md' }: { price: number; compareAt?: number; size?: 'md' | 'lg' }) {
  const pct = savePct(price, compareAt)
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className={cx('font-display font-bold', size === 'lg' ? 'text-3xl sm:text-4xl' : 'text-lg')}>{money(price)}</span>
      {pct > 0 && (
        <>
          <span className={cx('text-ink-soft line-through', size === 'lg' ? 'text-lg' : 'text-sm')}>{money(compareAt!)}</span>
          <span className="rounded-md bg-hot/10 px-1.5 py-0.5 text-xs font-bold text-hot">-{pct}%</span>
        </>
      )}
    </div>
  )
}

export function SectionHeading({ eyebrow, title, action, className }: { eyebrow?: string; title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx('mb-8 flex items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  )
}

const trustItems = () => [
  { icon: ShieldCheck, title: `Garantía oficial ${STORE.warrantyMonths} meses`, text: 'Productos 100% originales y sellados' },
  { icon: Truck, title: 'Envío rápido y asegurado', text: `Gratis desde ${money(STORE.freeShippingThreshold)}` },
  { icon: QrCode, title: 'Paga como prefieras', text: paymentsText() },
  { icon: Headphones, title: 'Soporte técnico experto', text: 'Te asesoramos antes y después' },
]

export function TrustStrip({ compact }: { compact?: boolean }) {
  return (
    <div className={cx('grid gap-3', compact ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4')}>
      {trustItems().map(({ icon: Icon, title, text }) => (
        <div key={title} className={cx('flex items-start gap-3 rounded-2xl bg-white', compact ? 'p-3' : 'p-4 sm:p-5')}>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon size={20} /></span>
          <div>
            <p className="text-sm font-semibold leading-tight">{title}</p>
            <p className="mt-0.5 text-xs text-ink-soft">{text}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function Guarantees() {
  return (
    <ul className="space-y-2 text-sm">
      <li className="flex items-center gap-2"><BadgeCheck size={16} className="text-mint" /> Producto original con factura</li>
      <li className="flex items-center gap-2"><ShieldCheck size={16} className="text-mint" /> {STORE.warrantyMonths} meses de garantía oficial</li>
      <li className="flex items-center gap-2"><RotateCcw size={16} className="text-mint" /> {STORE.returnDays} días para cambios sin preguntas</li>
    </ul>
  )
}

export function PaymentIcons({ className }: { className?: string }) {
  const methods = enabledPayments().map((m) => PAYMENT_METHODS[m].short)
  return (
    <div className={cx('flex flex-wrap gap-2', className)}>
      {methods.map((m) => (
        <span key={m} className="rounded-md border border-current/15 px-2 py-1 text-[11px] font-semibold opacity-80">{m}</span>
      ))}
    </div>
  )
}
