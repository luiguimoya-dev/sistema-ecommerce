import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { Heart, Truck, Store, MessageCircle, Minus, Plus, ChevronRight, BadgeCheck, GitCompareArrows, Lock, Play, Gift, Share2, Check, FileText } from 'lucide-react'
import { paymentsText, STORE } from '../config/store'
import { useCategories, useProduct, useSubmitReview } from '../services/catalog'
import { defaultSelections, unitPrice, useCart, useLists } from '../store/shop'
import { cx, deliveryEstimate, money, savePct, shippingText, whatsappLink } from '../lib/format'
import type { ApiError } from '../lib/api'
import { ProductGrid, ProductImage } from '../components/ProductCard'
import { BadgePill, Guarantees, PaymentIcons, Price, SectionHeading, Stars, TrustStrip } from '../components/ui'
import type { Product } from '../types'
import NotFound from './NotFound'
import { videoInfo, type VideoInfo } from '../lib/video'
import { GIFT_KEY } from '../config/specTemplates'
import SpecCards from '../components/SpecCards'
import { useAdmin } from '../store/admin'

// La ficha imprimible es solo para el personal: se carga cuando se abre
const TechSheetDialog = lazy(() => import('../components/TechSheet'))

export default function ProductPage() {
  const { slug = '' } = useParams()
  const { data, isLoading, error, refetch } = useProduct(slug)
  if (isLoading) return <ProductSkeleton />
  if (!data) {
    if ((error as ApiError | null)?.status === 404) return <NotFound />
    return (
      <div className="container-x py-24 text-center">
        <p className="font-display text-2xl font-bold">No pudimos cargar este producto</p>
        <p className="mt-2 text-ink-soft">{error?.message}</p>
        <button onClick={() => refetch()} className="btn-primary mt-6">Reintentar</button>
      </div>
    )
  }
  // key: al navegar a otro producto, el estado (variantes, cantidad) se reinicia solo
  return <ProductView key={data.product.id} product={data.product} related={data.related} />
}

function ProductSkeleton() {
  return (
    <div className="container-x grid animate-pulse gap-8 py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <div className="aspect-square rounded-[2rem] bg-line/60" />
      <div className="space-y-4">
        <div className="h-4 w-24 rounded bg-line" /><div className="h-12 w-3/4 rounded bg-line" /><div className="h-4 w-full rounded bg-line" />
        <div className="h-4 w-2/3 rounded bg-line" /><div className="mt-8 h-10 w-40 rounded bg-line" /><div className="h-14 w-full rounded-full bg-line" />
      </div>
    </div>
  )
}

