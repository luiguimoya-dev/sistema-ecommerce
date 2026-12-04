import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { useAdminReviews, useModerateReview, useSubscribers } from '../../services/admin'
import { cx } from '../../lib/format'
import { Stars } from '../../components/ui'
import { Pager } from './Products'

export function Reviews() {
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const { data, isLoading } = useAdminReviews({ status, page })
  const moderate = useModerateReview()

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold">Reseñas</h1>
      <p className="text-sm text-ink-soft">Las reseñas que escriben los clientes no se publican hasta que las apruebes. La valoración del producto se recalcula automáticamente.</p>
      <div className="flex gap-2">
        {[['pending', 'Por moderar'], ['approved', 'Publicadas'], ['all', 'Todas']].map(([v, l]) => (
          <button key={v} onClick={() => { setStatus(v); setPage(1) }} className={cx('chip', status === v && 'chip-on')}>{l}</button>
        ))}
      </div>
      {isLoading && <div className="h-40 animate-pulse rounded-3xl bg-white" />}
      {data?.items.length === 0 && <p className="rounded-3xl bg-white p-8 text-center text-ink-soft">No hay reseñas en esta sección.</p>}
      <div className="space-y-3">
        {data?.items.map((r) => (
          <article key={r.id} className="rounded-3xl bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Stars rating={r.rating} />
              <Link to={`/producto/${r.product.slug}`} target="_blank" className="text-xs font-semibold text-brand hover:underline">{r.product.name}</Link>
            </div>
            <p className="mt-2 font-semibold">{r.title}</p>
            <p className="mt-1 text-sm text-ink-soft">{r.body}</p>
            <p className="mt-2 text-xs text-ink-soft">{r.author} · {new Date(r.createdAt).toLocaleDateString('es')} {r.approved && <span className="ml-1 font-semibold text-mint">Publicada</span>}</p>
            <div className="mt-3 flex gap-2">
              {!r.approved && <button disabled={moderate.isPending} onClick={() => moderate.mutate({ id: r.id, action: 'approve' })} className="btn-brand px-4 py-2">Aprobar</button>}
              {r.approved && <button disabled={moderate.isPending} onClick={() => moderate.mutate({ id: r.id, action: 'hide' })} className="btn-ghost px-4 py-2">Ocultar</button>}
              <button disabled={moderate.isPending} onClick={() => confirm('¿Eliminar esta reseña definitivamente?') && moderate.mutate({ id: r.id, action: 'delete' })} className="btn px-4 py-2 text-hot hover:bg-hot/10">Eliminar</button>
            </div>
          </article>
        ))}
      </div>
      {data && <Pager page={page} total={data.total} pageSize={data.pageSize} onChange={setPage} />}
    </div>
  )
}

export function Subscribers() {
  const { data = [], isLoading } = useSubscribers()
  const exportCsv = () => {
    const csv = 'email,fecha\n' + data.map((s) => `${s.email},${s.createdAt.slice(0, 10)}`).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `suscriptores-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Suscriptores</h1>
        <button onClick={exportCsv} disabled={!data.length} className="btn-ghost"><Download size={16} />Exportar CSV</button>
      </div>
      <p className="text-sm text-ink-soft">Personas que pidieron el cupón de bienvenida. Exporta la lista para enviarles el cupón y tus campañas (Mailchimp, Brevo, etc.).</p>
      <div className="overflow-hidden rounded-3xl bg-white">
        {isLoading ? <div className="h-40 animate-pulse" /> : data.length === 0 ? <p className="p-8 text-center text-ink-soft">Aún no hay suscriptores.</p> : (
          <ul className="divide-y divide-line text-sm">
            {data.map((s) => <li key={s.id} className="flex justify-between p-4"><span>{s.email}</span><span className="text-ink-soft">{new Date(s.createdAt).toLocaleDateString('es')}</span></li>)}
          </ul>
        )}
      </div>
    </div>
  )
}
