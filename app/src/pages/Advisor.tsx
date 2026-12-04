import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, MessageCircle, Sparkles } from 'lucide-react'
import { useProducts } from '../services/catalog'
import { cx } from '../lib/format'
import { ProductCard } from '../components/ProductCard'
import { Mascot, type MascotMood } from '../components/Mascot'
import { ASK, QUESTIONS, moodFor, recommend, sayFor, type Form } from '../config/advisorQuiz'
import type { UseCase } from '../types'
import { openTechi } from '../services/assistant'

/** Abre el chat de Techi para preguntas abiertas (con IA) */
function ChatWithTechi({ text = '¿Prefieres contárselo con tus palabras?' }: { text?: string }) {
  return (
    <div className="mt-8 flex flex-col items-center gap-3 rounded-3xl bg-ink p-5 text-center text-white sm:flex-row sm:justify-between sm:text-left">
      <p className="flex items-center gap-2 text-sm text-white/80"><MessageCircle size={18} className="shrink-0 text-accent" />{text}</p>
      <button type="button" onClick={() => openTechi()} className="btn shrink-0 bg-accent px-6 py-3 font-techi text-sm font-bold tracking-wide text-ink hover:bg-sky">
        <Sparkles size={16} />Conversa con Techi
      </button>
    </div>
  )
}

/** Asesor de compra tipo "quiz" (inspirado en el quiz de Bushbalm), adaptado a tecnología. Lógica compartida: config/advisorQuiz.ts */
export default function Advisor() {
  const [step, setStep] = useState(0)
  const [use, setUse] = useState<UseCase>()
  const [form, setForm] = useState<Form>()
  const [budget, setBudget] = useState<number>()
  const [reaction, setReaction] = useState<{ text: string; mood: MascotMood } | null>(null)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Trae los equipos mejor valorados y los puntúa según las respuestas
  const { data: catalog } = useProducts({ sort: 'rating' }, 100)
  const results = step < 3 ? [] : recommend(catalog?.items ?? [], { use, form, budget })

  const questions = [
    { title: QUESTIONS[0].title, options: QUESTIONS[0].options.map((o) => ({ ...o, on: use === o.key, pick: () => setUse(o.key as UseCase) })) },
    { title: QUESTIONS[1].title, options: QUESTIONS[1].options.map((o) => ({ ...o, on: form === o.key, pick: () => setForm(o.key as Form) })) },
    { title: QUESTIONS[2].title, options: QUESTIONS[2].options.map((o) => ({ ...o, on: budget === Number(o.key), pick: () => setBudget(Number(o.key)) })) },
  ]

  // Techi reacciona a la respuesta y luego pasa a la siguiente pregunta
  const choose = (key: string, pick: () => void) => {
    if (reaction) return
    pick()
    window.scrollTo({ top: 0, behavior: 'smooth' }) // que se vea la reacción de Techi (en celular las opciones quedan abajo)
    setReaction({ text: sayFor(key), mood: moodFor(key) })
    timer.current = window.setTimeout(() => { setReaction(null); setStep((s) => s + 1) }, 700)
  }

  const techi =
    reaction ??
    (step < 3
      ? ASK[step]
      : !catalog
        ? { text: 'Buscando tus equipos ideales…', mood: 'thinking' as const }
        : results.length
          ? { text: '¡Listo! Estos son mis favoritos para ti 💙', mood: 'excited' as const }
          : { text: '¡Uy! No encontré equipos con eso. Prueba otra opción', mood: 'surprised' as const })

  return (
    <div className="container-x max-w-4xl py-10">
      <Mascot size={130} className="mb-2" mood={techi.mood} message={techi.text} />
      <div className="mb-8 text-center">
        <p className="eyebrow mb-2 inline-flex items-center gap-1 font-techi"><Sparkles size={14} />Techi {step < 3 ? `· Paso ${step + 1} de 3` : ''}</p>
        <div className="mx-auto mt-3 flex max-w-xs gap-2">{[0, 1, 2].map((i) => <div key={i} className={cx('h-1.5 flex-1 rounded-full transition', i <= step ? 'bg-brand' : 'bg-line')} />)}</div>
        {/* Visible desde el inicio (en celular las opciones ocupan toda la pantalla) */}
        {step < 3 && (
          <button type="button" onClick={() => openTechi()} className="mx-auto mt-5 flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 font-techi text-xs font-bold tracking-wide text-white shadow-[0_8px_22px_-8px_var(--color-brand)] transition hover:bg-brand">
            <MessageCircle size={15} className="text-accent" />Conversa con Techi
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {step < 3 ? (
          <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
            <h1 className="mb-8 text-center text-4xl font-extrabold sm:text-5xl">{questions[step].title}</h1>
            <div className="grid gap-3 sm:grid-cols-2">
              {questions[step].options.map((o) => (
                <button key={o.key} onClick={() => choose(o.key, o.pick)} disabled={!!reaction}
                  className={cx('flex items-center gap-4 rounded-3xl border-2 bg-white p-5 text-left text-lg font-semibold transition disabled:cursor-wait hover:-translate-y-0.5 hover:border-brand hover:shadow-soft', o.on ? 'border-brand' : 'border-transparent')}>
                  <span className="text-3xl">{o.emoji}</span>{o.label}
                </button>
              ))}
            </div>
            {step > 0 && !reaction && <button onClick={() => setStep(step - 1)} className="mx-auto mt-8 flex items-center gap-1 text-sm font-semibold text-ink-soft"><ArrowLeft size={16} />Atrás</button>}
          </motion.div>
        ) : (
          <motion.div key="results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="mb-2 text-center text-4xl font-extrabold sm:text-5xl">Tus equipos ideales ✨</h1>
            <p className="mb-10 text-center text-ink-soft">Seleccionados según tu uso, preferencia y presupuesto.</p>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{results.map((p) => <ProductCard key={p.id} product={p} />)}</div>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <button onClick={() => setStep(0)} className="btn-ghost">Volver a empezar</button>
              <Link to={`/catalogo${use ? `?uso=${use}` : ''}`} className="btn-primary">Ver más opciones</Link>
            </div>
            <ChatWithTechi text="¿Dudas entre estos equipos? Pregúntale lo que quieras" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
