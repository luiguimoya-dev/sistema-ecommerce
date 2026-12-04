import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Sparkles, ShieldCheck, Star, ChevronDown, Gift, Wrench, Users, Award, MessageCircle } from 'lucide-react'
import { paymentsText, STORE } from '../config/store'
import { useBrands, useBundles, useCategories, useProducts, useProductsByIds, useSubscribe } from '../services/catalog'
import { useCart, useLists } from '../store/shop'
import { cx, money } from '../lib/format'
import { ProductCard, ProductGrid, ProductImage } from '../components/ProductCard'
import { ProductVisual } from '../components/ProductVisual'
import { Mascot, type MascotMood } from '../components/Mascot'
import { MiniTechi, type MiniPose } from '../components/MiniTechi'
import { openTechi } from '../services/assistant'
import { SectionHeading, Stars, TrustStrip } from '../components/ui'
import type { CategoryId, Product } from '../types'

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -right-32 size-[520px] rounded-full bg-brand/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 size-[400px] rounded-full bg-accent/20 blur-3xl" />
      <div className="container-x relative grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-soft">
            <Stars rating={5} size={13} />
            <span className="text-xs font-semibold">{STORE.stats.rating}/5 · {STORE.stats.reviews} reseñas verificadas</span>
          </div>
          <h1 className="text-[2.6rem] leading-[0.95] font-extrabold sm:text-6xl lg:text-7xl">
            La compu <span className="relative inline-block text-brand">perfecta<svg viewBox="0 0 200 12" className="absolute -bottom-2 left-0 w-full" aria-hidden><path d="M2 9 Q100 -2 198 8" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" /></svg></span>,
            <br />sin complicaciones.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-ink-soft">
            Laptops, PCs, All in One, impresoras y accesorios <b className="text-ink">100% originales</b>, con garantía oficial y asesoría de expertos reales.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/catalogo" className="btn-primary px-7 py-4 text-base">Ver productos <ArrowRight size={18} /></Link>
            <Link to="/asesor" className="btn-ghost px-7 py-4 text-base"><Sparkles size={18} className="text-brand" />Encuentra tu equipo en 1 min</Link>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
            {[[STORE.stats.customers, 'clientes felices'], [`${STORE.warrantyMonths} meses`, 'de garantía'], [`${STORE.stats.yearsInBusiness} años`, 'de experiencia']].map(([v, l]) => (
              <div key={l}><dt className="font-display text-2xl font-bold">{v}</dt><dd className="text-xs text-ink-soft">{l}</dd></div>
            ))}
          </dl>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.1 }} className="relative mx-auto w-full max-w-lg">
          <div className="animate-float overflow-hidden rounded-[2.5rem] shadow-lift">
            <ProductVisual category="laptops" colors={['#2b2f3a', '#0094b3']} />
          </div>
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }} className="absolute top-8 -left-4 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-lift sm:-left-10">
            <span className="grid size-10 place-items-center rounded-xl bg-mint/15 text-mint"><ShieldCheck size={20} /></span>
            <div><p className="text-sm font-bold">Garantía oficial</p><p className="text-xs text-ink-soft">{STORE.warrantyMonths} meses incluidos</p></div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.8 }} className="absolute -right-2 bottom-10 rounded-2xl bg-white p-3 shadow-lift sm:-right-8">
            <div className="flex items-center gap-1 text-sun">{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={14} className="fill-sun" />)}</div>
            <p className="mt-1 max-w-[180px] text-xs">“Me asesoraron por WhatsApp y llegó al día siguiente.”</p>
            <p className="mt-1 text-[11px] font-semibold text-ink-soft">— Carla M., compra verificada</p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

const CATEGORY_ART: Record<string, string[]> = {
  laptops: ['#8a94a6', '#2b2f3a'],
  desktops: ['#2b2f3a', '#0094b3'],
  'all-in-one': ['#e8e9ee', '#0094b3'],
  printers: ['#2b2f3a', '#f5b83d'],
  accessories: ['#3a3f4b', '#00d1c1'],
  tablets: ['#0b2d5b', '#00d1c1'],
  projectors: ['#f2f6fa', '#0094b3'],
}

