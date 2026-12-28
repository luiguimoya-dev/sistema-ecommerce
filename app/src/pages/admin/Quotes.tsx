import { useState } from 'react'
import { MessageCircle, Search, Trash2, X } from 'lucide-react'
import { cx, money } from '../../lib/format'
import { STORE } from '../../config/store'
import { PARTS, QUOTE_STATUS, quoteCode, useCotizador, useQuotes, useSellers, type Quote, type QuoteStatus } from '../../services/cotizador'
import { useAdmin } from '../../store/admin'
import { Pager } from './Products'

const title = (q: Quote) => (q.type === 'laptop' ? q.items.map((i) => i.name).join(', ') || 'Productos de la tienda' : `PC ${q.buildName || 'a medida'}`)

/** Cotizaciones que hacen los vendedores en la app */
export default function Quotes() {
  const [status, setStatus] = useState<string>()
  const [seller, setSeller] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [openId, setOpenId] = useState<string | null>(null)
  const { data, isLoading, error, refetch } = useQuotes({ status, seller: seller || undefined, q: q || undefined, page })
  const { data: sellers = [] } = useSellers()
  const open = data?.items.find((x) => x.id === openId)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">Cotizaciones</h1>
        <p className="text-sm text-ink-soft">Lo que cotizan tus vendedores en la app aparece aquí cuando su equipo tiene internet.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => { setStatus(undefined); setPage(1) }} className={cx('chip', !status && 'chip-on')}>Todas</button>
        {Object.entries(QUOTE_STATUS).map(([k, s]) => (
          <button key={k} onClick={() => { setStatus(k); setPage(1) }} className={cx('chip', status === k && 'chip-on')}>{s.label}</button>
        ))}
        <div className="flex w-full flex-wrap gap-2 lg:ml-auto lg:w-auto">
          <select value={seller} onChange={(e) => { setSeller(e.target.value); setPage(1) }} aria-label="Vendedor" className="input w-full rounded-full py-2.5 sm:w-52">
            <option value="">Todos los vendedores</option>
            {sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <label className="relative w-full sm:w-64">
            <Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Número, cliente, celular…" className="input rounded-full py-2.5 pl-10" />
          </label>
        </div>
      </div>

      {error && !data && <div className="rounded-3xl bg-white p-8 text-center"><p className="font-semibold text-hot">{error.message}</p><button onClick={() => refetch()} className="chip mt-3">Reintentar</button></div>}
      {isLoading && <div className="h-64 animate-pulse rounded-3xl bg-white" />}
      {data?.items.length === 0 && (
        <p className="rounded-3xl bg-white p-8 text-center text-ink-soft">{status || seller || q ? 'No hay cotizaciones con estos filtros.' : 'Todavía no hay cotizaciones. Crea a tus vendedores en «App y vendedores» para empezar.'}</p>
      )}
      {!!data?.items.length && (
        <ul className="divide-y divide-line overflow-hidden rounded-3xl bg-white">
          {data.items.map((x) => (
            <li key={x.id}>
              <button onClick={() => setOpenId(x.id)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 p-4 text-left text-sm hover:bg-paper md:grid-cols-[125px_1fr_1.5fr_auto_90px]">
                <span><b className="block">{quoteCode(x.number)}</b><span className="text-xs text-ink-soft">{new Date(x.createdAt).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' })}</span></span>
                <b className="text-right tabular-nums md:order-4">{money(x.total)}</b>
                <span className="min-w-0"><span className="line-clamp-2 font-medium">{x.customerName || 'Sin nombre'}</span><span className="block truncate text-xs text-ink-soft">{x.phone}</span></span>
                <span className="justify-self-end md:order-5"><StatusPill status={x.status} /></span>
                <span className="col-span-2 min-w-0 md:order-3 md:col-span-1"><span className="line-clamp-2">{x.type === 'escritorio' && x.quantity > 1 ? `${x.quantity} × ` : ''}{title(x)}</span><span className="block truncate text-xs text-ink-soft">{x.sellerName}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!!data?.items.length && <Pager page={page} total={data.total} pageSize={data.pageSize} onChange={setPage} />}
      {open && <QuoteDrawer key={open.id} quote={open} onClose={() => setOpenId(null)} />}
    </div>
  )
}

const StatusPill = ({ status }: { status: QuoteStatus }) => (
  <span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', QUOTE_STATUS[status].tone)}>{QUOTE_STATUS[status].label}</span>
)

function QuoteDrawer({ quote: q, onClose }: { quote: Quote; onClose: () => void }) {
  const isAdmin = useAdmin((s) => s.user?.role === 'ADMIN')
  const save = useCotizador('quotes')
  const phone = q.phone.replace(/\D/g, '')
  const pc = q.type === 'escritorio'
  const remove = () => {
    if (confirm(`¿Borrar la cotización ${quoteCode(q.number)}? También se borrará de la app del vendedor.`)) save.mutate({ path: `quotes/${q.id}`, method: 'DELETE' }, { onSuccess: onClose })
  }
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-paper">
        <div className="flex items-center justify-between border-b border-line bg-white p-5">
          <div><p className="font-display text-xl font-bold">{quoteCode(q.number)}</p><p className="text-xs text-ink-soft">{new Date(q.createdAt).toLocaleString('es-BO', { dateStyle: 'long', timeStyle: 'short' })}</p></div>
          <button onClick={onClose} aria-label="Cerrar"><X /></button>
        </div>
        <div className="space-y-5 p-5">
          <section className="rounded-2xl bg-white p-4">
            <p className="mb-3 text-sm font-semibold">Estado</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(QUOTE_STATUS) as QuoteStatus[]).map((s) => (
                <button key={s} disabled={save.isPending} onClick={() => save.mutate({ path: `quotes/${q.id}`, method: 'PATCH', json: { status: s } })} className={cx('chip', q.status === s && 'chip-on')}>{QUOTE_STATUS[s].label}</button>
              ))}
            </div>
            {save.error && <p className="mt-2 text-sm font-semibold text-hot">{save.error.message}</p>}
          </section>

          <section className="space-y-1 rounded-2xl bg-white p-4 text-sm">
            <p className="mb-2 font-semibold">Cliente</p>
            <p>{q.customerName || 'Sin nombre'}</p>
            {q.phone && <p className="text-ink-soft">{q.phone}</p>}
            <p className="text-ink-soft">Atendió: {q.sellerName || 'sin nombre'}{q.storeName && `, ${q.storeName}`}</p>
            {phone.length >= 7 && (
              <a href={`https://wa.me/${phone.length <= 8 ? `${STORE.phoneCountryCode}${phone}` : phone}?text=${encodeURIComponent(`Hola ${q.customerName}, te escribimos de ${STORE.name} por tu cotización ${quoteCode(q.number)}.`)}`} target="_blank" rel="noreferrer" className="btn-ghost mt-3 py-2"><MessageCircle size={16} className="text-brand" />Escribir por WhatsApp</a>
            )}
          </section>

          <section className="rounded-2xl bg-white p-4 text-sm">
            <p className="font-semibold">{pc ? `PC ${q.buildName || 'a medida'}` : 'Productos'}</p>
            <ul className="mt-2 divide-y divide-line">
              {q.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-3 py-2">
                  <div><p className="text-xs text-ink-soft">{i.type === 'laptop' ? 'Producto de la tienda' : PARTS[i.type]}</p><p>{i.quantity > 1 && `${i.quantity} × `}{i.name}</p>{i.detail && <p className="text-xs text-ink-soft">{i.detail}</p>}</div>
                  <span className="shrink-0 tabular-nums">{i.price ? `${i.price > 0 && q.basePrice ? '+ ' : i.price < 0 ? '− ' : ''}${money(Math.abs(i.price * i.quantity))}` : pc ? 'Incluido' : ''}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-line pt-2">
              {q.basePrice > 0 && <div className="flex justify-between"><dt>Equipo base</dt><dd>{money(q.basePrice)}</dd></div>}
              {pc && q.quantity > 1 && <div className="flex justify-between"><dt>Cantidad de equipos</dt><dd>× {q.quantity}</dd></div>}
              {q.discount > 0 && <div className="flex justify-between"><dt>Descuento</dt><dd>− {money(q.discount)}</dd></div>}
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{money(q.total)}</dd></div>
            </dl>
            <p className="mt-2 text-xs text-ink-soft">Válida {q.validDays} días · Garantía {q.warrantyMonths} meses</p>
            {q.notes && <p className="mt-3 rounded-xl bg-paper p-3 whitespace-pre-line">{q.notes}</p>}
          </section>
          {isAdmin && <button onClick={remove} disabled={save.isPending} className="flex items-center gap-2 text-sm font-semibold text-hot"><Trash2 size={16} />Borrar cotización</button>}
        </div>
      </aside>
    </div>
  )
}
