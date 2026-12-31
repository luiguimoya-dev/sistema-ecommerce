import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MessageCircle, Search, X, MapPin, Store } from 'lucide-react'
import { ORDER_STATUS, PAYMENT_LABEL, useAdminOrders, useSetOrderStatus } from '../../services/admin'
import { cx, money } from '../../lib/format'
import { STORE } from '../../config/store'
import type { Order, OrderStatus } from '../../types'
import { Pager } from './Products'

const FLOW: OrderStatus[] = ['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO']

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const status = params.get('estado') ?? undefined
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const { data, isLoading, error, refetch } = useAdminOrders({ status, q: q || undefined, page })
  const open = data?.items.find((o) => o.id === openId)

  const setStatus = (s?: string) => { setPage(1); setParams(s ? { estado: s } : {}) }

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">Pedidos</h1>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setStatus()} className={cx('chip', !status && 'chip-on')}>Todos</button>
        {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cx('chip', status === s && 'chip-on')}>{ORDER_STATUS[s].label}</button>
        ))}
        <label className="relative ml-auto w-full sm:w-72">
          <Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Código, cliente, celular…" className="input rounded-full py-2.5 pl-10" />
        </label>
      </div>

      <div className="overflow-x-auto rounded-3xl bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line text-left text-ink-soft">
            <tr><th className="p-4 font-medium">Pedido</th><th className="p-4 font-medium">Cliente</th><th className="p-4 font-medium">Entrega</th><th className="p-4 font-medium">Pago</th><th className="p-4 text-right font-medium">Total</th><th className="p-4 font-medium">Estado</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {isLoading && <tr><td colSpan={6} className="p-8 text-center text-ink-soft">Cargando…</td></tr>}
            {error && !data && <tr><td colSpan={6} className="p-8 text-center"><p className="font-semibold text-hot">{error.message}</p><button onClick={() => refetch()} className="chip mt-3">Reintentar</button></td></tr>}
            {data?.items.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-ink-soft">No hay pedidos con estos filtros.</td></tr>}
            {data?.items.map((o) => (
              <tr key={o.id} onClick={() => setOpenId(o.id)} className="cursor-pointer hover:bg-paper">
                <td className="p-4"><p className="font-semibold">{o.code}</p><p className="text-xs text-ink-soft">{new Date(o.createdAt).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' })}</p></td>
                <td className="p-4"><p className="font-medium">{o.customerName}</p><p className="text-xs text-ink-soft">{o.phone}</p></td>
                <td className="p-4">{o.delivery === 'pickup' ? 'Retiro en tienda' : o.city}</td>
                <td className="p-4">{PAYMENT_LABEL[o.paymentMethod]}</td>
                <td className="p-4 text-right font-semibold tabular-nums">{money(o.total)}</td>
                <td className="p-4"><StatusPill status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} total={data.total} pageSize={data.pageSize} onChange={setPage} />}
      {open && <OrderDrawer order={open} onClose={() => setOpenId(null)} />}
    </div>
  )
}

export const StatusPill = ({ status }: { status: OrderStatus }) => (
  <span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', ORDER_STATUS[status].tone)}>{ORDER_STATUS[status].label}</span>
)

function OrderDrawer({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const setStatus = useSetOrderStatus()
  const phone = o.phone.replace(/\D/g, '')
  const change = (status: OrderStatus) => {
    if (status === 'CANCELADO' && !confirm(`¿Cancelar el pedido ${o.code}? El stock se devolverá al inventario y no se podrá reabrir.`)) return
    setStatus.mutate({ id: o.id, status })
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-paper">
        <div className="flex items-center justify-between border-b border-line bg-white p-5">
          <div><p className="font-display text-xl font-bold">{o.code}</p><p className="text-xs text-ink-soft">{new Date(o.createdAt).toLocaleString('es')}</p></div>
          <button onClick={onClose} aria-label="Cerrar"><X /></button>
        </div>
        <div className="space-y-5 p-5">
          <section className="rounded-2xl bg-white p-4">
            <p className="mb-3 text-sm font-semibold">Estado</p>
            {o.status === 'CANCELADO' ? <StatusPill status="CANCELADO" /> : (
              <>
                <div className="flex flex-wrap gap-2">
                  {FLOW.map((s) => (
                    <button key={s} disabled={setStatus.isPending} onClick={() => change(s)} className={cx('chip', o.status === s && 'chip-on')}>{ORDER_STATUS[s].label}</button>
                  ))}
                </div>
                <button onClick={() => change('CANCELADO')} disabled={setStatus.isPending} className="mt-3 text-sm font-semibold text-hot">Cancelar pedido</button>
              </>
            )}
            {setStatus.error && <p className="mt-2 text-sm font-semibold text-hot">{setStatus.error.message}</p>}
          </section>

          <section className="space-y-1 rounded-2xl bg-white p-4 text-sm">
            <p className="mb-2 font-semibold">Cliente</p>
            <p>{o.customerName}</p>
            <p className="text-ink-soft">{o.phone} · {o.email}</p>
            {o.taxId && <p className="text-ink-soft">NIT/CI: {o.taxId}</p>}
            <a href={`https://wa.me/${phone.length <= 8 ? `${STORE.phoneCountryCode}${phone}` : phone}?text=${encodeURIComponent(`Hola ${o.customerName}, te escribimos de la tienda por tu pedido ${o.code}.`)}`} target="_blank" rel="noreferrer" className="btn-ghost mt-3 py-2"><MessageCircle size={16} className="text-mint" />Escribir por WhatsApp</a>
          </section>

          <section className="rounded-2xl bg-white p-4 text-sm">
            <p className="mb-2 flex items-center gap-2 font-semibold">{o.delivery === 'pickup' ? <><Store size={16} />Retiro en tienda</> : <><MapPin size={16} />Envío a domicilio</>}</p>
            {o.delivery === 'ship' && <p className="text-ink-soft">{o.address}, {o.zone}, {o.city}</p>}
            <p className="mt-2">Pago: <b>{PAYMENT_LABEL[o.paymentMethod]}</b></p>
            {o.notes && <p className="mt-2 rounded-xl bg-paper p-3">“{o.notes}”</p>}
          </section>

          <section className="rounded-2xl bg-white p-4 text-sm">
            <p className="mb-2 font-semibold">Productos</p>
            <ul className="divide-y divide-line">
              {o.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-3 py-2">
                  <div><p>{i.quantity}× {i.name}</p><p className="text-xs text-ink-soft">{Object.values(i.selections).join(' · ')}</p></div>
                  <span className="tabular-nums">{money(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-line pt-2">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between text-mint"><dt>Descuento combos</dt><dd>-{money(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Envío</dt><dd>{o.shipping ? money(o.shipping) : o.delivery === 'pickup' ? 'Retiro en tienda' : 'Por coordinar'}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
            </dl>
          </section>
        </div>
      </aside>
    </div>
  )
}
