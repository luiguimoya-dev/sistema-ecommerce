import type { UseCase } from '../types'

export const USE_CASES: { id: UseCase; label: string; emoji: string }[] = [
  { id: 'estudio', label: 'Estudio', emoji: '🎓' },
  { id: 'oficina', label: 'Oficina', emoji: '💼' },
  { id: 'gaming', label: 'Gaming', emoji: '🎮' },
  { id: 'diseno', label: 'Diseño y creación', emoji: '🎨' },
  { id: 'hogar', label: 'Hogar', emoji: '🏠' },
  { id: 'empresa', label: 'Empresa', emoji: '🏢' },
]

export const BADGES = ['Más vendido', 'Nuevo', 'Oferta', 'Elección del experto', 'Últimas unidades'] as const
