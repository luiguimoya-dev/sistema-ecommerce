import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Check, MessageCircleQuestion, Pencil, Plus, Trash2, X } from 'lucide-react'
import { api } from '../../lib/api'
import { useProducts } from '../../services/catalog'
import { useAdmin } from '../../store/admin'

/**
 * Enseñarle a Techi (gratis): preguntas que no entendió + respuestas personalizadas.
 * Techi revisa estas respuestas antes que todo lo demás.
 */
type Faq = { id: string; keywords: string[]; answer: string; hits?: number }
type Question = { id: string; text: string; page: string | null; count: number; updatedAt: string }

const STOP = new Set(['para', 'como', 'cual', 'cuál', 'cuanto', 'cuánto', 'tiene', 'tienen', 'quiero', 'busco', 'necesito', 'puedo', 'puedes', 'hola', 'gracias', 'favor', 'esta', 'este', 'esto', 'tienes', 'donde', 'dónde', 'cuando', 'cuándo', 'sobre', 'tambien', 'también', 'algun', 'alguna', 'unos', 'unas', 'pero', 'porque', 'hacen', 'hace'])
/** Sugiere palabras clave a partir de la pregunta del cliente */
const suggestKeywords = (text: string) =>
  [...new Set(text.toLowerCase().replace(/[¿?¡!.,;:()"]/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !STOP.has(w)))].slice(0, 4)

export default function TechiPage() {
  const isAdmin = useAdmin((s) => s.user?.role === 'ADMIN')
  const qc = useQueryClient()
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'techi'], queryFn: () => api<{ faq: Faq[]; questions: Question[] }>('/api/admin/techi') })
  const [editing, setEditing] = useState<(Faq & { fromQuestion?: string }) | null>(null)

  const saveFaq = useMutation({
    mutationFn: (faq: Faq[]) => api<{ faq: Faq[] }>('/api/admin/techi/faq', { method: 'PUT', json: faq }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'techi'] }),
  })
  const dismiss = useMutation({
    mutationFn: (id: string) => api(`/api/admin/techi/questions/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'techi'] }),
  })

  if (error) return <p className="rounded-2xl bg-hot/10 p-4 font-semibold text-hot">{(error as Error).message}</p>
  if (isLoading || !data) return <div className="h-96 animate-pulse rounded-3xl bg-white" />
  const { faq, questions } = data

  const submit = async (f: Faq & { fromQuestion?: string }) => {
    const { fromQuestion, ...item } = f
    const list = faq.some((x) => x.id === item.id) ? faq.map((x) => (x.id === item.id ? item : x)) : [item, ...faq]
    await saveFaq.mutateAsync(list)
    if (fromQuestion) await dismiss.mutateAsync(fromQuestion)
    setEditing(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold"><Bot className="text-brand" />Enseñar a Techi</h1>
          <p className="max-w-2xl text-sm text-ink-soft">Techi funciona gratis en tu servidor. Aquí ves las preguntas que no entendió y le enseñas la respuesta: desde ese momento la usará con todos tus clientes.</p>
        </div>
        {isAdmin && <button onClick={() => setEditing({ id: crypto.randomUUID().slice(0, 12), keywords: [], answer: '' })} className="btn-primary"><Plus size={16} />Nueva respuesta</button>}
      </div>
      {!isAdmin && <p className="rounded-2xl bg-sun/20 p-3 text-sm font-semibold">Solo un administrador puede guardar respuestas.</p>}

      {/* Preguntas sin respuesta */}
      <section className="rounded-3xl bg-white p-5 shadow-soft">
        <h2 className="mb-1 flex items-center gap-2 text-lg font-bold"><MessageCircleQuestion size={20} className="text-hot" />Preguntas que Techi no entendió <span className="rounded-full bg-hot/10 px-2 text-sm text-hot">{questions.length}</span></h2>
        <p className="mb-4 text-sm text-ink-soft">Ordenadas por cuántas veces se repitieron. Enseña primero las más frecuentes.</p>
        {questions.length === 0 ? (
          <p className="rounded-2xl bg-paper p-4 text-sm text-ink-soft">¡Nada pendiente! Techi entendió todas las preguntas recientes. 🎉</p>
        ) : (
          <ul className="divide-y divide-line">
            {questions.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="rounded-full bg-paper px-2.5 py-1 text-xs font-bold text-ink-soft">×{q.count}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">“{q.text}”</p>
                  <p className="text-xs text-ink-soft">{new Date(q.updatedAt).toLocaleString('es-BO')}{q.page ? ` · en la ficha ${q.page}` : ''}</p>
                </div>
                {isAdmin && (
                  <button onClick={() => setEditing({ id: crypto.randomUUID().slice(0, 12), keywords: suggestKeywords(q.text), answer: '', fromQuestion: q.id })} className="btn-brand px-4 py-2 text-sm"><Pencil size={14} />Enseñar respuesta</button>
                )}
                <button onClick={() => dismiss.mutate(q.id)} className="btn-ghost px-3 py-2 text-sm" aria-label="Descartar pregunta"><X size={14} />Descartar</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Respuestas personalizadas */}
      <section className="rounded-3xl bg-white p-5 shadow-soft">
        <h2 className="mb-1 text-lg font-bold">Respuestas personalizadas <span className="rounded-full bg-brand-soft px-2 text-sm text-brand-dark">{faq.length}</span></h2>
        <p className="mb-4 text-sm text-ink-soft">Si la pregunta del cliente contiene todas las palabras de alguna palabra clave, Techi responde con tu texto.</p>
        {faq.length === 0 ? (
          <p className="rounded-2xl bg-paper p-4 text-sm text-ink-soft">Aún no hay respuestas. Ejemplos útiles: “armado de PC”, “factura”, “mantenimiento”, “compra por mayor”, “instalación de programas”.</p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {faq.map((f) => (
              <li key={f.id} className="rounded-2xl border border-line p-4">
                <div className="mb-2 flex flex-wrap gap-1.5">{f.keywords.map((k) => <span key={k} className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-dark">{k}</span>)}</div>
                <p className="line-clamp-3 text-sm whitespace-pre-line text-ink-soft">{f.answer.replace(/\s*\[\[[a-z0-9-]+\]\]/g, '')}</p>
                <div className="mt-3 flex items-center gap-2 text-xs text-ink-soft">
                  <span>Usada {f.hits ?? 0} veces</span>
                  {isAdmin && (
                    <>
                      <button onClick={() => setEditing(f)} className="ml-auto chip"><Pencil size={12} />Editar</button>
                      <button onClick={() => confirm('¿Eliminar esta respuesta?') && saveFaq.mutate(faq.filter((x) => x.id !== f.id))} className="chip text-hot"><Trash2 size={12} />Eliminar</button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && <Editor initial={editing} onCancel={() => setEditing(null)} onSave={submit} saving={saveFaq.isPending} error={saveFaq.error?.message} />}
    </div>
  )
}

function Editor({ initial, onCancel, onSave, saving, error }: {
  initial: Faq & { fromQuestion?: string }; onCancel: () => void; onSave: (f: Faq & { fromQuestion?: string }) => void; saving: boolean; error?: string
}) {
  const [keywords, setKeywords] = useState(initial.keywords.join(', '))
  const [answer, setAnswer] = useState(initial.answer)
  const { data: catalog } = useProducts({ sort: 'rating' }, 100)
  const list = keywords.split(',').map((k) => k.trim()).filter(Boolean)

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={onCancel}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => { e.preventDefault(); onSave({ ...initial, keywords: list, answer: answer.trim() }) }}
        className="max-h-[90dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-3xl bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <p className="font-display text-xl font-bold">Respuesta de Techi</p>
          <button type="button" onClick={onCancel} aria-label="Cerrar"><X /></button>
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Palabras clave (separadas por comas)</span>
          <input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="factura, nit, facturan" className="input" required />
          <span className="block text-xs text-ink-soft">Cada una puede ser una palabra o frase. Ejemplo: “armado de pc” coincide con “¿hacen armado de PC gamer?”.</span>
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Respuesta</span>
          <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={6} required maxLength={1200} className="input" placeholder="La factura no está incluida en el precio. Consúltanos por WhatsApp. 🧾" />
          <span className="block text-xs text-ink-soft">Usa **texto** para negrita. Un párrafo nuevo (línea en blanco) hace que Techi lo envíe como otro mensaje.</span>
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Recomendar un producto (opcional)</span>
          <select
            value=""
            onChange={(e) => { const p = catalog?.items.find((x) => x.slug === e.target.value); if (p) setAnswer((a) => `${a}${a && !a.endsWith('\n') ? '\n' : ''}👉 **${p.name}** [[${p.slug}]]`) }}
            className="input"
          >
            <option value="">Agregar tarjeta de producto…</option>
            {catalog?.items.map((p) => <option key={p.id} value={p.slug}>{p.name}</option>)}
          </select>
          <span className="block text-xs text-ink-soft">El producto aparece en el chat con foto, precio y botón de compra.</span>
        </label>
        {error && <p className="text-sm font-semibold text-hot">{error}</p>}
        <div className="flex gap-2">
          <button disabled={saving || !list.length || !answer.trim()} className="btn-primary"><Check size={16} />{saving ? 'Guardando…' : 'Guardar respuesta'}</button>
          <button type="button" onClick={onCancel} className="btn-ghost">Cancelar</button>
        </div>
      </form>
    </div>
  )
}
