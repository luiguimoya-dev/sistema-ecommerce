import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, EyeOff, MessageCircle, Plus, RotateCcw, Sparkles, X } from 'lucide-react'
import { STORE } from '../config/store'
import { ASK, QUESTIONS, answer, moodFor, recommend, sayFor, type QuizAnswers } from '../config/advisorQuiz'
import { defaultSelections, useCart } from '../store/shop'
import { cx, money, whatsappLink } from '../lib/format'
import { api } from '../lib/api'
import { askTechi, type ChatMessage } from '../services/assistant'
import type { Paginated, Product } from '../types'
import { Mascot, type MascotMood } from './Mascot'
import { ProductImage } from './ProductCard'

/**
 * Techi flotante en toda la tienda.
 * - Al tocarlo empieza el cuestionario básico (3 preguntas con botones) dentro del chat y recomienda 3 equipos.
 * - Debajo del chat: "Pregúntale a Techi" (preguntas abiertas con IA), "Asesor humano" (WhatsApp) y "Ocultar".
 */
const HIDE_KEY = 'techi-hidden'

type Option = { key: string; label: string; emoji: string }
type UiMessage = ChatMessage & { options?: Option[]; step?: number; local?: boolean; typing?: boolean }
type Job = { text: string; done: boolean; meta?: Partial<UiMessage>; onDone?: () => void }
/** Dónde Techi "envía" un mensaje y empieza otro: párrafo nuevo o líneas de cierre/pregunta */
const SPLIT = /^\n\n+|^\n(?=👉|💡|🎁|¿|Si prefieres|Puedes preguntarme|Te recomiendo|Para qué sirve)/

function tipFor(pathname: string, cartCount: number): { text: string; mood: MascotMood } {
  if (pathname.startsWith('/producto/')) return { text: '¿Dudas con este equipo? ¡Pregúntame! 😉', mood: 'wave' }
  if (pathname.startsWith('/catalogo')) return { text: '¿Muchas opciones? Te digo cuál te conviene en 3 preguntas', mood: 'thinking' }
  if (pathname === '/favoritos' || pathname === '/comparar') return { text: '¿No te decides? Te digo cuál te conviene', mood: 'thinking' }
  if (cartCount > 0) return { text: '¡Buena elección! 💙 ¿Alguna duda antes de comprar?', mood: 'love' }
  return { text: '¡Hola! Soy Techi, te ayudo a elegir en 3 preguntas', mood: 'wave' }
}

function suggestionsFor(pathname: string) {
  if (pathname.startsWith('/producto/')) return ['¿Me conviene este equipo?', '¿Sirve para juegos o diseño?', '¿Qué incluye la garantía?']
  return ['Laptop para la universidad hasta Bs 6.000', '¿Cuál es la mejor para gaming?', '¿Qué impresora gasta menos tinta?']
}

