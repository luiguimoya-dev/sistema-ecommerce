import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Search, ShoppingBag, Heart, Menu, X, Home, LayoutGrid, Sparkles, Minus, Plus, Trash2, MessageCircle, Lock, GitCompareArrows, FileDown, MapPin, Clock, Phone, Mail } from 'lucide-react'
import { STORE } from '../config/store'
import { cartTotals, useCart, useLists } from '../store/shop'
import { useCategories, useProducts, useProductsByIds } from '../services/catalog'
import { API_URL } from '../lib/api'
import { cx, money, whatsappLink } from '../lib/format'
import { ProductImage } from './ProductCard'
import { PaymentIcons } from './ui'
import { TechiFab } from './TechiFab'
import { Logo } from './Brand'

function AnnouncementBar() {
  const items = [...STORE.announcements, ...STORE.announcements]
  return (
    <div className="overflow-hidden bg-ink py-2 text-xs font-medium text-white">
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap hover:[animation-play-state:paused]">
        {items.map((a, i) => <span key={i} className="flex items-center gap-12">{a}<span className="text-brand">✦</span></span>)}
      </div>
    </div>
  )
}

function Header() {
  const { data: cats = [] } = useCategories()
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const loc = useLocation()
  const count = cartTotals(useCart((s) => s.items)).count
  const setOpen = useCart((s) => s.setOpen)
  const wishCount = useLists((s) => s.wishlist.length)
  useEffect(() => { setMenu(false) }, [loc.pathname])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    nav(`/catalogo?q=${encodeURIComponent(q.trim())}`)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
      <div className="container-x flex min-h-16 items-center gap-2 sm:gap-4 py-2">
        <button className="shrink-0 xl:hidden" onClick={() => setMenu(true)} aria-label="Abrir menú"><Menu /></button>
        <Link to="/" aria-label={`${STORE.name}, ir al inicio`} className="shrink-0"><span className="block sm:hidden"><Logo maxHeight={36} /></span><span className="hidden sm:block"><Logo maxHeight={56} /></span></Link>
        <nav className="ml-4 hidden items-center gap-4 text-sm font-medium whitespace-nowrap xl:flex xl:ml-6 xl:gap-6">
          {cats.map((c) => (
            <NavLink key={c.id} to={`/catalogo/${c.id}`} className={({ isActive }) => cx('whitespace-nowrap transition hover:text-brand', isActive && 'text-brand')}>
              {c.name.replace('Computadoras de escritorio', 'Escritorio')}
            </NavLink>
          ))}
          <NavLink to="/asesor" className="flex items-center gap-1 text-brand"><Sparkles size={15} />Asesor</NavLink>
        </nav>
        <form onSubmit={submit} className="ml-auto hidden max-w-xs flex-1 md:block xl:hidden min-[95rem]:block">
          <label className="relative block">
            <Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar laptops, impresoras…" className="input rounded-full py-2.5 pl-10" />
          </label>
        </form>
        <div className="ml-auto flex items-center gap-0.5 sm:gap-1 md:ml-0 xl:ml-auto min-[95rem]:ml-0">
          <Link to="/catalogo" className="grid size-10 place-items-center rounded-full hover:bg-white md:hidden xl:grid min-[95rem]:hidden" aria-label="Buscar"><Search size={20} /></Link>
          <Link to="/favoritos" className="relative hidden size-10 place-items-center rounded-full hover:bg-white sm:grid" aria-label="Favoritos">
            <Heart size={20} />
            {wishCount > 0 && <span className="absolute top-1 right-1 size-2 rounded-full bg-hot" />}
          </Link>
          <button onClick={() => setOpen(true)} className="relative grid size-10 place-items-center rounded-full hover:bg-white" aria-label="Carrito">
            <ShoppingBag size={20} />
            {count > 0 && <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">{count}</span>}
          </button>
          {/* Catálogo en PDF: el servidor lo arma en el momento. En pantallas anchas va en la esquina derecha, junto al carrito */}
          <a href={`${API_URL}/api/catalogo.pdf`} download aria-label="Descargar catálogo en PDF" title="Descargar catálogo con todos los productos y precios"
            className="ml-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-brand text-[13px] font-semibold whitespace-nowrap text-white transition hover:bg-brand-dark min-[95rem]:absolute min-[95rem]:top-1/2 min-[95rem]:right-2 min-[95rem]:flex min-[95rem]:h-11 min-[95rem]:w-auto min-[95rem]:-translate-y-1/2 min-[95rem]:gap-1.5 min-[95rem]:px-3">
            <FileDown size={17} /><span className="hidden min-[95rem]:inline">Catálogo PDF</span>
          </a>
        </div>
      </div>

      {/* El menú se monta en <body>: el desenfoque del encabezado (backdrop-blur) atraparía los elementos "fixed" dentro de sus 64 px */}
      {createPortal(<AnimatePresence>
        {menu && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)} />
            <motion.aside role="dialog" aria-label="Menú" className="fixed inset-y-0 left-0 z-50 flex w-[85%] max-w-sm flex-col overflow-y-auto bg-paper p-6 shadow-[0_0_60px_-10px_rgba(11,45,91,0.5)]" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
              <div className="mb-8 flex items-center justify-between">
                <Logo maxHeight={40} />
                <button onClick={() => setMenu(false)} aria-label="Cerrar"><X /></button>
              </div>
              <nav className="flex flex-col gap-1">
                {cats.map((c) => (
                  <Link key={c.id} to={`/catalogo/${c.id}`} className="flex items-center gap-3 rounded-2xl p-3 font-techi text-[15px] font-semibold tracking-wide hover:bg-white">
                    <span className="size-3 rounded-full" style={{ background: c.color }} />{c.name}
                  </Link>
                ))}
                <Link to="/asesor" className="mt-4 btn-brand font-techi tracking-wide">Encuentra tu equipo ideal</Link>
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>, document.body)}
    </header>
  )
}

