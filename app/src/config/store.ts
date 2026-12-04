import { API_URL } from '../lib/api'

/**
 * Datos de la tienda. Los valores reales se editan desde el panel (/admin/configuracion)
 * y se cargan desde la API al abrir la app (ver main.tsx). Estos son solo los valores
 * por defecto mientras no haya conexión ni configuración guardada.
 */
export interface StoreSettings {
  name: string
  logo: { imageUrl: string; height: number; showName: boolean; markBackground: boolean }
  tagline: string
  whatsapp: string // con código de país y sin "+", para enlaces wa.me
  phone: string // como se muestra al cliente
  email: string
  address: string
  city: string
  hours: string
  mapsUrl: string
  phoneCountryCode: string
  social: { facebook: string; instagram: string; tiktok: string }
  freeShippingThreshold: number
  shippingCost: number
  warrantyMonths: number
  returnDays: number
  stats: { customers: string; rating: number; reviews: string; yearsInBusiness: number }
  announcements: string[]
  payments: {
    qr: { enabled: boolean; imageUrl: string; note: string }
    transfer: { enabled: boolean; bank: string; accountHolder: string; accountNumber: string; accountType: string; idNumber: string }
    cod: { enabled: boolean; note: string }
  }
}

const DEFAULTS: StoreSettings = {
  name: 'NovaTech',
  logo: { imageUrl: '', height: 44, showName: true, markBackground: true },
  tagline: 'Tecnología que rinde. Garantía que respalda.',
  whatsapp: '59163635315',
  phone: '',
  email: '',
  address: 'Zona Villa Dolores, Calle 4 Nro. 38, Galería Nuevo Megacentro, Local 1',
  city: 'El Alto - La Paz',
  hours: 'Lunes a sábado de 9:00 a 20:30',
  mapsUrl: 'https://maps.app.goo.gl/KH2CvhvrqXWm1GgVA',
  phoneCountryCode: '591',
  social: { facebook: '', instagram: '', tiktok: '' },
  freeShippingThreshold: 3000,
  shippingCost: 50,
  warrantyMonths: 12,
  returnDays: 7,
  stats: { customers: '+12.000', rating: 4.8, reviews: '2.340', yearsInBusiness: 9 },
  announcements: ['Paga fácil con QR, transferencia o contra entrega'],
  payments: {
    qr: { enabled: true, imageUrl: '', note: '' },
    transfer: { enabled: true, bank: '', accountHolder: '', accountNumber: '', accountType: '', idNumber: '' },
    cod: { enabled: true, note: '' },
  },
}

/** Valores fijos de formato (no cambian desde el panel). */
const STATIC = { currency: 'BOB', currencySymbol: 'Bs', locale: 'es-BO' } as const

export const STORE: StoreSettings & typeof STATIC = { ...structuredClone(DEFAULTS), ...STATIC }

const CACHE_KEY = 'store-settings'

const apply = (s: Partial<StoreSettings>) => Object.assign(STORE, s, { logo: { ...DEFAULTS.logo, ...s.logo } })

/** Carga la configuración antes de mostrar la app. Si no hay red, usa la última guardada. */
export async function loadSettings() {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) apply(JSON.parse(cached))
  } catch { /* almacenamiento no disponible */ }
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 4000)
    const res = await fetch(`${API_URL}/api/settings`, { signal: ctrl.signal })
    clearTimeout(t)
    if (res.ok) {
      const s = (await res.json()) as StoreSettings
      apply(s)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(s)) } catch { /* ignorar */ }
    }
  } catch { /* sin conexión: se queda con la versión guardada o los valores por defecto */ }
  document.title = `${STORE.name} · Laptops, PCs, impresoras y accesorios con garantía`
}

/** Tras guardar desde el panel: actualiza la copia local para la próxima carga. */
export function cacheSettings(s: StoreSettings) {
  apply(s)
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(s)) } catch { /* ignorar */ }
}

export const PAYMENT_METHODS = {
  qr: { label: 'Pago con QR', short: 'QR', desc: 'Desde la app de cualquier banco' },
  transfer: { label: 'Transferencia bancaria', short: 'Transferencia', desc: 'Te mostramos los datos de la cuenta' },
  cod: { label: 'Contra entrega', short: 'Contra entrega', desc: 'Pagas al recibir tu pedido' },
} as const

export type PaymentMethod = keyof typeof PAYMENT_METHODS

export const enabledPayments = () => (Object.keys(PAYMENT_METHODS) as PaymentMethod[]).filter((k) => STORE.payments[k].enabled)

/** "QR, Transferencia o Contra entrega" según los métodos activos. */
export function paymentsText(conjunction = 'o', lower = false) {
  const names = enabledPayments().map((m) => (lower ? PAYMENT_METHODS[m].label.toLowerCase() : PAYMENT_METHODS[m].short))
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${conjunction} ${names.at(-1)}` : (names[0] ?? '')
}
