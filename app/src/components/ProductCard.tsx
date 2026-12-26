import { useEffect, useState } from 'react'
import { Heart, Plus, GitCompareArrows } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import type { Product } from '../types'
import { useCart, useLists } from '../store/shop'
import { cx } from '../lib/format'
import { STORE } from '../config/store'
import { assetUrl } from '../lib/api'
import { ProductVisual } from './ProductVisual'
import { ProductStage } from './ProductStage'
import { autoCutout } from '../lib/removeBg'
import { BadgePill, Price, Stars } from './ui'

export function ProductImage({ product, className, variant }: { product: Product; className?: string; variant?: number }) {
  // Escenario tecnológico (fondo oscuro de circuitos) para fotos e ilustraciones: ver ProductStage
  if (product.images?.length) {
    const src = assetUrl(product.images[(variant ?? 0) % product.images.length])
    return (
      <ProductStage product={product} className={className}>
        <StagePhoto src={src} alt={product.name} />
      </ProductStage>
    )
  }
  return (
    <ProductStage product={product} className={className}>
      <div className="stage-product absolute inset-0 p-[2%] pb-[6%]">
        <ProductVisual category={product.category} colors={product.colors} variant={variant} shape={product.shape} backdrop={false} />
      </div>
    </ProductStage>
  )
}

/** Foto sobre el escenario: si tiene fondo liso se recorta automáticamente; mientras tanto no se muestra (evita el "cuadro blanco") */
function StagePhoto({ src, alt }: { src: string; alt: string }) {
  const [shown, setShown] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    setShown(null)
    autoCutout(src).then((cut) => { if (alive) setShown(cut ?? src) })
    return () => { alive = false }
  }, [src])
  return (
    <img
      src={shown ?? undefined}
      alt={alt}
      loading="lazy"
      className={cx('stage-product absolute inset-0 h-full w-full object-contain p-[4%] pb-[10%] transition-opacity duration-500', shown ? 'opacity-100' : 'opacity-0')}
    />
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-3xl bg-card shadow-soft">
      <div className="aspect-square bg-line/60" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 rounded bg-line" />
        <div className="h-5 w-3/4 rounded bg-line" />
        <div className="h-5 w-1/2 rounded bg-line" />
      </div>
    </div>
  )
}

export function ProductGrid({ products, loading, count = 8, className }: { products?: Product[]; loading?: boolean; count?: number; className?: string }) {
  return (
    <div className={cx('grid grid-cols-2 gap-3 sm:gap-5', className ?? 'lg:grid-cols-4')}>
      {loading && !products ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />) : products?.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  )
}

export function ProductCard({ product }: { product: Product }) {
  const add = useCart((s) => s.add)
  const { wishlist, compare, toggleWish, toggleCompare } = useLists()
  const wished = wishlist.includes(product.id)
  const comparing = compare.includes(product.id)
  const lowStock = product.stock <= 5

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4 }}
      className="group relative flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft transition hover:-translate-y-1 hover:shadow-lift"
    >
      <Link to={`/producto/${product.slug}`} className="relative block overflow-hidden">
        <div className="transition duration-500 group-hover:scale-105">
          <ProductImage product={product} />
        </div>
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {product.badges.slice(0, 2).map((b) => <BadgePill key={b} badge={b} />)}
        </div>
      </Link>

      <div className="absolute top-3 right-3 flex flex-col gap-2">
        <button onClick={() => toggleWish(product.id)} aria-label="Agregar a favoritos" className="grid size-9 place-items-center rounded-full bg-white/90 backdrop-blur transition hover:scale-110">
          <Heart size={17} className={wished ? 'fill-hot text-hot' : ''} />
        </button>
        <button onClick={() => toggleCompare(product.id)} aria-label="Comparar" title="Comparar" className={cx('grid size-9 place-items-center rounded-full backdrop-blur transition hover:scale-110', comparing ? 'bg-ink text-white' : 'bg-white/90')}>
          <GitCompareArrows size={16} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-soft">{product.brand}</span>
          {product.reviewCount > 0 && <Stars rating={product.rating} count={product.reviewCount} size={12} />}
        </div>
        <Link to={`/producto/${product.slug}`} className="font-display text-base leading-snug font-semibold hover:text-brand sm:text-lg">{product.name}</Link>
        <p className="line-clamp-1 text-xs text-ink-soft">{product.highlights.slice(0, 2).join(' · ')}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <Price price={product.price} compareAt={product.compareAtPrice} />
            {product.price >= STORE.freeShippingThreshold && <p className="text-[11px] font-semibold text-mint">Envío gratis</p>}
          </div>
          <button onClick={() => add(product)} aria-label={`Agregar ${product.name} al carrito`} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:scale-110 hover:bg-brand">
            <Plus size={20} />
          </button>
        </div>
        {lowStock && <p className="text-xs font-semibold text-hot">¡Solo quedan {product.stock} unidades!</p>}
      </div>
    </motion.article>
  )
}
