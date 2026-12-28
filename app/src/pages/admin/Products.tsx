import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, RefreshCw, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { useAdminProducts, usePatchProduct } from '../../services/admin'
import { useCategories } from '../../services/catalog'
import { cx, money } from '../../lib/format'
import { ProductImage } from '../../components/ProductCard'
import type { Product } from '../../types'

export default function Products() {
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const { data: cats = [] } = useCategories()
  const { data, isLoading, error, refetch } = useAdminProducts({ q: q || undefined, category: category || undefined, status, page })

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Productos</h1>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/productos/hoja" className="btn-ghost"><RefreshCw size={16} />Actualizar desde la hoja</Link>
          <Link to="/admin/productos/nuevo" className="btn-brand"><Plus size={16} />Nuevo producto</Link>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="relative w-full sm:w-72">
          <Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Buscar por nombre, modelo…" className="input rounded-full py-2.5 pl-10" />
        </label>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className="chip outline-none">
          <option value="">Todas las categorías</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {[['all', 'Todos'], ['active', 'Publicados'], ['low', 'Stock bajo'], ['archived', 'Archivados']].map(([v, l]) => (
          <button key={v} onClick={() => { setStatus(v); setPage(1) }} className={cx('chip', status === v && 'chip-on')}>{l}</button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-3xl bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line text-left text-ink-soft">
            <tr><th className="p-4 font-medium">Producto</th><th className="hidden p-4 font-medium lg:table-cell">Modelo y características</th><th className="p-4 font-medium">Categoría</th><th className="p-4 text-right font-medium">Precio</th><th className="p-4 font-medium">Stock</th><th className="p-4 font-medium">Visible</th><th className="p-4" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {isLoading && <tr><td colSpan={7} className="p-8 text-center text-ink-soft">Cargando…</td></tr>}
            {error && !data && <tr><td colSpan={7} className="p-8 text-center"><p className="font-semibold text-hot">{error.message}</p><button onClick={() => refetch()} className="chip mt-3">Reintentar</button></td></tr>}
            {data?.items.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-ink-soft">Sin resultados.</td></tr>}
            {data?.items.map((p) => <Row key={p.id} p={p} catName={cats.find((c) => c.id === p.category)?.name ?? p.category} />)}
          </tbody>
        </table>
      </div>
      {data && <Pager page={page} total={data.total} pageSize={data.pageSize} onChange={setPage} />}
    </div>
  )
}

/** Lo que distingue a un producto de otro parecido: procesador, RAM, disco… o sus primeros datos si no es una computadora */
function summary(p: Product) {
  const s = p.specs
  const device = [s.Procesador, [s['Memoria RAM'], s['Tipo de RAM']].filter(Boolean).join(' '), s.Almacenamiento, s['Tarjeta gráfica'], s.Pantalla].filter(Boolean)
  const list = s.Procesador ? device : p.highlights.length ? p.highlights : Object.entries(s).filter(([k]) => k !== 'Modelo').slice(0, 4).map(([, v]) => v)
  return list.join(' · ')
}

function Row({ p, catName }: { p: Product; catName: string }) {
  const patch = usePatchProduct()
  const model = p.specs.Modelo
  const features = summary(p)
  const [stock, setStock] = useState(String(p.stock))
  const dirty = Number(stock) !== p.stock
  const saveStock = () => { if (dirty && stock !== '' && Number(stock) >= 0) patch.mutate({ id: p.id, stock: Number(stock) }) }

  return (
    <tr className={cx(!p.active && 'opacity-50')}>
      <td className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-12 shrink-0 overflow-hidden rounded-xl"><ProductImage product={p} /></div>
          <div className="min-w-0"><p className="truncate font-semibold">{p.name}</p><p className="text-xs text-ink-soft">{p.brand}</p>
            <div className="mt-1 text-xs lg:hidden">{model && <p className="font-semibold text-brand-dark">{model}</p>}<p className="max-w-64 text-ink-soft">{features}</p></div>
          </div>
        </div>
      </td>
      <td className="hidden max-w-md p-4 lg:table-cell">
        {model && <p className="font-semibold text-brand-dark">{model}</p>}
        <p className="text-xs leading-relaxed text-ink-soft">{features || (model ? '' : 'Sin características')}</p>
      </td>
      <td className="p-4">{catName}</td>
      <td className="p-4 text-right tabular-nums">{money(p.price)}{p.costUsd != null && <span className="block text-xs text-ink-soft">{p.costUsd} USD{p.marginPct != null ? ` · ${p.marginPct} %` : ''}</span>}</td>
      <td className="p-4">
        <div className="flex items-center gap-2">
          <input type="number" min={0} value={stock} onChange={(e) => setStock(e.target.value)} onBlur={saveStock} onKeyDown={(e) => e.key === 'Enter' && saveStock()}
            aria-label={`Stock de ${p.name}`} className={cx('w-20 rounded-lg border px-2 py-1.5 text-sm tabular-nums outline-none focus:border-brand', p.stock <= 5 ? 'border-hot/40 text-hot' : 'border-line')} />
          {patch.isPending && <span className="text-xs text-ink-soft">…</span>}
          {patch.isSuccess && !dirty && <span className="text-xs text-mint">✓</span>}
        </div>
      </td>
      <td className="p-4">
        <button onClick={() => patch.mutate({ id: p.id, active: !p.active })} role="switch" aria-checked={p.active} aria-label="Publicado"
          className={cx('relative h-6 w-11 rounded-full transition', p.active ? 'bg-mint' : 'bg-line')}>
          <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', p.active ? 'left-[22px]' : 'left-0.5')} />
        </button>
      </td>
      <td className="p-4 text-right"><Link to={`/admin/productos/${p.id}`} className="font-semibold text-brand hover:underline">Editar</Link></td>
    </tr>
  )
}

export function Pager({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages <= 1) return <p className="text-sm text-ink-soft">{total} resultado{total === 1 ? '' : 's'}</p>
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-soft">{total} resultados · página {page} de {pages}</span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onChange(page - 1)} className="chip disabled:opacity-40" aria-label="Anterior"><ChevronLeft size={16} /></button>
        <button disabled={page >= pages} onClick={() => onChange(page + 1)} className="chip disabled:opacity-40" aria-label="Siguiente"><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}
