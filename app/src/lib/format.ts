import { STORE } from '../config/store'

const nf = new Intl.NumberFormat(STORE.locale, { maximumFractionDigits: 0 })

export const money = (n: number) => `${STORE.currencySymbol} ${nf.format(n)}`
export const savePct = (price: number, compareAt?: number) => (compareAt && compareAt > price ? Math.round((1 - price / compareAt) * 100) : 0)

/** Fecha estimada de entrega (días hábiles), como en Bushbalm/Anyday. */
/** El envío a domicilio siempre se paga; el costo se cambia en Configuración */
export const shippingText = () => (STORE.shippingCost > 0 ? `Envío a domicilio: ${money(STORE.shippingCost)}` : 'Envío con costo, por coordinar')

export function deliveryEstimate(minDays = 1, maxDays = 3) {
  const add = (d: number) => {
    const date = new Date()
    let left = d
    while (left > 0) {
      date.setDate(date.getDate() + 1)
      if (date.getDay() !== 0) left--
    }
    return date.toLocaleDateString(STORE.locale, { weekday: 'short', day: 'numeric', month: 'short' })
  }
  return `${add(minDays)} – ${add(maxDays)}`
}

export const whatsappLink = (text: string) => `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')
