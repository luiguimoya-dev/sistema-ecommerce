import type { MascotMood } from '../components/Mascot'
import { money } from '../lib/format'
import type { CategoryId, Product, UseCase } from '../types'
import { USE_CASES } from './useCases'

/**
 * Cuestionario básico de Techi (3 preguntas): se usa en la página /asesor y en el chat flotante.
 * Para cambiar preguntas, opciones o frases de Techi, edita este archivo.
 */
export type Form = CategoryId | 'any'
export type QuizAnswers = { use?: UseCase; form?: Form; budget?: number }

export const FORMS: { id: Form; label: string; emoji: string }[] = [
  { id: 'laptops', label: 'Portátil, para llevar', emoji: '💻' },
  { id: 'desktops', label: 'Escritorio, máxima potencia', emoji: '🖥️' },
  { id: 'all-in-one', label: 'Todo en uno, sin cables', emoji: '🖼️' },
  { id: 'any', label: 'No estoy seguro', emoji: '🤔' },
]

export const BUDGETS = [
  { max: 4000, label: `Hasta ${money(4000)}` },
  { max: 7000, label: `Hasta ${money(7000)}` },
  { max: 11000, label: `Hasta ${money(11000)}` },
  { max: 0, label: 'Busco lo mejor' },
]

/** Lo que dice Techi al elegir cada opción */
export const SAYS: Record<string, string> = {
  estudio: '¡A estudiar con todo! 📚 Busco algo liviano y rendidor',
  oficina: 'Productividad al máximo 💼 ¡Anotado!',
  gaming: '¡Gamer! 🎮 Buscaré una buena tarjeta gráfica',
  diseno: '¡Creativo! 🎨 Pantalla y colores de primera',
  hogar: 'Para toda la familia 🏠 ¡Me encanta!',
  empresa: 'Equipos confiables para tu empresa 🏢',
  laptops: '¡Para llevarla a todos lados! 💻',
  desktops: 'Máxima potencia, ¡buena elección! 🖥️',
  'all-in-one': 'Elegante y sin cables ✨',
  any: 'Tranquilo, yo te ayudo a decidir 😉',
  '0': '¡Lo mejor de lo mejor! 🚀',
}
export const sayFor = (key: string) => SAYS[key] ?? 'Perfecto, cuidaré tu bolsillo 💰'
export const moodFor = (key: string): MascotMood => (key === '0' || key === 'gaming' ? 'excited' : 'happy')

export const ASK: { text: string; mood: MascotMood }[] = [
  { text: '¡Hola! Soy Techi 👋 Cuéntame para qué la usarás', mood: 'wave' },
  { text: '¡Genial! Ahora, ¿qué formato te gusta más?', mood: 'happy' },
  { text: 'Último paso: ¿cuánto quieres invertir?', mood: 'thinking' },
]

export const QUESTIONS = [
  { title: '¿Para qué la usarás principalmente?', options: USE_CASES.map((u) => ({ key: u.id, label: u.label, emoji: u.emoji })) },
  { title: '¿Qué tipo de equipo prefieres?', options: FORMS.map((f) => ({ key: f.id, label: f.label, emoji: f.emoji })) },
  { title: '¿Cuál es tu presupuesto?', options: BUDGETS.map((b) => ({ key: String(b.max), label: b.label, emoji: '💰' })) },
]

/** Guarda la respuesta de la pregunta `step` en las respuestas */
export function answer(a: QuizAnswers, step: number, key: string): QuizAnswers {
  if (step === 0) return { ...a, use: key as UseCase }
  if (step === 1) return { ...a, form: key as Form }
  return { ...a, budget: Number(key) }
}

/** Puntúa los equipos según las respuestas y devuelve los 3 mejores */
export function recommend(products: Product[], { use, form, budget }: QuizAnswers) {
  return products
    .filter((p) => ['laptops', 'desktops', 'all-in-one'].includes(p.category) && p.stock > 0)
    .map((p) => ({
      p,
      score: (use && p.useCases.includes(use) ? 3 : 0) + (form === 'any' || p.category === form ? 2 : 0) + (!budget || p.price <= budget ? 2 : -3) + p.rating / 5,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((r) => r.p)
}