function CartDrawer() {
  const { items, open, setOpen, setQty, remove } = useCart()
  const add = useCart((s) => s.add)
  const { subtotal } = cartTotals(items)
  const left = STORE.freeShippingThreshold - subtotal
  const progress = Math.min(100, (subtotal / STORE.freeShippingThreshold) * 100)
  const cartIds = items.map((i) => i.productId)
  const { data: cartProducts = [] } = useProductsByIds(cartIds)
  const { data: accessories } = useProducts({ category: 'accessories', sort: 'rating' }, 6)
  const upsell = (accessories?.items ?? []).filter((p) => !cartIds.includes(p.id) && p.stock > 0).slice(0, 2)
  const nav = useNavigate()

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
          <motion.aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-paper" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 320 }}>
            <div className="flex items-center justify-between border-b border-line p-5">
              <h2 className="text-xl font-bold">Tu carrito</h2>
              <button onClick={() => setOpen(false)} aria-label="Cerrar carrito"><X /></button>
            </div>

            <div className="border-b border-line bg-white p-5">
              <p className="mb-2 text-sm font-medium">
                {left > 0 ? <>Te faltan <b className="text-brand">{money(left)}</b> para el <b>envío gratis</b> 🚚</> : <>🎉 ¡Tienes <b className="text-mint">envío gratis</b>!</>}
              </p>
              <div className="h-2 overflow-hidden rounded-full bg-line">
                <motion.div className={cx('h-full rounded-full', left > 0 ? 'bg-brand' : 'bg-mint')} animate={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag size={40} className="mx-auto mb-4 text-ink-soft" />
                  <p className="mb-6 font-medium">Tu carrito está vacío</p>
                  <Link to="/catalogo" onClick={() => setOpen(false)} className="btn-primary">Explorar productos</Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((i) => {
                    const p = cartProducts.find((x) => x.id === i.productId)
                    return (
                      <li key={i.key} className="flex gap-4 rounded-2xl bg-white p-3">
                        <div className="w-20 shrink-0 overflow-hidden rounded-xl">{p ? <ProductImage product={p} /> : <div className="aspect-square animate-pulse bg-line" />}</div>
                        <div className="flex flex-1 flex-col">
                          <p className="font-semibold leading-tight">{i.name}</p>
                          <p className="text-xs text-ink-soft">{Object.values(i.selections).join(' · ')}</p>
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center rounded-full border border-line">
                              <button className="p-1.5" onClick={() => setQty(i.key, i.quantity - 1)} aria-label="Restar"><Minus size={14} /></button>
                              <span className="w-6 text-center text-sm font-semibold">{i.quantity}</span>
                              <button className="p-1.5" onClick={() => setQty(i.key, Math.min(p?.stock ?? 99, i.quantity + 1))} aria-label="Sumar"><Plus size={14} /></button>
                            </div>
                            <span className="font-semibold">{money(i.price * i.quantity)}</span>
                          </div>
                        </div>
                        <button onClick={() => remove(i.key)} className="self-start text-ink-soft hover:text-hot" aria-label="Quitar"><Trash2 size={16} /></button>
                      </li>
                    )
                  })}
                </ul>
              )}

              {items.length > 0 && upsell.length > 0 && (
                <div className="mt-8">
                  <p className="mb-3 text-sm font-semibold">Completa tu compra</p>
                  <div className="grid grid-cols-2 gap-3">
                    {upsell.map((p) => (
                      <div key={p.id} className="rounded-2xl bg-white p-2">
                        <div className="overflow-hidden rounded-xl"><ProductImage product={p} /></div>
                        <p className="mt-2 line-clamp-1 text-xs font-semibold">{p.name}</p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs">{money(p.price)}</span>
                          <button onClick={() => add(p)} className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white">+ Agregar</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {items.length > 0 && (
              <div className="space-y-3 border-t border-line bg-white p-5">
                <div className="flex justify-between text-lg font-bold"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                <p className="-mt-2 text-xs text-ink-soft">Los descuentos por combo se aplican automáticamente al finalizar.</p>
                <button onClick={() => { setOpen(false); nav('/checkout') }} className="btn-brand w-full py-4 text-base"><Lock size={16} />Finalizar compra segura</button>
                <a href={whatsappLink(`Hola ${STORE.name}, quiero comprar:\n${items.map((i) => `• ${i.quantity}x ${i.name} (${Object.values(i.selections).join(', ')})`).join('\n')}\nTotal: ${money(subtotal)}`)} target="_blank" rel="noreferrer" className="btn-ghost w-full">
                  <MessageCircle size={16} className="text-mint" />Pedir por WhatsApp
                </a>
                <PaymentIcons className="justify-center text-ink" />
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

function CompareBar() {
  const { compare, toggleCompare, clearCompare } = useLists()
  const { data: compared = [] } = useProductsByIds(compare)
  const names = new Map(compared.map((p) => [p.id, p.name]))
  const loc = useLocation()
  if (compare.length === 0 || loc.pathname === '/comparar') return null
  return (
    <motion.div initial={{ y: 80 }} animate={{ y: 0 }} className="fixed inset-x-3 bottom-20 z-30 mx-auto flex max-w-xl items-center gap-3 rounded-2xl bg-ink p-3 text-white shadow-lift lg:bottom-6">
      <GitCompareArrows size={18} className="ml-1 shrink-0" />
      <div className="flex flex-1 gap-2 overflow-x-auto no-scrollbar">
        {compare.map((id) => (
          <button key={id} onClick={() => toggleCompare(id)} className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs">{names.get(id) ?? '…'} ✕</button>
        ))}
      </div>
      <button onClick={clearCompare} className="hidden text-xs opacity-70 sm:block">Limpiar</button>
      <Link to="/comparar" className="shrink-0 rounded-full bg-brand px-4 py-2 text-xs font-bold">Comparar ({compare.length})</Link>
    </motion.div>
  )
}

function MobileNav() {
  const setOpen = useCart((s) => s.setOpen)
  const count = cartTotals(useCart((s) => s.items)).count
  const tab = 'flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium'
  const active = ({ isActive }: { isActive: boolean }) => cx(tab, isActive ? 'text-brand' : 'text-ink-soft')
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <NavLink to="/" end className={active}><Home size={20} />Inicio</NavLink>
      <NavLink to="/catalogo" className={active}><LayoutGrid size={20} />Catálogo</NavLink>
      <NavLink to="/asesor" className={active}><Sparkles size={20} />Asesor</NavLink>
      <NavLink to="/favoritos" className={active}><Heart size={20} />Favoritos</NavLink>
      <button onClick={() => setOpen(true)} className={cx(tab, 'relative text-ink-soft')}>
        <ShoppingBag size={20} />Carrito
        {count > 0 && <span className="absolute top-1 right-[calc(50%-18px)] grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{count}</span>}
      </button>
    </nav>
  )
}

function Footer() {
  const { data: cats = [] } = useCategories()
  return (
    <footer className="mt-24 bg-ink pt-16 pb-36 text-white lg:pb-10">
      <div className="container-x grid gap-10 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo height={48} dark />
          <p className="mt-3 text-sm text-white/60">{STORE.tagline}</p>
          <ul className="mt-5 space-y-2.5 text-sm text-white/70">
            <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-brand" /><span>{STORE.address}, {STORE.city}{STORE.mapsUrl && <> · <a href={STORE.mapsUrl} target="_blank" rel="noreferrer" className="font-semibold text-white underline">Cómo llegar</a></>}</span></li>
            {STORE.hours && <li className="flex gap-2"><Clock size={16} className="mt-0.5 shrink-0 text-brand" />{STORE.hours}</li>}
            <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-brand" /><a href={whatsappLink('Hola, necesito ayuda')} target="_blank" rel="noreferrer" className="hover:text-white">{STORE.phone || `+${STORE.whatsapp.slice(0, STORE.phoneCountryCode.length)} ${STORE.whatsapp.slice(STORE.phoneCountryCode.length)}`}</a></li>
            {STORE.email && <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0 text-brand" /><a href={`mailto:${STORE.email}`} className="hover:text-white">{STORE.email}</a></li>}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            {(Object.entries(STORE.social) as [string, string][]).filter(([, url]) => url).map(([net, url]) => (
              <a key={net} href={url} target="_blank" rel="noreferrer" className="rounded-full border border-white/20 px-3 py-1 text-xs font-semibold capitalize hover:bg-white hover:text-ink">{net === 'tiktok' ? 'TikTok' : net}</a>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-3 font-semibold">Tienda</p>
          <ul className="space-y-2 text-sm text-white/60">
            {cats.map((c) => <li key={c.id}><Link to={`/catalogo/${c.id}`} className="hover:text-white">{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="mb-3 font-semibold">Ayuda</p>
          <ul className="space-y-2 text-sm text-white/60">
            <li><Link to="/pedido" className="hover:text-white">Seguir mi pedido</Link></li><li>Garantía y servicio técnico</li><li>Envíos y entregas</li><li>Cambios y devoluciones</li><li>Preguntas frecuentes</li>
            <li><a href={whatsappLink('Hola, necesito ayuda')} target="_blank" rel="noreferrer" className="hover:text-white">Escríbenos por WhatsApp</a></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 font-semibold">Formas de pago</p>
          <PaymentIcons className="text-white" />
          <p className="mt-4 flex items-center gap-2 text-xs text-white/60"><Lock size={14} />Sitio protegido con cifrado SSL</p>
        </div>
      </div>
      <p className="container-x mt-12 border-t border-white/10 pt-6 text-xs text-white/40">© {new Date().getFullYear()} {STORE.name}. Todos los derechos reservados.</p>
    </footer>
  )
}

function WhatsAppFab() {
  return (
    <a href={whatsappLink(`Hola ${STORE.name}, necesito asesoría`)} target="_blank" rel="noreferrer" aria-label="Escríbenos por WhatsApp"
      className="fixed right-4 bottom-36 z-30 grid size-14 place-items-center rounded-full bg-[#25d366] text-white shadow-lift transition hover:scale-110 lg:bottom-6">
      <MessageCircle size={26} />
    </a>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <>
      <AnnouncementBar />
      <Header />
      <main><Outlet /></main>
      <Footer />
      <CartDrawer />
      <CompareBar />
      <TechiFab />
      <WhatsAppFab />
      <MobileNav />
    </>
  )
}
