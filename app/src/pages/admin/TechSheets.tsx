import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Eye, EyeOff, Search } from 'lucide-react'
import { useAllAdminProducts } from '../../services/admin'
import { useCategories } from '../../services/catalog'
import { ProductImage } from '../../components/ProductCard'
import TechSheetDialog from '../../components/TechSheet'
import { defaultSelections } from '../../store/shop'
import { sheetMissing } from '../../lib/techSheet'
import { downloadSheets, type SheetFormat } from '../../lib/sheetPdf'
import { cx } from '../../lib/format'
import type { Product } from '../../types'

const FORMATS: { id: SheetFormat; title: string; hint: string }[] = [
  { id: 'carta', title: '2 por hoja carta', hint: 'Para imprimir: una arriba y otra abajo' },
  { id: 'ficha', title: '1 por página', hint: 'Tamaño 12 × 15 cm, ideal para enviar' },
]

/** Descargar las fichas técnicas: todas o las que el administrador elija */
export default function TechSheets() {
  const { data: products, isLoading, error, refetch } = useAllAdminProducts()
  const { data: cats = [] } = useCategories()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'hidden'>('all')
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [format, setFormat] = useState<SheetFormat>('carta')
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [fail, setFail] = useState('')
  const [view, setView] = useState<Product | null>(null)

  const all = useMemo(() => products ?? [], [products])
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return all.filter((p) =>
      (!category || p.category === category) &&
      (status === 'all' || p.active === (status === 'active')) &&
      words.every((w) => `${p.name} ${p.brand} ${p.specs.Modelo ?? ''} ${p.specs.Procesador ?? ''}`.toLowerCase().includes(w)))
  }, [all, q, category, status])
  const chosen = all.filter((p) => picked.has(p.id))
  const hiddenChosen = chosen.filter((p) => !p.active).length
  const allShown = shown.length > 0 && shown.every((p) => picked.has(p.id))
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(window.location.hostname)

  const toggle = (ids: string[], on: boolean) => setPicked((prev) => {
    const next = new Set(prev)
    for (const id of ids) if (on) next.add(id); else next.delete(id)
    return next
  })
  const download = async (list: Product[]) => {
    setFail('')
    setProgress({ done: 0, total: list.length })
    try {
      await downloadSheets(list, format, (done) => setProgress({ done, total: list.length }))
    } catch {
      setFail('No se pudo crear el archivo. Revisa tu conexión e intenta de nuevo, o elige menos fichas.')
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="space-y-5 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Fichas técnicas</h1>
          <p className="text-sm text-ink-soft">Marca los productos que quieras o descarga todas en un solo PDF.</p>
        </div>
        <button disabled={!all.length || !!progress} onClick={() => download(all)} className="btn-brand disabled:opacity-50"><Download size={16} />Descargar todas ({all.length})</button>
      </div>

      <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Formato del PDF">
        {FORMATS.map((f) => (
          <button key={f.id} role="radio" aria-checked={format === f.id} onClick={() => setFormat(f.id)}
            className={cx('rounded-2xl border-2 bg-white px-4 py-3 text-left transition', format === f.id ? 'border-brand' : 'border-transparent hover:border-line')}>
            <span className="block text-sm font-bold">{f.title}</span>
            <span className="block text-xs text-ink-soft">{f.hint}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <label className="relative w-full sm:w-72">
          <Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, marca…" className="input rounded-full py-2.5 pl-10" />
        </label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoría" className="chip outline-none">
          <option value="">Todas las categorías</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {([['all', 'Todos'], ['active', 'Publicados'], ['hidden', 'Ocultos']] as const).map(([v, l]) => (
          <button key={v} onClick={() => setStatus(v)} className={cx('chip', status === v && 'chip-on')}>{l}</button>
        ))}
      </div>

      {fail && <p role="alert" className="rounded-2xl bg-hot/10 p-3 text-sm font-semibold text-hot">{fail}</p>}
      {local && <p className="rounded-2xl bg-sun/20 p-3 text-sm font-semibold">El QR de las fichas todavía apunta a esta PC. Para entregarlas a clientes, descárgalas desde la página publicada.</p>}

      <div className="overflow-hidden rounded-3xl bg-white">
        <label className="flex cursor-pointer items-center gap-4 border-b border-line p-4 text-sm font-semibold">
          <input type="checkbox" checked={allShown} disabled={!shown.length} onChange={(e) => toggle(shown.map((p) => p.id), e.target.checked)} className="size-5 accent-brand" />
          {q || category || status !== 'all' ? `Marcar los ${shown.length} que se ven` : `Marcar todos (${shown.length})`}
        </label>
        {isLoading && <p className="p-8 text-center text-ink-soft">Cargando…</p>}
        {error && !products && <div className="p-8 text-center"><p className="font-semibold text-hot">{error.message}</p><button onClick={() => refetch()} className="chip mt-3">Reintentar</button></div>}
        {products && !shown.length && <p className="p-8 text-center text-ink-soft">Sin resultados.</p>}
        <ul className="divide-y divide-line">
          {shown.map((p) => {
            const missing = sheetMissing(p, defaultSelections(p))
            return (
              <li key={p.id} className={cx('flex items-center gap-4 pr-4', picked.has(p.id) && 'bg-brand-soft')}>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 py-3 pl-4">
                  <input type="checkbox" checked={picked.has(p.id)} onChange={(e) => toggle([p.id], e.target.checked)} aria-label={`Marcar ${p.name}`} className="size-5 shrink-0 accent-brand" />
                  <span className="w-12 shrink-0 overflow-hidden rounded-xl"><ProductImage product={p} /></span>
                  <span className="min-w-0 text-sm">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="block truncate text-xs text-ink-soft">{[p.brand, p.specs.Modelo, p.specs.Procesador].filter(Boolean).join(' · ')}</span>
                    {missing.length > 0 && <span className="block text-xs text-hot">Faltan datos: {missing.join(', ')}</span>}
                  </span>
                </label>
                {!p.active && <span className="hidden items-center gap-1 text-xs text-ink-soft sm:flex"><EyeOff size={14} />Oculto</span>}
                <button onClick={() => setView(p)} className="flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand hover:underline" aria-label={`Ver e imprimir la ficha de ${p.name}`}><Eye size={16} /><span className="hidden sm:inline">Ver e imprimir</span></button>
                <Link to={`/admin/productos/${p.id}`} className="hidden shrink-0 text-sm font-semibold text-brand hover:underline sm:block">Editar</Link>
              </li>
            )
          })}
        </ul>
      </div>

      {(chosen.length > 0 || progress) && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white p-4 shadow-lift lg:left-[240px]" aria-live="polite">
          {progress ? (
            <div className="mx-auto max-w-xl">
              <p className="mb-2 text-sm font-semibold">Creando ficha {Math.min(progress.done + 1, progress.total)} de {progress.total}…</p>
              <div className="h-2 overflow-hidden rounded-full bg-line"><div className="h-full bg-brand transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <p className="text-sm font-semibold">
                {chosen.length} {chosen.length === 1 ? 'ficha marcada' : 'fichas marcadas'}
                {hiddenChosen > 0 && <span className="block text-xs font-normal text-ink-soft">{hiddenChosen} de productos ocultos: su QR no abrirá hasta publicarlos.</span>}
              </p>
              <button onClick={() => setPicked(new Set())} className="chip">Desmarcar</button>
              <button onClick={() => download(chosen)} className="btn-brand"><Download size={16} />Descargar marcadas</button>
            </div>
          )}
        </div>
      )}
      {view && <TechSheetDialog product={view} selections={defaultSelections(view)} onClose={() => setView(null)} />}
    </div>
  )
}
