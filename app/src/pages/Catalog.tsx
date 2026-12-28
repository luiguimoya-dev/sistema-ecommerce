import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, Search, X } from 'lucide-react'
import { useBrands, useCategories, useInfiniteProducts } from '../services/catalog'
import { cx, money } from '../lib/format'
import { ProductGrid } from '../components/ProductCard'
import { TechiStocking } from '../components/TechiStocking'
import { BuildCards } from '../components/pc/BuildCards'
import { usePc } from '../services/pc'
import { USE_CASES } from '../config/useCases'
import type { CategoryId, ProductQuery, UseCase } from '../types'

const PRICE_STEPS = [1000, 3000, 6000, 10000, 15000]

export default function Catalog() {
  const { category } = useParams<{ category?: CategoryId }>()
  const [params, setParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const { data: cats = [] } = useCategories()
  const { data: brands = [] } = useBrands()
  const cat = cats.find((c) => c.id === category)

  // La búsqueda se envía al servidor 300 ms después de dejar de escribir
  const [search, setSearch] = useState(params.get('q') ?? '')
  useEffect(() => {
    const t = setTimeout(() => {
      const next = new URLSearchParams(params)
      if (search.trim()) next.set('q', search.trim()); else next.delete('q')
      if (next.toString() !== params.toString()) setParams(next, { replace: true })
    }, 300)
    return () => clearTimeout(t)
  }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const query: ProductQuery = {
    category,
    search: params.get('q') ?? undefined,
    brands: params.getAll('marca'),
    useCase: (params.get('uso') as UseCase) ?? undefined,
    maxPrice: Number(params.get('max')) || undefined,
    sort: (params.get('orden') as ProductQuery['sort']) ?? 'relevance',
  }
  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = useInfiniteProducts(query)
  const items = data?.pages.flatMap((p) => p.items)
  const total = data?.pages[0]?.total ?? 0

  const set = (key: string, value?: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    setParams(next, { replace: true })
  }
  const toggleBrand = (b: string) => {
    const next = new URLSearchParams(params)
    const all = next.getAll('marca')
    next.delete('marca')
    ;(all.includes(b) ? all.filter((x) => x !== b) : [...all, b]).forEach((x) => next.append('marca', x))
    setParams(next, { replace: true })
  }
  const clearAll = () => { setSearch(''); setParams({}, { replace: true }) }
  const activeCount = (query.brands?.length ?? 0) + (query.useCase ? 1 : 0) + (query.maxPrice ? 1 : 0)
  // Escritorio: primero los equipos base de «Arma tu PC» (si no se está buscando otra cosa)
  const { data: pc } = usePc()
  const builds = category === 'desktops' && !query.search && activeCount === 0 ? pc?.builds.length ?? 0 : 0
  // Categoría sin productos todavía (no es una búsqueda sin resultados)
  const comingSoon = !!cat && !isLoading && total === 0 && !query.search && activeCount === 0

  const filters = (
    <div className="space-y-8">
      <div>
        <p className="mb-3 text-sm font-semibold">Categoría</p>
        <div className="flex flex-wrap gap-2">
          <Link to={{ pathname: '/catalogo', search: params.toString() }} className={cx('chip', !category && 'chip-on')}>Todas</Link>
          {cats.map((c) => (
            <Link key={c.id} to={{ pathname: `/catalogo/${c.id}`, search: params.toString() }} className={cx('chip', category === c.id && 'chip-on')}>{c.name}</Link>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm font-semibold">¿Para qué lo usarás?</p>
        <div className="flex flex-wrap gap-2">
          {USE_CASES.map((u) => (
            <button key={u.id} onClick={() => set('uso', query.useCase === u.id ? undefined : u.id)} className={cx('chip', query.useCase === u.id && 'chip-on')}>{u.emoji} {u.label}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm font-semibold">Presupuesto máximo</p>
        <div className="flex flex-wrap gap-2">
          {PRICE_STEPS.map((p) => (
            <button key={p} onClick={() => set('max', query.maxPrice === p ? undefined : String(p))} className={cx('chip', query.maxPrice === p && 'chip-on')}>Hasta {money(p)}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-3 text-sm font-semibold">Marca</p>
        <div className="grid grid-cols-2 gap-2">
          {brands.map((b) => (
            <label key={b} className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={query.brands?.includes(b) ?? false} onChange={() => toggleBrand(b)} className="size-4 accent-brand" />{b}
            </label>
          ))}
        </div>
      </div>
      {activeCount > 0 && <button onClick={clearAll} className="text-sm font-semibold text-hot">Limpiar filtros</button>}
    </div>
  )

  return (
    <div className="container-x py-8 sm:py-12">
      <div className="mb-8">
        <p className="eyebrow mb-2">{isLoading ? 'Cargando…' : builds ? `${builds + total} equipos` : comingSoon ? 'Muy pronto' : `${total} ${total === 1 ? 'producto' : 'productos'}`}</p>
        <h1 className="text-4xl font-extrabold sm:text-5xl">{query.search ? `Resultados para “${query.search}”` : cat?.name ?? 'Todo el catálogo'}</h1>
        {cat && <p className="mt-2 text-ink-soft">{cat.description}</p>}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label className="relative w-full md:w-auto md:max-w-sm md:flex-1">
          <Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nombre, marca o especificación" className="input rounded-full pl-10" />
        </label>
        <button onClick={() => setShowFilters(true)} className="chip lg:hidden"><SlidersHorizontal size={15} />Filtros{activeCount > 0 && ` (${activeCount})`}</button>
        <select value={query.sort} onChange={(e) => set('orden', e.target.value === 'relevance' ? undefined : e.target.value)} className="chip ml-auto cursor-pointer outline-none">
          <option value="relevance">Destacados</option>
          <option value="rating">Mejor valorados</option>
          <option value="newest">Novedades</option>
          <option value="price-asc">Menor precio</option>
          <option value="price-desc">Mayor precio</option>
        </select>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">{filters}</aside>
        {showFilters && (
          <div className="fixed inset-0 z-50 flex items-end bg-ink/40 lg:hidden" onClick={() => setShowFilters(false)}>
            <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-paper p-6" onClick={(e) => e.stopPropagation()}>
              <div className="mb-6 flex items-center justify-between"><p className="font-display text-xl font-bold">Filtros</p><button onClick={() => setShowFilters(false)} aria-label="Cerrar"><X /></button></div>
              {filters}
              <button onClick={() => setShowFilters(false)} className="btn-primary mt-8 w-full">Ver {total} productos</button>
            </div>
          </div>
        )}
        <div>
          {builds > 0 && (
            <div className={cx(total > 0 && 'mb-10')}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="font-display text-2xl font-bold">Elige uno y cámbialo a tu gusto</p><Link to="/arma-tu-pc" className="btn-brand">Armar desde cero</Link></div>
              <BuildCards />
            </div>
          )}
          {isError ? (
            <div className="rounded-3xl bg-white p-12 text-center">
              <p className="font-display text-2xl font-bold">No pudimos cargar el catálogo</p>
              <button onClick={() => refetch()} className="btn-primary mt-6">Reintentar</button>
            </div>
          ) : builds > 0 && total === 0 ? null : comingSoon && cat ? (
            <TechiStocking category={cat.name} />
          ) : items && items.length === 0 ? (
            <div className="rounded-3xl bg-white p-12 text-center">
              <p className="font-display text-2xl font-bold">No encontramos productos</p>
              <p className="mt-2 text-ink-soft">Prueba con otros filtros o consúltanos: conseguimos equipos bajo pedido.</p>
              <button onClick={clearAll} className="btn-primary mt-6">Ver todo</button>
            </div>
          ) : (
            <>
              <ProductGrid products={items} loading={isLoading} count={6} className="xl:grid-cols-3" />
              {hasNextPage && (
                <div className="mt-10 text-center">
                  <p className="mb-3 text-sm text-ink-soft">Viendo {items?.length} de {total}</p>
                  <button onClick={() => fetchNextPage()} disabled={isFetchingNextPage} className="btn-ghost">{isFetchingNextPage ? 'Cargando…' : 'Cargar más productos'}</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