export function TechiFab() {
  const { pathname } = useLocation()
  const cartCount = useCart((s) => s.items.reduce((n, i) => n + i.quantity, 0))
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem(HIDE_KEY) === '1' } catch { return false }
  })
  const [open, setOpen] = useState(false)
  const [tip, setTip] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [mode, setMode] = useState<'quiz' | 'chat'>('quiz')
  const [messages, setMessages] = useState<UiMessage[]>([])
  const [quiz, setQuiz] = useState<{ step: number; answers: QuizAnswers }>({ step: 0, answers: {} })
  const [speaking, setSpeaking] = useState<'thinking' | 'writing' | null>(null)
  const [reaction, setReaction] = useState<MascotMood | null>(null)
  const [input, setInput] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const abort = useRef<AbortController | null>(null)
  // Cola de lo que Techi tiene que "decir": cada trabajo se escribe en vivo, en una o varias burbujas
  const jobs = useRef<Job[]>([])
  const pen = useRef({ bubble: false, pauseUntil: 0 })
  const busy = speaking !== null

  const productSlug = pathname.startsWith('/producto/') ? pathname.split('/')[2] : undefined

  // En el inicio, Techi ya está en el banner: aparece flotando al bajar (o si alguien lo abre)
  const onHome = pathname === '/'
  useEffect(() => {
    if (!onHome) return
    const check = () => setScrolled(window.scrollY > 700)
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [onHome])

  // Consejo según la página: aparece rápido y se va solo
  useEffect(() => {
    setTip(false)
    const show = window.setTimeout(() => setTip(true), 1500)
    const hide = window.setTimeout(() => setTip(false), 9000)
    return () => { window.clearTimeout(show); window.clearTimeout(hide) }
  }, [pathname])

  // Abrir el chat de preguntas desde otras partes de la tienda (botón "Pregúntale a Techi" del inicio)
  useEffect(() => {
    const onOpen = (e: Event) => {
      const q = (e as CustomEvent<{ question?: string }>).detail?.question
      setHidden(false)
      setOpen(true)
      setTip(false)
      startChat()
      if (q) void send(q)
    }
    window.addEventListener('techi:open', onOpen)
    return () => window.removeEventListener('techi:open', onOpen)
  })

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  useEffect(() => () => abort.current?.abort(), [])

  // ===== Escritura en vivo =====
  // Cada 28 ms: si toca empezar una burbuja, muestra "escribiendo…" un momento; luego escribe letra por letra.
  // Un párrafo nuevo, o líneas como "👉 Mi favorito…" o "¿…?", se envían como otro mensaje, igual que una persona.
  useEffect(() => {
    const patchLast = (fn: (m: UiMessage) => UiMessage) => setMessages((list) => [...list.slice(0, -1), fn(list.at(-1)!)])
    const id = window.setInterval(() => {
      const job = jobs.current[0]
      const p = pen.current
      if (!job) {
        setSpeaking((s) => (s ? null : s))
        return
      }
      const boundary = job.text.match(SPLIT)
      if (boundary) {
        job.text = job.text.slice(boundary[0].length)
        if (p.bubble) { p.bubble = false; return } // termina esta burbuja; la siguiente empieza con "escribiendo…"
      }
      if (!p.bubble) {
        if (!job.text && job.done) return finish(job)
        setMessages((list) => [...list, { role: 'assistant', content: '', typing: true, local: job.meta?.local }])
        p.bubble = true
        p.pauseUntil = Date.now() + 420 + Math.random() * 480
        setSpeaking('thinking')
        return
      }
      if (Date.now() < p.pauseUntil) return
      // Aún llegan datos (IA en streaming): espera para no partir un salto de línea a la mitad
      if (!job.done && /^\n?$/.test(job.text)) return
      if (!job.text) return finish(job)
      const chars = Array.from(job.text)
      let take = chars.slice(0, chars.length > 260 ? 5 : chars.length > 110 ? 3 : 2).join('')
      const nl = take.indexOf('\n')
      if (nl > 0) take = take.slice(0, nl) // se detiene antes del salto para revisar si empieza otro mensaje
      else if (nl === 0) take = '\n'
      job.text = job.text.slice(take.length)
      patchLast((m) => ({ ...m, typing: false, content: m.content + take }))
      setSpeaking('writing')
    }, 28)

    function finish(job: Job) {
      const hadBubble = pen.current.bubble // se lee ahora: React aplica el cambio de estado después
      setMessages((list) => {
        const last = list.at(-1)
        if (!last || last.role !== 'assistant' || !hadBubble) return list
        return [...list.slice(0, -1), { ...last, typing: false, ...job.meta }]
      })
      pen.current.bubble = false
      jobs.current.shift()
      job.onDone?.()
    }
    return () => window.clearInterval(id)
  }, [])

  /** Techi dice un texto (se escribe en vivo). meta se agrega al final: opciones, productos… */
  function say(text: string, meta?: Partial<UiMessage>, onDone?: () => void) {
    jobs.current.push({ text, done: true, meta: { local: true, ...meta }, onDone })
  }
  /** Respuesta que llega por partes (IA o servidor): se va completando mientras Techi escribe */
  function listen(): Job {
    const job: Job = { text: '', done: false, meta: {} }
    jobs.current.push(job)
    return job
  }
  function silence() {
    abort.current?.abort()
    jobs.current = []
    pen.current.bubble = false
    setMessages((list) => list.filter((m) => !m.typing))
    setSpeaking(null)
  }

  // ===== Cuestionario básico =====
  function startQuiz() {
    silence()
    setMode('quiz')
    setQuiz({ step: 0, answers: {} })
    setMessages([])
    sayQuestion(0)
  }
  const sayQuestion = (step: number) => say(`${ASK[step].text}\n**${QUESTIONS[step].title}**`, { options: QUESTIONS[step].options, step })

  function openFromFab() {
    setTip(false)
    if (open) return setOpen(false)
    setOpen(true)
    if (!messages.length && !jobs.current.length) startQuiz()
  }

  function pick(step: number, o: Option) {
    if (step !== quiz.step || busy) return
    const answers = answer(quiz.answers, step, o.key)
    setQuiz({ step: step + 1, answers })
    setReaction(moodFor(o.key))
    window.setTimeout(() => setReaction(null), 900)
    setMessages((list) => [...list.map((m) => (m.step === step ? { ...m, options: undefined } : m)), { role: 'user', content: `${o.emoji} ${o.label}` }])
    say(sayFor(o.key))
    if (step < QUESTIONS.length - 1) return sayQuestion(step + 1)

    // Última respuesta: recomienda los 3 mejores equipos
    const job = listen()
    job.meta = { local: true }
    api<Paginated<Product>>('/api/products?sort=rating&pageSize=100')
      .then(({ items }) => {
        const best = recommend(items, answers)
        job.text = best.length
          ? `¡Listo! Estos son mis favoritos para ti 💙 ${best.map((p) => `[[${p.slug}]]`).join(' ')}\n¿Tienes alguna duda? Toca **Pregúntale a Techi** y te respondo al instante.`
          : '¡Uy! No encontré equipos con esas opciones. Toca **Pregúntale a Techi** y cuéntame qué buscas.'
        job.meta = { local: true, products: best }
        job.onDone = () => { setReaction('excited'); window.setTimeout(() => setReaction(null), 1600) }
      })
      .catch(() => { job.text = 'No pude cargar el catálogo. Inténtalo de nuevo en un momento.' })
      .finally(() => { job.done = true })
  }

  // ===== Preguntas abiertas =====
  function startChat() {
    setMode('chat')
    const greeted = messages.some((m) => m.content.startsWith('¡Pregúntame')) || jobs.current.some((j) => j.text.startsWith('¡Pregúntame'))
    if (!greeted) say('¡Pregúntame lo que quieras! 💬\nPara qué sirve cada equipo, cuál te conviene según tu presupuesto o comparaciones entre modelos.')
    window.setTimeout(() => inputRef.current?.focus(), 120)
  }

  async function send(text: string) {
    const q = text.trim()
    if (!q || busy) return
    setInput('')
    setMode('chat')
    // Historial: las respuestas del cuestionario también sirven de contexto (debe empezar con el cliente)
    const history: ChatMessage[] = [...messages, { role: 'user' as const, content: q }].map(({ role, content }) => ({ role, content }))
    while (history[0]?.role === 'assistant') history.shift()
    setMessages((list) => [...list, { role: 'user', content: q }])
    const job = listen()
    setSpeaking('thinking')
    abort.current = new AbortController()
    try {
      await askTechi(history, productSlug, {
        onText: (delta) => { job.text += delta },
        onProducts: (products) => { job.meta = { ...job.meta, products } },
        onMeta: ({ mode }) => { job.meta = { ...job.meta, mode } },
      }, abort.current.signal)
    } catch (err) {
      if ((err as Error).name !== 'AbortError') job.text += (err as Error).message
    } finally {
      job.done = true
    }
  }

  const excluded = pathname === '/asesor' || pathname === '/checkout'
  if (hidden || (!open && (excluded || (onHome && !scrolled)))) return null

  const t = tipFor(pathname, cartCount)
  const hideTechi = () => {
    setOpen(false)
    setHidden(true)
    try { sessionStorage.setItem(HIDE_KEY, '1') } catch { /* ignorar */ }
  }
  const mood: MascotMood =
    reaction ?? (speaking === 'thinking' ? 'thinking' : speaking === 'writing' ? 'happy' : open ? (mode === 'quiz' && quiz.step < 3 ? ASK[quiz.step].mood : 'wave') : tip ? t.mood : 'idle')
  const showSuggestions = mode === 'chat' && !busy && /^(¡Pregúntame|Para qué sirve)/.test(messages.at(-1)?.content ?? '')

  return (
    <div className={open ? 'fixed inset-x-3 bottom-20 z-50 sm:inset-x-auto sm:left-6 lg:bottom-6' : 'fixed bottom-36 left-3 z-30 lg:bottom-6 lg:left-6'}>
      <AnimatePresence>
        {open && (
          <motion.section
            key="chat"
            role="dialog"
            aria-label="Chat con Techi"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            style={{ transformOrigin: 'bottom left' }}
            className="mb-2 flex h-[min(36rem,calc(100dvh-11rem))] w-full flex-col overflow-hidden rounded-3xl bg-white text-ink shadow-[0_24px_60px_-12px_rgba(11,45,91,0.45)] sm:w-[24rem]"
          >
            <header className="flex items-center gap-3 bg-ink px-4 py-3 text-white">
              <span className="relative grid size-9 place-items-center rounded-full bg-white/10"><Sparkles size={18} className="text-accent" /><span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-mint ring-2 ring-ink" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-techi text-sm font-bold tracking-wide">Techi · Asesor IA</p>
                <p className="text-xs text-white/60">{mode === 'quiz' ? `Cuestionario rápido${quiz.step < 3 ? ` · paso ${quiz.step + 1} de 3` : ''}` : 'Pregúntame lo que quieras'}</p>
              </div>
              <button onClick={startQuiz} aria-label="Empezar el cuestionario de nuevo" title="Empezar de nuevo" className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white"><RotateCcw size={16} /></button>
              <button onClick={() => setOpen(false)} aria-label="Cerrar chat" className="rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white"><X size={18} /></button>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-paper px-3 py-4" aria-live="polite">
              {messages.map((m, i) => (
                <Bubble key={i} m={m} typing={!!m.typing} onPick={(o) => m.step !== undefined && pick(m.step, o)} />
              ))}
              {showSuggestions && (
                <div className="flex flex-wrap gap-2">
                  {suggestionsFor(pathname).map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-brand/30 bg-white px-3 py-1.5 text-left text-xs font-semibold text-brand-dark transition hover:border-brand hover:bg-brand-soft">{s}</button>
                  ))}
                </div>
              )}
            </div>

            {mode === 'chat' && (
              <form onSubmit={(e: FormEvent) => { e.preventDefault(); void send(input) }} className="flex items-center gap-2 border-t border-line bg-white p-2.5">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={500}
                  placeholder="Escribe tu pregunta…"
                  aria-label="Tu pregunta para Techi"
                  className="min-w-0 flex-1 rounded-full bg-paper px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                />
                <button disabled={!input.trim() || !!busy} aria-label="Enviar" className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white transition hover:bg-brand-dark disabled:opacity-40"><ArrowUp size={18} /></button>
              </form>
            )}

            {/* Acciones debajo del chat */}
            <div className="grid grid-cols-3 gap-2 border-t border-line bg-white p-2.5">
              <button onClick={startChat} className={cx('flex flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-semibold transition', mode === 'chat' ? 'bg-brand text-white' : 'bg-brand-soft text-brand-dark hover:bg-brand hover:text-white')}>
                <Sparkles size={16} />Pregúntale a Techi
              </button>
              <a href={whatsappLink(`Hola ${STORE.name}, Techi me mandó: necesito asesoría`)} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 rounded-2xl bg-[#25d366]/12 px-2 py-2 text-[11px] font-semibold text-[#128c4b] transition hover:bg-[#25d366] hover:text-white">
                <MessageCircle size={16} />Asesor humano
              </a>
              <button onClick={hideTechi} className="flex flex-col items-center gap-1 rounded-2xl bg-paper px-2 py-2 text-[11px] font-semibold text-ink-soft transition hover:bg-line hover:text-ink">
                <EyeOff size={16} />Ocultar
              </button>
            </div>
          </motion.section>
        )}

        {!open && tip && (
          <motion.button
            key="tip"
            initial={{ opacity: 0, y: 8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            style={{ transformOrigin: 'bottom left' }}
            onClick={openFromFab}
            className="absolute bottom-full left-1 mb-1 w-[min(17rem,calc(100vw-1.5rem))] rounded-3xl bg-white p-4 text-left font-techi text-[12.5px] leading-snug font-semibold tracking-wide text-ink shadow-[0_18px_50px_-12px_rgba(11,45,91,0.35)]"
          >
            {t.text}
            <span className="mt-1 block font-sans text-xs font-medium text-brand">Toca para empezar →</span>
            <span className="absolute -bottom-1.5 left-9 size-3 rotate-45 bg-white" />
          </motion.button>
        )}
      </AnimatePresence>

      <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className={open ? 'hidden sm:block' : undefined}>
        <Mascot
          size={72}
          bubble={false}
          mood={mood}
          label={open ? 'Cerrar el chat de Techi' : 'Abrir a Techi, tu asesor virtual'}
          className="drop-shadow-[0_10px_18px_rgba(0,148,179,0.45)]"
          onPoke={openFromFab}
        />
      </motion.div>
    </div>
  )
}

/** Burbuja de mensaje: texto con **negritas** (sin los códigos [[producto]]), opciones del cuestionario y tarjetas de productos */
function Bubble({ m, typing, onPick }: { m: UiMessage; typing: boolean; onPick?: (o: Option) => void }) {
  const mine = m.role === 'user'
  const text = m.content.replace(/\s*\[\[[a-z0-9-]+\]\]/g, '').replace(/\s*\[\[[a-z0-9-]*$/, '')
  return (
    <div className={mine ? 'flex justify-end' : 'flex justify-start'}>
      <div className={mine ? 'max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2.5 text-sm text-white' : 'w-full max-w-[92%] space-y-2'}>
        {mine ? m.content : (
          <>
            <div className="inline-block rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 font-techi text-[12.5px] leading-relaxed tracking-wide shadow-soft">
              {typing && !text ? <TypingDots /> : <RichText text={text} />}
            </div>
            {m.options && (
              <div className="grid grid-cols-2 gap-2">
                {m.options.map((o) => (
                  <button key={o.key} onClick={() => onPick?.(o)} className="flex items-center gap-2 rounded-2xl border-2 border-transparent bg-white px-3 py-2.5 text-left text-xs font-semibold shadow-soft transition hover:-translate-y-0.5 hover:border-brand">
                    <span className="text-lg">{o.emoji}</span>{o.label}
                  </button>
                ))}
              </div>
            )}
            {m.products?.map((p) => <ProductChip key={p.id} p={p} />)}
          </>
        )}
      </div>
    </div>
  )
}

function RichText({ text: raw }: { text: string }) {
  // Mientras Techi escribe, un "**" sin cerrar no se muestra
  const text = (raw.match(/\*\*/g)?.length ?? 0) % 2 ? raw.replace(/\*\*(?![\s\S]*\*\*)/, '') : raw
  return (
    <>
      {text.split('\n').map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line.split(/(\*\*[^*]+\*\*)/g).map((part, k): ReactNode =>
            part.startsWith('**') && part.endsWith('**') ? <b key={k} className="font-semibold text-ink">{part.slice(2, -2)}</b> : part,
          )}
        </Fragment>
      ))}
    </>
  )
}

function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1" aria-label="Techi está escribiendo">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="size-2 rounded-full bg-brand" animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  )
}

function ProductChip({ p }: { p: Product }) {
  const add = useCart((s) => s.add)
  const soldOut = p.stock <= 0
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-3 shadow-soft">
      <Link to={`/producto/${p.slug}`} className="w-16 shrink-0 overflow-hidden rounded-xl"><ProductImage product={p} /></Link>
      <Link to={`/producto/${p.slug}`} className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{p.name}</p>
        <p className="text-sm font-bold text-brand-dark">{money(p.price)}{p.compareAtPrice && p.compareAtPrice > p.price ? <span className="ml-1.5 text-xs font-medium text-ink-soft line-through">{money(p.compareAtPrice)}</span> : null}</p>
        <p className="text-[11px] text-ink-soft">{soldOut ? 'Agotado' : p.stock <= 5 ? `¡Solo quedan ${p.stock}!` : 'En stock'}</p>
      </Link>
      <button disabled={soldOut} onClick={() => add(p, defaultSelections(p), 1)} aria-label={`Agregar ${p.name} al carrito`} className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-white transition hover:bg-brand disabled:opacity-30"><Plus size={16} /></button>
    </div>
  )
}