function ProductView({ product, related }: { product: Product; related: Product[] }) {
  const add = useCart((s) => s.add)
  const { wishlist, compare, toggleWish, toggleCompare, viewed } = useLists()
  const { data: cats = [] } = useCategories()
  const [params] = useSearchParams()
  const admin = useAdmin((s) => !!s.token)
  const [sheet, setSheet] = useState(params.get('ficha') === '1') // ?ficha=1 abre la ficha directamente (solo personal)
  const [selections, setSelections] = useState<Record<string, string>>(() => defaultSelections(product))
  const [qty, setQty] = useState(1)
  const [view, setView] = useState(0)
  const [tab, setTab] = useState<'specs' | 'reviews'>('specs')

  useEffect(() => { viewed(product.id) }, [product.id, viewed])

  const cat = cats.find((c) => c.id === product.category) ?? { id: product.category, name: 'Catálogo' }
  const soldOut = product.stock === 0
  const price = unitPrice(product, selections)
  const compareAt = product.compareAtPrice ? product.compareAtPrice + (price - product.price) : undefined
  const pct = savePct(price, compareAt)
  const lowStock = product.stock <= 5
  const wished = wishlist.includes(product.id)
  const video = videoInfo(product.videoUrl)
  const addToCart = () => add(product, { ...defaultSelections(product), ...selections }, qty)
  // Distribución calculada a partir de las reseñas cargadas (con backend vendrá agregada desde la API)
  const ratingDist = [5, 4, 3, 2, 1].map((s) => ({ s, pct: Math.round((product.reviews.filter((r) => r.rating === s).length / Math.max(1, product.reviews.length)) * 100) }))
  const recommendPct = Math.round((product.reviews.filter((r) => r.rating >= 4).length / Math.max(1, product.reviews.length)) * 100)

  return (
    <>
      <div className="container-x py-6 sm:py-10">
        <nav className="mb-6 flex items-center gap-1 text-xs text-ink-soft">
          <Link to="/" className="hover:text-ink">Inicio</Link><ChevronRight size={12} />
          <Link to={`/catalogo/${cat.id}`} className="hover:text-ink">{cat.name}</Link><ChevronRight size={12} />
          <span className="text-ink">{product.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          {/* Galería */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <motion.div key={view} initial={{ opacity: 0.6, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="relative overflow-hidden rounded-[2rem] shadow-soft">
              {view === VIDEO && video ? <VideoStage url={product.videoUrl!} info={video} name={product.name} /> : <ProductImage product={product} variant={view} />}
              {view !== VIDEO && <div className="absolute top-4 left-4 flex flex-col items-start gap-2">{product.badges.map((b) => <BadgePill key={b} badge={b} />)}</div>}
              {pct > 0 && view !== VIDEO && <span className="absolute top-4 right-4 rounded-full bg-hot px-3 py-1.5 text-sm font-bold text-white">-{pct}%</span>}
            </motion.div>
            <div className="mt-3 grid grid-cols-4 gap-3">
              {[0, 1, 2].map((v) => (
                <button key={v} onClick={() => setView(v)} className={cx('overflow-hidden rounded-2xl ring-2 transition', view === v ? 'ring-ink' : 'ring-transparent opacity-70 hover:opacity-100')}>
                  <ProductImage product={product} variant={v} />
                </button>
              ))}
              {video ? (
                <button onClick={() => setView(VIDEO)} className={cx('product-stage relative grid place-items-center overflow-hidden rounded-2xl ring-2 transition', view === VIDEO ? 'ring-ink' : 'ring-transparent hover:ring-brand/40')}>
                  <span className="flex flex-col items-center gap-1 text-[11px] font-bold text-ink">
                    <span className="grid size-10 place-items-center rounded-full bg-brand text-white shadow-[0_6px_18px_-4px_var(--color-brand)]"><Play size={18} className="ml-0.5" fill="currentColor" /></span>
                    Ver video
                  </span>
                </button>
              ) : (
                <div className="grid place-items-center rounded-2xl bg-white p-2 text-center text-[11px] font-semibold text-ink-soft"><BadgeCheck className="mb-1 text-mint" />Original sellado</div>
              )}
            </div>
          </div>

          {/* Información y compra */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/catalogo?marca=${encodeURIComponent(product.brand)}`}
                title={`Ver todos los productos ${product.brand}`}
                className="group inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-ink to-brand px-4 py-2 font-display text-xl font-extrabold tracking-wider text-white uppercase shadow-lg shadow-brand/25 transition hover:-translate-y-0.5 hover:shadow-brand/40 sm:text-2xl"
              >
                {product.brand}
                <ChevronRight size={18} className="opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100" />
              </Link>
              <span className="inline-flex items-center gap-1 rounded-full bg-mint/10 px-3 py-1 text-xs font-semibold text-mint"><BadgeCheck size={14} />Producto original</span>
            </div>
            <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">{product.name}</h1>
            {product.reviewCount > 0 && (
              <button onClick={() => { setTab('reviews'); document.getElementById('detalles')?.scrollIntoView() }} className="mt-3">
                <Stars rating={product.rating} count={product.reviewCount} size={16} />
              </button>
            )}
            {product.shortDescription && <p className="mt-3 font-display text-lg leading-snug font-semibold text-balance text-brand-dark sm:text-xl">{product.shortDescription}</p>}

            <SpecCards product={product} selections={selections} />

            <div className="mt-6">
              <Price price={price} compareAt={compareAt} size="lg" />
              <p className="mt-1 text-sm text-ink-soft">Paga con <b className="text-ink">{paymentsText()}</b></p>
              {product.specs[GIFT_KEY] && (
                <p className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-accent px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_var(--color-brand)]">
                  <Gift size={18} />¡Por tu compra llévate gratis: <b>{product.specs[GIFT_KEY]}</b>!
                </p>
              )}
            </div>

            {product.variants.map((g) => (
              <div key={g.name} className="mt-6">
                <p className="mb-2 text-sm font-semibold">{g.name}: <span className="font-normal text-ink-soft">{selections[g.name]}</span></p>
                <div className="flex flex-wrap gap-2">
                  {g.options.map((o) => (
                    <button key={o.label} onClick={() => setSelections((s) => ({ ...s, [g.name]: o.label }))}
                      className={cx('rounded-2xl border-2 px-4 py-2.5 text-sm font-semibold transition', selections[g.name] === o.label ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/40')}>
                      {o.label}{o.priceDelta > 0 && <span className="ml-1 text-xs opacity-70">+{money(o.priceDelta)}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {admin && <button type="button" onClick={() => setSheet(true)} className="btn-ghost mt-6"><FileText size={16} className="text-brand" />Ver ficha técnica (solo personal)</button>}
            {admin && sheet && <Suspense fallback={null}><TechSheetDialog product={product} selections={selections} onClose={() => setSheet(false)} /></Suspense>}

            <div className={cx('mt-4 flex items-center gap-2 text-sm font-semibold', soldOut || lowStock ? 'text-hot' : 'text-mint')}>
              <span className="relative flex size-2.5">{!soldOut && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />}<span className="relative inline-flex size-2.5 rounded-full bg-current" /></span>
              {soldOut ? 'Agotado por ahora: escríbenos y te avisamos cuando llegue' : lowStock ? `¡Solo quedan ${product.stock} unidades en stock!` : 'En stock, listo para enviar'}
            </div>

            <div className="mt-4 flex gap-3">
              <div className="flex items-center rounded-full border border-line bg-white">
                <button className="p-3" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Restar"><Minus size={16} /></button>
                <span className="w-8 text-center font-semibold">{qty}</span>
                <button className="p-3" onClick={() => setQty(Math.min(product.stock, qty + 1))} aria-label="Sumar"><Plus size={16} /></button>
              </div>
              <button onClick={addToCart} disabled={soldOut} className="btn-brand flex-1 py-4 text-base">{soldOut ? 'Agotado' : `Agregar al carrito · ${money(price * qty)}`}</button>
              <button onClick={() => toggleWish(product.id)} className="grid size-14 shrink-0 place-items-center rounded-full border border-line bg-white" aria-label="Favorito">
                <Heart className={wished ? 'fill-hot text-hot' : ''} />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <a href={whatsappLink(`Hola, me interesa ${product.name} (${Object.values(selections).join(', ')}) a ${money(price)}. ¿Está disponible?`)} target="_blank" rel="noreferrer" className="btn-ghost flex-1"><MessageCircle size={16} className="text-mint" />Consultar por WhatsApp</a>
              <button onClick={() => toggleCompare(product.id)} className={cx('btn-ghost', compare.includes(product.id) && 'border-ink')}><GitCompareArrows size={16} />{compare.includes(product.id) ? 'En comparación' : 'Comparar'}</button>
              <ShareButton name={product.name} price={money(product.price)} />
            </div>

            <div className="mt-6 space-y-3 rounded-3xl bg-white p-5">
              <p className="flex items-center gap-3 text-sm"><Truck size={18} className="text-brand" /><span>Recíbelo entre <b>{deliveryEstimate()}</b><br /><span className="text-ink-soft">{shippingText()}</span></span></p>
              <p className="flex items-center gap-3 text-sm"><Store size={18} className="text-brand" /><span>Retiro gratis en tienda: <b>listo en 2 horas</b></span></p>
              <hr className="border-line" />
              <Guarantees />
              <hr className="border-line" />
              <p className="flex items-center gap-2 text-xs text-ink-soft"><Lock size={14} />Pago seguro</p>
              <PaymentIcons className="text-ink" />
            </div>
          </div>
        </div>

        {/* Especificaciones y reseñas */}
        <section id="detalles" className="mt-16 scroll-mt-24">
          <div className="mb-6 flex gap-2">
            <button onClick={() => setTab('specs')} className={cx('chip', tab === 'specs' && 'chip-on')}>Especificaciones</button>
            <button onClick={() => setTab('reviews')} className={cx('chip', tab === 'reviews' && 'chip-on')}>Reseñas ({product.reviewCount})</button>
          </div>
          {tab === 'specs' ? (
            <dl className="divide-y divide-line overflow-hidden rounded-3xl bg-white">
              {Object.entries({ ...product.specs, ...selections, Garantía: `${STORE.warrantyMonths} meses oficial` }).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[140px_1fr] gap-4 px-6 py-4 text-sm sm:grid-cols-[220px_1fr]"><dt className="text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
            </dl>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
              <div className="rounded-3xl bg-white p-6">
                {product.reviewCount === 0 ? (
                  <>
                    <p className="font-display text-2xl font-bold">Sé la primera persona en opinar</p>
                    <p className="mt-2 text-sm text-ink-soft">¿Ya tienes este equipo? Cuéntanos cómo te fue y ayuda a otros a elegir.</p>
                  </>
                ) : (
                  <>
                    <p className="font-display text-5xl font-bold">{product.rating.toFixed(1)}</p>
                    <Stars rating={product.rating} size={18} className="mt-2" />
                    <p className="mt-1 text-sm text-ink-soft">{product.reviewCount} reseñas</p>
                    <div className="mt-5 space-y-2">
                      {ratingDist.map(({ s, pct }) => (
                        <div key={s} className="flex items-center gap-2 text-xs"><span className="w-3">{s}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-line"><div className="h-full bg-sun" style={{ width: `${pct}%` }} /></div><span className="w-8 text-right text-ink-soft">{pct}%</span></div>
                      ))}
                    </div>
                    <p className="mt-5 rounded-2xl bg-mint/10 p-3 text-sm font-semibold text-mint">{recommendPct}% lo recomendaría a un amigo</p>
                  </>
                )}
              </div>
              <div className="space-y-4">
                {product.reviews.map((r, i) => (
                  <article key={r.id ?? i} className="rounded-3xl bg-white p-6">
                    <div className="flex items-center justify-between"><Stars rating={r.rating} /><span className="text-xs text-ink-soft">{r.date}</span></div>
                    <p className="mt-3 font-semibold">{r.title}</p>
                    <p className="mt-1 text-sm text-ink-soft">{r.body}</p>
                    <p className="mt-3 text-xs font-semibold">{r.author}{r.verified && <span className="ml-2 text-mint">✓ Compra verificada</span>}</p>
                  </article>
                ))}
                <ReviewForm productId={product.id} />
              </div>
            </div>
          )}
        </section>

        <section className="mt-16"><TrustStrip /></section>

        <section className="mt-16">
          <SectionHeading eyebrow="También te puede interesar" title="Productos relacionados" />
          <ProductGrid products={related} />
        </section>
      </div>

      {/* Barra de compra fija en móvil */}
      <div className="fixed inset-x-0 bottom-[60px] z-30 flex items-center gap-3 border-t border-line bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1"><p className="truncate text-xs text-ink-soft">{product.name}</p><p className="font-display font-bold">{money(price)}</p></div>
        <button onClick={addToCart} disabled={soldOut} className="btn-brand">{soldOut ? 'Agotado' : 'Agregar al carrito'}</button>
      </div>
    </>
  )
}

function ReviewForm({ productId }: { productId: string }) {
  const submit = useSubmitReview(productId)
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(5)
  if (submit.isSuccess) return <p className="rounded-3xl bg-mint/10 p-6 text-sm font-semibold text-mint">{submit.data.message}</p>
  if (!open) return <button onClick={() => setOpen(true)} className="btn-ghost w-full">Escribir una reseña</button>
  return (
    <form
      className="space-y-3 rounded-3xl bg-white p-6"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        submit.mutate({ author: String(f.get('author')), title: String(f.get('title')), body: String(f.get('body')), rating })
      }}
    >
      <p className="font-display text-lg font-bold">Tu opinión</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Calificación">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} estrellas`} className={cx('text-2xl', n <= rating ? 'text-sun' : 'text-line')}>★</button>
        ))}
      </div>
      <input name="author" required minLength={2} maxLength={60} placeholder="Tu nombre" className="input" />
      <input name="title" required minLength={3} maxLength={80} placeholder="Título (ej. Excelente rendimiento)" className="input" />
      <textarea name="body" required minLength={10} maxLength={1000} rows={4} placeholder="¿Qué te pareció el producto?" className="input" />
      {submit.error && <p className="text-sm font-semibold text-hot">{submit.error.message}</p>}
      <button disabled={submit.isPending} className="btn-primary">{submit.isPending ? 'Enviando…' : 'Publicar reseña'}</button>
    </form>
  )
}

const VIDEO = -1

/** Video del producto: incrustado si la plataforma lo permite; si no, botón para abrirlo. */
function VideoStage({ url, info, name }: { url: string; info: VideoInfo; name: string }) {
  if (info.embed) {
    return (
      <div className="relative grid aspect-square w-full place-items-center bg-ink">
        <iframe
          src={info.embed}
          title={`Video de ${name}`}
          className={info.vertical ? 'h-full aspect-[9/16] max-w-full' : 'aspect-video w-full'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
        />
      </div>
    )
  }
  return (
    <div className="product-stage grid aspect-square w-full place-items-center p-8 text-center">
      <div>
        <span className="mx-auto grid size-20 place-items-center rounded-full bg-brand text-white shadow-[0_12px_30px_-8px_var(--color-brand)]"><Play size={34} className="ml-1" fill="currentColor" /></span>
        <p className="mt-5 font-display text-2xl font-bold">Mira el video de este equipo</p>
        <a href={url} target="_blank" rel="noreferrer" className="btn-brand mt-5">Ver en {info.platform}</a>
      </div>
    </div>
  )
}

/** Compartir el producto (menú nativo del celular o WhatsApp). La vista previa muestra foto, nombre y precio. */
function ShareButton({ name, price }: { name: string; price: string }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = window.location.href.split('?')[0]
    const text = `Mira este equipo en ${STORE.name}: ${name} a ${price}`
    if (navigator.share) {
      try { await navigator.share({ title: name, text, url }) } catch { /* el cliente canceló */ }
      return
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}
${url}`)}`, '_blank', 'noopener')
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 2000) } catch { /* sin portapapeles */ }
  }
  return (
    <button type="button" onClick={share} className="btn-ghost" aria-label="Compartir este producto">
      {copied ? <Check size={16} className="text-mint" /> : <Share2 size={16} />}{copied ? 'Enlace copiado' : 'Compartir'}
    </button>
  )
}
