import { API_URL } from '../lib/api'
import type { Product } from '../types'

export type ChatMessage = { role: 'user' | 'assistant'; content: string; products?: Product[]; mode?: 'ai' | 'basic' | 'faq' }

type Handlers = {
  onText: (delta: string) => void
  onProducts: (products: Product[]) => void
  onMeta?: (meta: { mode: 'ai' | 'basic' | 'faq' }) => void
}

/** Envía la conversación a Techi y va entregando la respuesta en partes (streaming SSE). */
export async function askTechi(messages: ChatMessage[], productSlug: string | undefined, h: Handlers, signal?: AbortSignal) {
  const res = await fetch(`${API_URL}/api/assistant/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: messages.slice(-12).map(({ role, content }) => ({ role, content })), productSlug }),
    signal,
  })
  if (res.status === 429) throw new Error('Muchas preguntas seguidas. Espera un momento y vuelve a intentarlo.')
  if (!res.ok || !res.body) throw new Error('Techi no pudo responder ahora. Inténtalo de nuevo.')

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    let cut: number
    while ((cut = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, cut)
      buffer = buffer.slice(cut + 2)
      const event = block.match(/^event: (.*)$/m)?.[1]
      const data = block.match(/^data: (.*)$/m)?.[1]
      if (!event || data === undefined) continue
      const payload = JSON.parse(data)
      if (event === 'text') h.onText(payload)
      else if (event === 'products') h.onProducts(payload)
      else if (event === 'meta') h.onMeta?.(payload)
    }
  }
}

/** Abre el chat de Techi desde cualquier parte de la tienda (opcionalmente con una pregunta). */
export function openTechi(question?: string) {
  window.dispatchEvent(new CustomEvent('techi:open', { detail: { question } }))
}
