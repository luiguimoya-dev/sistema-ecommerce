import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, RefreshCw } from 'lucide-react'
import { api } from '../../lib/api'
import { cx } from '../../lib/format'
import { useInvalidate } from '../../services/admin'
import { useAdmin } from '../../store/admin'

interface Row { slug: string; label: string; isNew: boolean; priced: boolean; active: boolean; changes: { field: string; before: string; after: string }[]; note?: string }
interface Preview { columns: { index: number; letter: string; sample: string }[]; column?: number; choose: boolean; total: number; rows: Row[]; warnings: string[]; missing: string[]; token: string }

/** Actualizar los productos desde la hoja de Google: primero se revisan los cambios y solo se guarda lo elegido */
export default function SheetSync() {
  const isAdmin = useAdmin((s) => s.user?.role === 'ADMIN')
  const invalidate = useInvalidate()
  const saved = useQuery({ queryKey: ['admin', 'sheet'], queryFn: () => api<{ link: string }>('/api/admin/sheet'), enabled: isAdmin })
  const [draft, setDraft] = useState<string | null>(null)
  const [off, setOff] = useState<Set<string>>(new Set())
  const [publish, setPublish] = useState(true)
  const [stock, setStock] = useState('1')
  const link = draft ?? saved.data?.link ?? ''

  const review = useMutation({
    mutationFn: async (column?: number) => {
      if (link !== saved.data?.link) { await api('/api/admin/sheet', { method: 'PUT', json: { link } }); await saved.refetch(); setDraft(null) }
      return api<Preview>('/api/admin/sheet/preview', { method: 'POST', json: { column } })
    },
    onMutate: () => { apply.reset(); setOff(new Set()) },
  })
  const plan = review.data
  const chosen = plan?.rows.filter((r) => !off.has(r.slug)) ?? []
  const fresh = chosen.filter((r) => r.isNew && r.priced).length
  const apply = useMutation({
    mutationFn: () => api<{ created: number; published: number; updated: number }>('/api/admin/sheet/apply', { method: 'POST', json: { column: plan!.column, token: plan!.token, slugs: chosen.map((r) => r.slug), publish, stock: Number(stock) || 0 } }),
    onSuccess: invalidate,
  })
  const toggle = (slug: string) => setOff((s) => { const n = new Set(s); if (!n.delete(slug)) n.add(slug); return n })

  if (!isAdmin) return <p className="rounded-2xl bg-white p-6 font-semibold">Solo un administrador puede actualizar desde la hoja.</p>
  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <Link to="/admin/productos" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink"><ArrowLeft size={16} />Productos</Link>
        <h1 className="mt-2 text-3xl font-extrabold">Actualizar desde la hoja</h1>
        <p className="text-sm text-ink-soft">Trae laptops, impresoras, monitores y gabinetes con sus precios y datos. A los que ya tienes no les toca el stock, las fotos ni si están visibles.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); review.mutate(undefined) }} className="rounded-3xl bg-white p-6">
        <label className="block text-sm font-semibold" htmlFor="hoja">Enlace de tu hoja de Google</label>
        <p className="mt-1 text-xs text-ink-soft">Abre la hoja en la pestaña de las laptops y copia el enlace del navegador. Debe estar compartida como «Cualquier persona con el enlace».</p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input id="hoja" required type="url" value={link} onChange={(e) => setDraft(e.target.value)} disabled={saved.isLoading} placeholder="https://docs.google.com/spreadsheets/…" className="input min-w-0 flex-1" />
          <button disabled={review.isPending || saved.isLoading} className="btn-brand shrink-0 justify-center"><RefreshCw size={16} className={cx(review.isPending && 'animate-spin')} />{review.isPending ? 'Leyendo la hoja…' : 'Revisar cambios'}</button>
        </div>
        <p className="mt-3 text-xs text-ink-soft">Revisar no cambia nada en la tienda.</p>
      </form>

      {(saved.error ?? review.error) && <p role="alert" className="rounded-2xl bg-hot/10 p-4 text-sm font-semibold text-hot">{(saved.error ?? review.error)!.message}</p>}
      {apply.data && (
        <p role="status" className="flex items-start gap-2 rounded-2xl bg-mint/10 p-4 text-sm font-semibold"><CheckCircle2 size={18} className="shrink-0 text-mint" />
          Listo. {apply.data.updated > 0 && `Se actualizaron ${apply.data.updated}. `}{apply.data.created > 0 && `Se agregaron ${apply.data.created}, ${apply.data.published} ya a la venta. `}El catálogo PDF y las fichas ya usan estos datos.
        </p>
      )}

      {plan && plan.columns.length > 1 && !apply.data && (
        <fieldset className="rounded-3xl bg-white p-6">
          <legend className="sr-only">Columna de precio</legend>
          <p className="font-bold">Tu hoja tiene {plan.columns.length} columnas llamadas «PRECIO OFICIAL». ¿Cuál usa la tienda?</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {plan.columns.map((c) => (
              <label key={c.index} className={cx('flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 text-sm', plan.column === c.index ? 'border-brand bg-brand-soft' : 'border-line')}>
                <input type="radio" name="columna" checked={plan.column === c.index} disabled={review.isPending} onChange={() => review.mutate(c.index)} className="mt-0.5 size-4 shrink-0 accent-brand" />
                <span className="min-w-0"><b>Columna {c.letter}</b><span className="mt-1 block text-ink-soft">{c.sample}</span></span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-soft">{plan.choose && <b className="block text-ink">Elige una para ver también los cambios de tus laptops. </b>}Para que no vuelva a preguntar, borra o renombra en la hoja la columna que ya no uses.</p>
        </fieldset>
      )}

      {plan && !apply.data && !review.isPending && (
        <>
          {plan.warnings.length + plan.missing.length > 0 && (
            <div className="space-y-2 rounded-3xl border border-brand/30 bg-brand-soft p-5 text-sm">
              <p className="flex items-center gap-2 font-bold"><AlertTriangle size={18} className="text-brand" />Revisa esto en tu hoja</p>
              <ul className="list-disc space-y-1 pl-5">
                {plan.warnings.map((w) => <li key={w}>{w}</li>)}
                {plan.missing.length > 0 && <li>Están en la tienda pero no en la hoja (no se tocan): {plan.missing.join(', ')}.</li>}
              </ul>
            </div>
          )}
          {plan.rows.length === 0 ? (
            <p className="flex items-center gap-2 rounded-3xl bg-white p-6 font-semibold"><CheckCircle2 size={20} className="text-mint" />Todo está al día: los {plan.total} productos revisados coinciden con la tienda.</p>
          ) : (
            <>
              <h2 className="text-xl font-bold">{plan.rows.length} de {plan.total} productos tienen cambios</h2>
              <ul className="space-y-3">
                {plan.rows.map((r) => (
                  <li key={r.slug} className={cx('rounded-3xl bg-white p-5', off.has(r.slug) && 'opacity-50')}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={!off.has(r.slug)} onChange={() => toggle(r.slug)} className="mt-1 size-5 shrink-0 accent-brand" />
                      <span className="min-w-0 font-semibold">{r.label}
                        {r.isNew ? <span className="ml-2 rounded-full bg-brand-soft px-2 py-0.5 text-xs whitespace-nowrap text-brand-dark">Nuevo</span> : !r.active && <span className="ml-2 rounded-full bg-line px-2 py-0.5 text-xs">Oculto</span>}
                      </span>
                    </label>
                    {r.note && <p className="mt-2 flex gap-2 text-sm font-semibold text-brand-dark sm:pl-8"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{r.note}</p>}
                    <dl className="mt-3 divide-y divide-line text-sm sm:pl-8">
                      {r.changes.map((c) => (
                        <div key={c.field} className="grid gap-1 py-2 sm:grid-cols-[170px_1fr]">
                          <dt className="text-ink-soft">{c.field}</dt>
                          <dd className="flex min-w-0 flex-wrap items-center gap-x-2 [overflow-wrap:anywhere]">
                            {!r.isNew && <><span className="text-ink-soft">{c.before || 'vacío'}</span><ArrowRight size={14} className="shrink-0 text-brand" /></>}
                            <b>{c.after || 'se quita'}</b>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
              {apply.error && <p role="alert" className="rounded-2xl bg-hot/10 p-4 text-sm font-semibold text-hot">{apply.error.message}</p>}
              <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-[#eaf3fa] py-4">
                {fresh > 0 && (
                  <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                    <label className="flex cursor-pointer items-center gap-2 font-semibold"><input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="size-5 accent-brand" />Poner a la venta {fresh === 1 ? 'el nuevo' : `los ${fresh} nuevos`}</label>
                    {publish && <label className="flex items-center gap-2">con stock de <input type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value)} className="w-20 rounded-lg border border-line bg-white px-2 py-1.5 tabular-nums outline-none focus:border-brand" /> cada uno</label>}
                  </div>
                )}
                <button onClick={() => apply.mutate()} disabled={!chosen.length || apply.isPending} className="btn-primary disabled:opacity-50">{apply.isPending ? 'Guardando…' : `Aplicar a ${chosen.length} ${chosen.length === 1 ? 'producto' : 'productos'}`}</button>
                <span className="text-sm text-ink-soft">Quita la marca de los que no quieras.</span>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
