import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, MessageSquareText, Mail } from 'lucide-react'
import { ORDER_STATUS, useStats, type Stats } from '../../services/admin'
import { cx, money } from '../../lib/format'
import type { OrderStatus } from '../../types'

export default function Dashboard() {
  const { data: s, isLoading, error } = useStats()
  if (error) return <p className="rounded-2xl bg-hot/10 p-4 font-semibold text-hot">{error.message}</p>
  if (isLoading || !s) return <div className="h-96 animate-pulse rounded-3xl bg-white" />

  const pending = s.byStatus.PENDIENTE ?? 0
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Panel</h1>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="Ventas totales" value={money(s.revenue)} hint="sin pedidos cancelados" />
        <Kpi label="Pedidos" value={String(s.orders)} hint="válidos" />
        <Kpi label="Ticket promedio" value={money(s.avgTicket)} hint="por pedido" />
        <Link to="/admin/pedidos?estado=PENDIENTE" className="block">
          <Kpi label="Por atender" value={String(pending)} hint="pedidos pendientes" alert={pending > 0} />
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-3xl bg-white p-6">
          <SalesChart daily={s.daily} />
        </section>
        <section className="rounded-3xl bg-white p-6">
          <h2 className="mb-4 text-lg font-bold">Pedidos por estado</h2>
          <ul className="space-y-2">
            {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((k) => (
              <li key={k}>
                <Link to={`/admin/pedidos?estado=${k}`} className="flex items-center justify-between rounded-xl px-3 py-2 hover:bg-paper">
                  <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-semibold', ORDER_STATUS[k].tone)}>{ORDER_STATUS[k].label}</span>
                  <span className="font-display text-lg font-bold tabular-nums">{s.byStatus[k] ?? 0}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-3xl bg-white p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><AlertTriangle size={18} className="text-hot" />Stock bajo</h2>
          {s.lowStock.length === 0 ? <p className="text-sm text-ink-soft">Todo el inventario está en niveles sanos.</p> : (
            <ul className="divide-y divide-line text-sm">
              {s.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between py-2">
                  <Link to={`/admin/productos/${p.id}`} className="truncate hover:text-brand">{p.name}</Link>
                  <span className={cx('ml-2 shrink-0 rounded-full px-2 py-0.5 text-xs font-bold', p.stock === 0 ? 'bg-hot text-white' : 'bg-hot/10 text-hot')}>{p.stock === 0 ? 'Agotado' : `${p.stock} u.`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-3xl bg-white p-6">
          <h2 className="mb-4 text-lg font-bold">Más vendidos</h2>
          {s.topProducts.length === 0 ? <p className="text-sm text-ink-soft">Aún no hay ventas registradas.</p> : (
            <ol className="space-y-2 text-sm">
              {s.topProducts.map((t, i) => (
                <li key={t.productId} className="flex items-center gap-3"><span className="w-4 text-ink-soft">{i + 1}</span><span className="flex-1 truncate">{t.name}</span><span className="font-semibold tabular-nums">{t.units} u.</span></li>
              ))}
            </ol>
          )}
        </section>
        <section className="space-y-3">
          <Link to="/admin/resenas" className="flex items-center gap-4 rounded-3xl bg-white p-6 hover:shadow-soft">
            <MessageSquareText className="text-brand" />
            <div className="flex-1"><p className="font-display text-2xl font-bold">{s.pendingReviews}</p><p className="text-sm text-ink-soft">reseñas por moderar</p></div>
            <ArrowRight size={18} />
          </Link>
          <Link to="/admin/suscriptores" className="flex items-center gap-4 rounded-3xl bg-white p-6 hover:shadow-soft">
            <Mail className="text-brand" />
            <div className="flex-1"><p className="font-display text-2xl font-bold">{s.subscribers}</p><p className="text-sm text-ink-soft">suscriptores al boletín</p></div>
            <ArrowRight size={18} />
          </Link>
        </section>
      </div>
    </div>
  )
}

function Kpi({ label, value, hint, alert }: { label: string; value: string; hint: string; alert?: boolean }) {
  return (
    <div className={cx('rounded-3xl p-5', alert ? 'bg-ink text-white' : 'bg-white')}>
      <p className={cx('text-sm', alert ? 'text-white/70' : 'text-ink-soft')}>{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
      <p className={cx('text-xs', alert ? 'text-white/60' : 'text-ink-soft')}>{hint}</p>
    </div>
  )
}

/** Barras de ventas diarias (14 días). Una serie: un solo color, sin leyenda, tooltip al pasar. */
function SalesChart({ daily }: { daily: Stats['daily'] }) {
  const [hover, setHover] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const max = Math.max(...daily.map((d) => d.total), 1)
  const total = daily.reduce((s, d) => s + d.total, 0)
  const ordersCount = daily.reduce((s, d) => s + d.orders, 0)
  const fmtDay = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short' })

  return (
    <div>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">Ventas de los últimos 14 días</h2>
          <p className="text-sm text-ink-soft">{money(total)} en {ordersCount} pedido{ordersCount === 1 ? '' : 's'}</p>
        </div>
        <button onClick={() => setTable(!table)} className="chip text-xs">{table ? 'Ver gráfico' : 'Ver tabla'}</button>
      </div>
      {table ? (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-ink-soft"><th className="py-1 font-medium">Día</th><th className="py-1 text-right font-medium">Pedidos</th><th className="py-1 text-right font-medium">Ventas</th></tr></thead>
          <tbody className="divide-y divide-line">{daily.map((d) => <tr key={d.date}><td className="py-1.5">{fmtDay(d.date)}</td><td className="text-right tabular-nums">{d.orders}</td><td className="text-right tabular-nums">{money(d.total)}</td></tr>)}</tbody>
        </table>
      ) : (
        <div className="relative">
          <div className="flex h-48 items-end gap-[2px] border-b border-line" onMouseLeave={() => setHover(null)}>
            {daily.map((d, i) => (
              <div key={d.date} className="relative flex h-full flex-1 cursor-default items-end" onMouseEnter={() => setHover(i)}>
                <div
                  className={cx('w-full rounded-t-[4px] transition-opacity', hover !== null && hover !== i ? 'opacity-40' : '')}
                  style={{ height: d.total ? `${Math.max(2, (d.total / max) * 100)}%` : 0, background: 'var(--color-brand)' }}
                />
              </div>
            ))}
          </div>
          {hover !== null && (
            <div className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-xs whitespace-nowrap text-white shadow-lift" style={{ left: `${((hover + 0.5) / daily.length) * 100}%` }}>
              <p className="font-semibold">{fmtDay(daily[hover].date)}</p>
              <p>{money(daily[hover].total)} · {daily[hover].orders} pedido{daily[hover].orders === 1 ? '' : 's'}</p>
            </div>
          )}
          <div className="mt-2 flex justify-between text-[11px] text-ink-soft">
            <span>{fmtDay(daily[0].date)}</span><span>{fmtDay(daily[daily.length - 1].date)}</span>
          </div>
        </div>
      )}
    </div>
  )
}