function Categories() {
  const { data: cats = [] } = useCategories()
  return (
    <section className="container-x py-12">
      <SectionHeading eyebrow="Explora" title="¿Qué estás buscando?" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 xl:grid-cols-7">
        {cats.map((c, i) => {
          const sample = { colors: CATEGORY_ART[c.id] }
          return (
            <Link key={c.id} to={`/catalogo/${c.id}`} className={cx('group relative overflow-hidden rounded-3xl bg-white p-4 shadow-soft transition hover:-translate-y-1 hover:shadow-lift', i === 0 && 'col-span-2 sm:col-span-1')}>
              <div className="overflow-hidden rounded-2xl transition duration-500 group-hover:scale-105">
                <ProductVisual category={c.id} colors={sample?.colors ?? ['#2b2f3a', c.color]} shape={c.id === 'accessories' ? 'headset' : undefined} />
              </div>
              <p className="mt-3 font-display text-lg leading-tight font-bold [overflow-wrap:anywhere] xl:text-base">{c.name}</p>
              <p className="flex items-center gap-1 text-xs text-ink-soft">{c.description}<ArrowRight size={12} className="transition group-hover:translate-x-1" /></p>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

function BestSellers() {
  const [tab, setTab] = useState<CategoryId | 'all'>('all')
  const { data: cats = [] } = useCategories()
  const { data, isLoading } = useProducts(tab === 'all' ? { sort: 'relevance' } : { category: tab, sort: 'rating' }, 8)
  return (
    <section className="container-x py-12">
      <SectionHeading eyebrow="Lo que todos están comprando" title="Los más vendidos" action={<Link to="/catalogo" className="hidden items-center gap-1 text-sm font-semibold hover:text-brand sm:flex">Ver todo <ArrowRight size={16} /></Link>} />
      <div className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 no-scrollbar">
        {[{ id: 'all' as const, name: 'Todos' }, ...cats].map((c) => (
          <button key={c.id} onClick={() => setTab(c.id)} className={cx('chip shrink-0', tab === c.id && 'chip-on')}>{c.name}</button>
        ))}
      </div>
      <ProductGrid products={data?.items} loading={isLoading} />
    </section>
  )
}

/** Techi repite en bucle los 3 pasos del cuestionario, resumidos (step: paso que se resalta debajo) */
const TECHI_LINES: { text: string; mood: MascotMood; step?: number }[] = [
  { text: '¡Hola! Soy Techi 👋 Te ayudo en 3 pasos', mood: 'wave' },
  { text: '1️⃣ Dime para qué la usarás: estudio, trabajo o juegos', mood: 'thinking', step: 0 },
  { text: '2️⃣ Elige el tipo: laptop, PC o All in One 💻', mood: 'happy', step: 1 },
  { text: '3️⃣ Cuéntame tu presupuesto 💰', mood: 'thinking', step: 2 },
  { text: '¡Y te recomiendo los 3 mejores para ti! ✨', mood: 'excited', step: 3 },
]
const STEP_CHIPS = ['Uso', 'Tipo', 'Presupuesto']
const STEP_POSES: MiniPose[] = ['study', 'search', 'wallet']
const STEP_HINTS = ['Techi estudiando y jugando', 'Techi buscando con una lupa', 'Techi revisando su billetera']

/**
 * Un solo Techi pequeño que viaja de paso en paso (debajo de los chips) haciendo el gesto de cada uno:
 * estudia o juega (uso), busca con lupa (tipo) y revisa su billetera (presupuesto). Al final, celebra.
 */
function StepTraveler({ step }: { step?: number }) {
  const target = step === undefined ? 0 : Math.min(step, 2)
  const pose: MiniPose = step === 3 ? 'celebrate' : STEP_POSES[target]
  const [moving, setMoving] = useState(false)
  const [direction, setDirection] = useState<1 | -1>(1)
  const prev = useRef(target)
  useEffect(() => {
    if (prev.current === target) return
    setDirection(target > prev.current ? 1 : -1)
    prev.current = target
    setMoving(true)
    const t = window.setTimeout(() => setMoving(false), 750)
    return () => window.clearTimeout(t)
  }, [target])

  return (
    <div className="relative mt-1 h-[100px]" aria-live="polite">
      <motion.div
        className="absolute top-0 -translate-x-1/2"
        initial={false}
        animate={{ left: `${(target * 2 + 1) * (100 / 6)}%` }}
        transition={{ type: 'spring', stiffness: 70, damping: 15 }}
      >
        <MiniTechi pose={pose} moving={moving} direction={direction} active={!moving} size={88} />
      </motion.div>
      <span className="sr-only">{step === 3 ? 'Techi celebra: te recomienda los 3 mejores equipos' : STEP_HINTS[target]}</span>
    </div>
  )
}

function AdvisorBanner({ first = false }: { first?: boolean }) {
  const [i, setI] = useState(0)
  const [poked, setPoked] = useState(false)
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % TECHI_LINES.length), 3200)
    return () => window.clearInterval(t)
  }, [])
  useEffect(() => {
    if (!poked) return
    const t = window.setTimeout(() => setPoked(false), 2600)
    return () => window.clearTimeout(t)
  }, [poked])
  const line: (typeof TECHI_LINES)[number] = poked ? { text: '¡Jiji, me haces cosquillas! ¿Empezamos? ✨', mood: 'excited' } : TECHI_LINES[i]

  return (
    <section className={cx('container-x', first ? 'pt-6 pb-4 sm:pt-8' : 'py-12')}>
      <div className="relative overflow-hidden rounded-[2rem] bg-ink p-6 text-white sm:p-10 lg:p-12">
        <div className="absolute -top-20 -right-20 size-80 rounded-full bg-brand/50 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 size-72 rounded-full bg-accent/30 blur-3xl" />
        <div className="relative grid items-center gap-2 md:grid-cols-[1fr_auto] md:gap-8">
          <div className="order-2 max-w-xl md:order-1">
            <p className="font-techi text-xs font-bold tracking-[0.2em] text-accent uppercase">Techi · Asesor inteligente</p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-5xl">¿No sabes cuál elegir? Te ayudamos en 3 preguntas.</h2>
            <p className="mt-4 text-white/70">Dinos para qué la usarás y tu presupuesto. Techi te recomienda el equipo ideal, sin tecnicismos.</p>
            {/* Los 3 pasos, sincronizados con lo que dice Techi */}
            <div className="mt-5 max-w-md">
              <ol className="grid grid-cols-3 gap-2" aria-label="Pasos del asesor">
                {STEP_CHIPS.map((label, k) => {
                  const active = line.step === k || line.step === 3
                  return (
                    <li key={label} className="relative flex justify-center">
                      <span className={cx('flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-all duration-500 sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs', active ? 'border-accent bg-accent text-ink shadow-[0_0_18px_-2px_var(--color-accent)]' : 'border-white/20 text-white/70')}>
                        <span className={cx('grid size-4 place-items-center rounded-full font-techi text-[9px] font-bold sm:size-5 sm:text-[10px]', active ? 'bg-ink text-accent' : 'bg-white/10')}>{k + 1}</span>{label}
                      </span>
                      {k < 2 && <span aria-hidden className="absolute top-1 -right-1.5 hidden text-white/30 sm:top-1.5 sm:-right-1 sm:block">→</span>}
                    </li>
                  )
                })}
              </ol>
              <StepTraveler step={line.step} />
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Link to="/asesor" className="btn bg-white px-7 py-4 text-base text-ink hover:bg-brand-soft"><Sparkles size={18} />Empezar con <span className="font-techi font-bold">Techi</span></Link>
              <button type="button" onClick={() => openTechi()} className="btn border border-white/25 px-6 py-4 text-base text-white hover:bg-white/10"><MessageCircle size={18} />Pregúntale a Techi</button>
              <span className="w-full text-sm text-white/60">Gratis · responde al instante · sin compromiso</span>
            </div>
          </div>
          <Mascot size={180} className="order-1 mx-auto md:order-2 md:mr-6" mood={line.mood} message={line.text} onPoke={() => setPoked(true)} />
        </div>
      </div>
    </section>
  )
}

function Bundles() {
  const add = useCart((s) => s.add)
  const addAll = (products: Product[]) => products.forEach((p) => add(p))
  const { data: bundles = [] } = useBundles()
  if (bundles.length === 0) return null
  return (
    <section className="container-x py-12">
      <SectionHeading eyebrow="Ahorra más" title="Combos armados por expertos" />
      <div className="grid gap-5 md:grid-cols-3">
        {bundles.map((b) => (
          <div key={b.id} className="flex flex-col rounded-3xl bg-white p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <span className="rounded-full bg-hot/10 px-3 py-1 text-xs font-bold text-hot">Ahorra {b.discountPct}%</span>
              <Gift size={18} className="text-ink-soft" />
            </div>
            <div className="flex -space-x-4">
              {b.products.map((p) => <div key={p.id} className="w-1/3 overflow-hidden rounded-2xl ring-4 ring-white"><ProductImage product={p} /></div>)}
            </div>
            <h3 className="mt-5 text-xl font-bold">{b.name}</h3>
            <p className="text-sm text-ink-soft">{b.description}</p>
            <div className="mt-auto flex items-end justify-between pt-5">
              <div>
                <p className="text-sm text-ink-soft line-through">{money(b.total)}</p>
                <p className="font-display text-2xl font-bold">{money(b.finalPrice)}</p>
              </div>
              <button onClick={() => addAll(b.products)} className="btn-primary">Agregar combo</button>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-soft">* El descuento se aplica automáticamente al finalizar la compra si llevas todos los productos del combo.</p>
    </section>
  )
}

const REASONS = [
  { icon: Award, title: 'Distribuidor autorizado', text: 'Trabajamos directo con las marcas. Cero réplicas, cero sorpresas.' },
  { icon: Wrench, title: 'Servicio técnico propio', text: 'Si algo falla, lo resolvemos aquí. Sin enviar tu equipo al exterior.' },
  { icon: Users, title: 'Asesores, no vendedores', text: 'Te recomendamos lo que necesitas, aunque cueste menos.' },
  { icon: ShieldCheck, title: 'Compra protegida', text: `Si no es lo que esperabas, tienes ${STORE.returnDays} días para cambiarlo.` },
]

function WhyUs() {
  return (
    <section className="container-x py-12">
      <div className="grid gap-10 rounded-[2rem] bg-brand-soft p-8 sm:p-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="eyebrow">¿Por qué {STORE.name}?</p>
          <h2 className="mt-3 text-4xl font-extrabold">Más de {STORE.stats.customers} personas ya confían en nosotros.</h2>
          <p className="mt-4 text-ink-soft">Llevamos {STORE.stats.yearsInBusiness} años ayudando a estudiantes, profesionales y empresas a elegir la tecnología correcta.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {REASONS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white p-5">
              <Icon className="mb-3 text-brand" />
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-sm text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const TESTIMONIALS = [
  { name: 'Valeria S.', role: 'Estudiante de arquitectura', text: 'Me recomendaron una laptop que corre AutoCAD perfecto y estaba dentro de mi presupuesto.' },
  { name: 'Ing. Roberto C.', role: 'Gerente, Constructora RC', text: 'Equipamos toda la oficina con ellos. Facturación, entrega e instalación impecables.' },
  { name: 'Diego F.', role: 'Gamer y streamer', text: 'La PC gamer llegó probada y con cables ordenados. Se nota el cariño en el armado.' },
  { name: 'María José L.', role: 'Contadora', text: 'Mi impresora EcoTank me ahorra un montón. Me explicaron cómo instalarla por videollamada.' },
  { name: 'Fernando G.', role: 'Diseñador gráfico', text: 'El All in One de 27” es una joya. Precio justo y la garantía me dio total tranquilidad.' },
]

function Testimonials() {
  const list = [...TESTIMONIALS, ...TESTIMONIALS]
  return (
    <section className="py-12">
      <div className="container-x"><SectionHeading eyebrow="Reseñas reales" title="Lo que dicen nuestros clientes" /></div>
      <div className="overflow-hidden">
        <div className="flex w-max animate-marquee gap-4 hover:[animation-play-state:paused]">
          {list.map((t, i) => (
            <figure key={i} className="w-80 shrink-0 rounded-3xl bg-white p-6 shadow-soft">
              <Stars rating={5} />
              <blockquote className="mt-3 text-sm leading-relaxed">“{t.text}”</blockquote>
              <figcaption className="mt-4 text-sm"><b>{t.name}</b><span className="block text-xs text-ink-soft">{t.role} · Compra verificada</span></figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}

function BrandsBar() {
  const { data: brands = [] } = useBrands()
  return (
    <section className="container-x py-10">
      <p className="mb-6 text-center text-xs font-semibold tracking-[0.2em] text-ink-soft uppercase">Distribuidor de las mejores marcas</p>
      <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
        {brands.map((b) => <span key={b} className="font-display text-2xl font-bold text-ink/30 transition hover:text-ink">{b}</span>)}
      </div>
    </section>
  )
}

function RecentlyViewed() {
  const { data: recent = [] } = useProductsByIds(useLists((s) => s.recent))
  if (recent.length === 0) return null
  return (
    <section className="container-x py-12">
      <SectionHeading eyebrow="Sigue donde te quedaste" title="Vistos recientemente" />
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 no-scrollbar">
        {recent.map((p) => <div key={p.id} className="w-60 shrink-0 snap-start"><ProductCard product={p} /></div>)}
      </div>
    </section>
  )
}

const FAQ = [
  ['¿Los productos son originales?', 'Sí. Somos distribuidores autorizados; todos los equipos llegan sellados, con factura y garantía oficial de la marca.'],
  ['¿Cuánto tarda el envío?', 'En la ciudad entregamos en 24 h hábiles. A otros departamentos, de 1 a 3 días hábiles con envío asegurado.'],
  ['¿Qué métodos de pago aceptan?', `Aceptamos ${paymentsText('y', true)}. Al confirmar tu pedido te mostramos cómo pagar.`],
  ['¿Qué pasa si mi equipo falla?', `Tienes ${STORE.warrantyMonths} meses de garantía. Nuestro servicio técnico lo revisa y, si corresponde, lo reparamos o reemplazamos sin costo.`],
  ['¿Puedo cambiar un producto?', `Sí, tienes ${STORE.returnDays} días para cambios si el producto está en su empaque original.`],
]

function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className="container-x max-w-3xl py-12">
      <SectionHeading eyebrow="Resolvemos tus dudas" title="Preguntas frecuentes" />
      <div className="divide-y divide-line rounded-3xl bg-white px-6">
        {FAQ.map(([q, a], i) => (
          <div key={q}>
            <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 py-5 text-left font-semibold">
              {q}<ChevronDown size={18} className={cx('shrink-0 transition', open === i && 'rotate-180')} />
            </button>
            <motion.div initial={false} animate={{ height: open === i ? 'auto' : 0, opacity: open === i ? 1 : 0 }} className="overflow-hidden">
              <p className="pb-5 text-sm text-ink-soft">{a}</p>
            </motion.div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const subscribe = useSubscribe()
  return (
    <section className="container-x py-12">
      <div className="grid items-center gap-6 rounded-[2rem] bg-gradient-to-br from-brand to-accent p-8 text-white sm:p-12 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-extrabold sm:text-4xl">Bs 100 de descuento en tu primera compra</h2>
          <p className="mt-2 text-white/80">Suscríbete y recibe ofertas exclusivas, lanzamientos y alertas de stock antes que nadie.</p>
        </div>
        {subscribe.isSuccess ? (
          <p className="rounded-2xl bg-white/15 p-5 text-center font-semibold">¡Listo! Te enviaremos tu cupón a tu correo 🎉</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); subscribe.mutate(email) }} className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" className="input flex-1 border-transparent text-ink" />
              <button disabled={subscribe.isPending} className="btn bg-ink text-white hover:bg-ink/80">{subscribe.isPending ? 'Enviando…' : 'Quiero mi cupón'}</button>
            </div>
            {subscribe.error && <p className="text-sm font-semibold text-white">{subscribe.error.message}</p>}
          </form>
        )}
      </div>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <AdvisorBanner first />
      <Hero />
      <section className="container-x"><TrustStrip /></section>
      <Categories />
      <BestSellers />
      <Bundles />
      <WhyUs />
      <Testimonials />
      <RecentlyViewed />
      <BrandsBar />
      <Faq />
      <Newsletter />
    </>
  )
}
