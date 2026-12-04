import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { PackageSearch, Check } from 'lucide-react'
import { trackOrder } from '../services/catalog'
import { cx, money } from '../lib/format'
import { PaymentInstructions } from '../components/PaymentInstructions'

const STEPS = ['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO'] as const
const LABELS: Record<string, string> = { PENDIENTE: 'Recibido', PAGADO: 'Pago confirmado', ENVIADO: 'En camino', ENTREGADO: 'Entregado', CANCELADO: 'Cancelado' }

/** Seguimiento de pedido con código + celular: genera confianza y reduce consultas. */
export default function TrackOrder() {
  const [code, setCode] = useState('')
  const [phone, setPhone] = useState('')
  const track = useMutation({ mutationFn: () => trackOrder(code, phone) })
  const o = track.data
  const current = o ? STEPS.indexOf(o.status as (typeof STEPS)[number]) : -1

  return (
    <div className="container-x max-w-2xl py-12">
      <PackageSearch size={40} className="text-brand" />
      <h1 className="mt-4 text-4xl font-extrabold">Sigue tu pedido</h1>
      <p className="mt-2 text-ink-soft">Ingresa el código que recibiste al comprar y tu número de celular.</p>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); track.mutate() }} className="mt-8 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Código (ej. NT-AB12CD34)" className="input" />
        <input required value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="Celular" className="input" />
        <button disabled={track.isPending} className="btn-primary">{track.isPending ? 'Buscando…' : 'Buscar'}</button>
      </form>
      {track.error && <p className="mt-4 rounded-2xl bg-hot/10 p-4 text-sm font-semibold text-hot">{track.error.message}</p>}

      {o && (
        <div className="mt-8 rounded-3xl bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xl font-bold">{o.code}</p>
            <p className="text-sm text-ink-soft">{new Date(o.createdAt).toLocaleDateString('es')}</p>
          </div>
          {o.status === 'CANCELADO' ? (
            <p className="mt-4 font-semibold text-hot">Este pedido fue cancelado. Si tienes dudas, escríbenos por WhatsApp.</p>
          ) : (
            <ol className="mt-6 grid grid-cols-4 gap-2">
              {STEPS.map((s, i) => (
                <li key={s} className="text-center">
                  <span className={cx('mx-auto grid size-9 place-items-center rounded-full text-sm font-bold', i <= current ? 'bg-mint text-white' : 'bg-line text-ink-soft')}>{i <= current ? <Check size={16} /> : i + 1}</span>
                  <p className={cx('mt-2 text-xs', i <= current ? 'font-semibold' : 'text-ink-soft')}>{s === 'ENVIADO' && o.delivery === 'pickup' ? 'Listo para retirar' : LABELS[s]}</p>
                </li>
              ))}
            </ol>
          )}
          <ul className="mt-6 divide-y divide-line border-t border-line text-sm">
            {o.items.map((it, i) => <li key={i} className="flex justify-between py-2"><span>{it.quantity}× {it.name}</span><span>{money(it.unitPrice * it.quantity)}</span></li>)}
          </ul>
          <p className="mt-2 flex justify-between font-bold"><span>Total</span><span>{money(o.total)}</span></p>
        </div>
      )}
      {o?.status === 'PENDIENTE' && o.paymentMethod !== 'cod' && (
        <div className="mt-6">
          <p className="mb-3 font-semibold">¿Aún no pagaste? Así puedes hacerlo:</p>
          <PaymentInstructions method={o.paymentMethod} total={o.total} code={o.code} />
        </div>
      )}
    </div>
  )
}
