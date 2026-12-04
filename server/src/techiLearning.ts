import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from './db.js'

/**
 * Techi aprende gratis:
 *  1. Las preguntas que no entiende se guardan (sin datos personales, solo el texto) para verlas en el panel.
 *  2. El administrador escribe "respuestas personalizadas" (palabras clave → respuesta). Techi las revisa
 *     antes que todo lo demás, en modo gratuito y también como contexto si algún día se activa la IA.
 */
export type Faq = { id: string; keywords: string[]; answer: string; hits?: number }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim()

const faqSchema = z.array(
  z.object({
    id: z.string().min(1).max(40),
    keywords: z.array(z.string().trim().min(2).max(80)).min(1, 'Agrega al menos una palabra clave').max(12),
    answer: z.string().trim().min(2, 'Escribe la respuesta').max(1200),
    hits: z.number().int().min(0).optional(),
  }),
).max(200)

let faqCache: Faq[] | null = null
export async function getFaq(): Promise<Faq[]> {
  if (faqCache) return faqCache
  const row = await db.setting.findUnique({ where: { key: 'techi-faq' } })
  try { faqCache = row ? (JSON.parse(row.value) as Faq[]) : [] } catch { faqCache = [] }
  return faqCache
}
async function saveFaq(list: Faq[]) {
  const data = faqSchema.parse(list)
  const value = JSON.stringify(data)
  await db.setting.upsert({ where: { key: 'techi-faq' }, update: { value }, create: { key: 'techi-faq', value } })
  faqCache = data
  return data
}

/**
 * Busca una respuesta personalizada. Cada palabra clave puede ser una frase ("pago con tarjeta"):
 * coincide si todas sus palabras están en la pregunta. Gana la que más palabras coincide.
 */
export function matchFaq(question: string, faq: Faq[]): Faq | null {
  const words = new Set(norm(question).split(' '))
  let best: Faq | null = null
  let bestScore = 0
  for (const f of faq) {
    for (const k of f.keywords) {
      const parts = norm(k).split(' ').filter(Boolean)
      if (parts.length && parts.every((p) => words.has(p) || [...words].some((w) => w.length > 4 && p.length > 4 && w.startsWith(p.slice(0, -1))))) {
        const score = parts.length * 10 + parts.join('').length
        if (score > bestScore) { best = f; bestScore = score }
      }
    }
  }
  if (best) void countHit(best.id)
  return best
}
async function countHit(id: string) {
  const list = await getFaq()
  const f = list.find((x) => x.id === id)
  if (!f) return
  f.hits = (f.hits ?? 0) + 1
  // se guarda cada 5 usos para no escribir en cada pregunta
  if (f.hits % 5 === 0) await db.setting.update({ where: { key: 'techi-faq' }, data: { value: JSON.stringify(list) } }).catch(() => {})
}

/** Guarda una pregunta no entendida (agrupa las repetidas y mantiene como máximo 500) */
export async function logUnanswered(question: string, page?: string) {
  const normalized = norm(question).slice(0, 300)
  if (normalized.length < 3) return
  try {
    await db.techiQuestion.upsert({
      where: { normalized },
      update: { count: { increment: 1 }, text: question.slice(0, 500), page: page ?? null },
      create: { normalized, text: question.slice(0, 500), page: page ?? null },
    })
    const total = await db.techiQuestion.count()
    if (total > 500) {
      const old = await db.techiQuestion.findMany({ orderBy: [{ count: 'asc' }, { updatedAt: 'asc' }], take: total - 500, select: { id: true } })
      await db.techiQuestion.deleteMany({ where: { id: { in: old.map((o) => o.id) } } })
    }
  } catch { /* nunca debe romper el chat */ }
}

export async function techiAdminRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate)

  app.get('/api/admin/techi', async () => {
    const [faq, questions] = await Promise.all([getFaq(), db.techiQuestion.findMany({ orderBy: [{ count: 'desc' }, { updatedAt: 'desc' }], take: 200 })])
    return { faq, questions }
  })
  app.put('/api/admin/techi/faq', { onRequest: [app.requireAdmin] }, async (req) => ({ faq: await saveFaq(req.body as Faq[]) }))
  app.delete('/api/admin/techi/questions/:id', async (req) => {
    await db.techiQuestion.delete({ where: { id: (req.params as { id: string }).id } })
    return { deleted: true }
  })
}
