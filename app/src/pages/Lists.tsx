import { Link } from 'react-router-dom'
import { Heart, X } from 'lucide-react'
import { useProductsByIds } from '../services/catalog'
import { defaultSelections, useCart, useLists } from '../store/shop'
import { money } from '../lib/format'
import { ProductGrid, ProductImage } from '../components/ProductCard'
import { Stars } from '../components/ui'

export function Wishlist() {
  const ids = useLists((s) => s.wishlist)
  const { data: items, isLoading } = useProductsByIds(ids)
  return (
    <div className="container-x py-12">
      <h1 className="mb-8 text-4xl font-extrabold">Mis favoritos</h1>
      {ids.length === 0 ? (
        <div className="rounded-3xl bg-white p-12 text-center">
          <Heart size={40} className="mx-auto mb-4 text-hot" />
          <p className="font-semibold">Aún no guardaste productos</p>
          <p className="mt-1 text-sm text-ink-soft">Toca el corazón en cualquier producto para guardarlo aquí.</p>
          <Link to="/catalogo" className="btn-primary mt-6">Explorar</Link>
        </div>
      ) : (
        <ProductGrid products={items} loading={isLoading} count={ids.length} />
      )}
    </div>
  )
}

export function Compare() {
  const { compare, toggleCompare } = useLists()
  const add = useCart((s) => s.add)
  const { data: items = [], isLoading } = useProductsByIds(compare)
  const specKeys = Array.from(new Set(items.flatMap((p) => Object.keys(p.specs))))

  if (compare.length === 0)
    return (
      <div className="container-x py-20 text-center">
        <h1 className="text-3xl font-bold">No hay productos para comparar</h1>
        <p className="mt-2 text-ink-soft">Usa el botón “Comparar” en hasta 3 productos.</p>
        <Link to="/catalogo" className="btn-primary mt-6">Ir al catálogo</Link>
      </div>
    )
  if (isLoading) return <div className="container-x min-h-[60vh] py-12" />

  return (
    <div className="container-x py-12">
      <h1 className="mb-8 text-4xl font-extrabold">Comparar productos</h1>
      <div className="overflow-x-auto rounded-3xl bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr>
              <th className="w-40" />
              {items.map((p) => (
                <th key={p.id} className="p-4 text-left align-top font-normal">
                  <div className="relative overflow-hidden rounded-2xl"><ProductImage product={p} />
                    <button onClick={() => toggleCompare(p.id)} className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-white" aria-label="Quitar"><X size={14} /></button>
                  </div>
                  <Link to={`/producto/${p.slug}`} className="mt-3 block font-display text-lg font-bold">{p.name}</Link>
                  <p className="font-semibold">{money(p.price)}</p>
                  <button onClick={() => add(p, defaultSelections(p))} disabled={p.stock === 0} className="btn-brand mt-3 w-full py-2">{p.stock === 0 ? 'Agotado' : 'Agregar'}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            <tr><td className="p-4 text-ink-soft">Valoración</td>{items.map((p) => <td key={p.id} className="p-4"><Stars rating={p.rating} count={p.reviewCount} /></td>)}</tr>
            <tr><td className="p-4 text-ink-soft">Marca</td>{items.map((p) => <td key={p.id} className="p-4 font-medium">{p.brand}</td>)}</tr>
            {specKeys.map((k) => (
              <tr key={k}><td className="p-4 text-ink-soft">{k}</td>{items.map((p) => <td key={p.id} className="p-4 font-medium">{p.specs[k] ?? '—'}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
