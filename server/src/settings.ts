import { z } from 'zod'
import { db } from './db.js'

/**
 * Datos de la empresa y reglas comerciales editables desde el panel (/admin/configuracion).
 * Todo es público (se muestra en la tienda): no guardes aquí contraseñas ni claves.
 */
const digits = z.string().trim().regex(/^\d{8,15}$/, 'Escribe el número con código de país y sin espacios, ej. 59171234567')
const optionalUrl = z.union([z.literal(''), z.url('Enlace inválido (debe empezar con https://)')]).default('')

export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(40),
  /** Logo: imagen subida (vacía = logo NT de la marca), alto en píxeles, nombre al lado y fondo del ícono */
  logo: z.object({
    imageUrl: z.string().max(300),
    height: z.number().int().min(24).max(96),
    showName: z.boolean(),
    markBackground: z.boolean(),
  }),
  tagline: z.string().trim().max(120),
  whatsapp: digits,
  phone: z.union([z.literal(''), z.string().trim().min(6).max(30)]), // vacío = se muestra el WhatsApp
  email: z.union([z.literal(''), z.email('Correo inválido')]),
  address: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(60),
  hours: z.string().trim().max(120),
  mapsUrl: optionalUrl,
  phoneCountryCode: z.string().regex(/^\d{1,4}$/),
  social: z.object({ facebook: optionalUrl, instagram: optionalUrl, tiktok: optionalUrl }),
  shippingCost: z.number().int().min(0),
  warrantyMonths: z.number().int().min(0).max(60),
  returnDays: z.number().int().min(0).max(90),
  stats: z.object({
    customers: z.string().trim().max(20),
    rating: z.number().min(0).max(5),
    reviews: z.string().trim().max(20),
    yearsInBusiness: z.number().int().min(0).max(100),
  }),
  announcements: z.array(z.string().trim().min(1).max(90)).max(6),
  payments: z.object({
    qr: z.object({ enabled: z.boolean(), imageUrl: z.string().max(300), note: z.string().max(200) }),
    transfer: z.object({
      enabled: z.boolean(),
      bank: z.string().max(60),
      accountHolder: z.string().max(80),
      accountNumber: z.string().max(40),
      accountType: z.string().max(40),
      idNumber: z.string().max(30),
    }),
    cod: z.object({ enabled: z.boolean(), note: z.string().max(200) }),
  }),
})

export type StoreSettings = z.infer<typeof settingsSchema>

export const DEFAULT_SETTINGS: StoreSettings = {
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
  shippingCost: 50,
  warrantyMonths: 12,
  returnDays: 7,
  stats: { customers: '', rating: 0, reviews: '', yearsInBusiness: 0 },
  announcements: [
    'Envíos a domicilio o retiro en tienda',
    'Paga fácil con QR, transferencia o contra entrega',
    'Garantía oficial de 12 meses en todos los equipos',
    'Soporte técnico gratuito por WhatsApp',
  ],
  payments: {
    qr: { enabled: true, imageUrl: '', note: 'Escanea el QR desde la app de tu banco y envíanos el comprobante.' },
    transfer: { enabled: true, bank: '', accountHolder: '', accountNumber: '', accountType: 'Caja de ahorro', idNumber: '' },
    cod: { enabled: true, note: 'Disponible en La Paz y El Alto. Pagas en efectivo o QR al recibir.' },
  },
}

let cache: StoreSettings | null = null

/** Lee la configuración (con valores por defecto para campos nuevos). Se guarda en memoria. */
export async function getSettings(): Promise<StoreSettings> {
  if (cache) return cache
  const row = await db.setting.findUnique({ where: { key: 'store' } })
  let saved: Partial<StoreSettings> = {}
  try { saved = row ? JSON.parse(row.value) : {} } catch { /* valor corrupto: usar defaults */ }
  cache = {
    ...DEFAULT_SETTINGS,
    ...saved,
    logo: { ...DEFAULT_SETTINGS.logo, ...saved.logo },
    social: { ...DEFAULT_SETTINGS.social, ...saved.social },
    stats: { ...DEFAULT_SETTINGS.stats, ...saved.stats },
    payments: {
      qr: { ...DEFAULT_SETTINGS.payments.qr, ...saved.payments?.qr },
      transfer: { ...DEFAULT_SETTINGS.payments.transfer, ...saved.payments?.transfer },
      cod: { ...DEFAULT_SETTINGS.payments.cod, ...saved.payments?.cod },
    },
  }
  // El envío ya no es gratis: un anuncio guardado antes no debe seguir prometiéndolo
  cache.announcements = cache.announcements.map((a) => (/env[ií]os?\s+gratis/i.test(a) ? DEFAULT_SETTINGS.announcements[0] : a))
  return cache
}

export async function saveSettings(input: unknown) {
  const data = settingsSchema.parse(input)
  if (!data.payments.qr.enabled && !data.payments.transfer.enabled && !data.payments.cod.enabled) {
    throw Object.assign(new Error('Debe haber al menos un método de pago activo'), { statusCode: 400 })
  }
  const value = JSON.stringify(data)
  await db.setting.upsert({ where: { key: 'store' }, update: { value }, create: { key: 'store', value } })
  cache = data
  return data
}
