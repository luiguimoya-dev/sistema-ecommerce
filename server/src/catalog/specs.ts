import type { CatalogProduct } from './art.js'
import type { IconName } from './icons.js'

/** Datos que se muestran de cada producto en el catálogo PDF */
export type Spec = { icon: IconName; label: string; value: string }

export const DEVICES = ['laptops', 'desktops', 'all-in-one']
export const GIFT_KEY = 'Regalo por tu compra'
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

const ICON_RULES: [IconName, RegExp][] = [
  ['sun', /lumen|brillo|contraste|lampara/], ['battery-full', /bateria|autonomia|mah\b/], ['camera', /camara|webcam/],
  ['gpu', /grafic|tarjeta de video|rtx|gtx|radeon/], ['cpu', /procesador|\bchip\b|ryzen|intel core|celeron/],
  ['hard-drive', /almacenamiento|ssd|\brom\b/], ['memory-stick', /\bram\b|ddr\d/], ['monitor', /pantalla|resolucion|pulgadas|panel|proyeccion/],
  ['wifi', /conexi|conectividad|bluetooth|wi-?fi|inalambric|usb|hdmi|puerto|multi-dispositivo/], ['printer', /imprim|impres|tinta|toner|funciones|duplex|laser|^tipo/],
  ['zap', /velocidad|ppm|rendimiento|\bhz\b|dpi|carga|potencia/], ['headphones', /audio|sonido|altavoz|microfono|drivers/], ['weight', /peso|\bkg\b/],
]
export const iconFor = (text: string): IconName => ICON_RULES.find(([, re]) => re.test(norm(text)))?.[0] ?? 'check'

export function catalogSpecs(p: CatalogProduct, max = 6): Spec[] {
  const specs = Object.entries(p.specs).filter(([k, v]) => v?.trim() && k !== GIFT_KEY && !/garantia|^modelo$|^color$/.test(norm(k)) && !/^no$/i.test(v.trim()))
  const used = new Set<string>()
  const get = (re: RegExp) => {
    const hit = specs.find(([k]) => re.test(norm(k)))
    if (hit) used.add(hit[0])
    return hit?.[1].trim() ?? ''
  }
  const out: Spec[] = []
  if (DEVICES.includes(p.category)) {
    const option = (re: RegExp) => p.variants.find((v) => re.test(norm(v.name)))?.options[0]?.label ?? ''
    const highlight = (icon: IconName) => (p.highlights.find((h) => iconFor(h) === icon) ?? '').replace(/^(procesador|memoria ram|almacenamiento|pantalla|tarjeta (de video|gr[aá]fica))\s+/i, '')
    const join = (...x: string[]) => x.filter(Boolean).join(' · ')
    const add = (icon: IconName, label: string, value: string) => value && out.push({ icon, label, value })
    add('cpu', 'Procesador', get(/^procesador/) || highlight('cpu'))
    add('layers', 'Núcleos e hilos', get(/nucleos/).replace(' / ', ' · '))
    const type = get(/tipo de grafica/), vram = get(/memoria de video/)
    add('gpu', 'Gráfica', join(get(/^(tarjeta grafica|graficos?)/) || highlight('gpu'), [vram, type].filter(Boolean).join(' ')))
    // La configuración base (la del precio publicado) manda sobre los destacados
    const kind = get(/tipo de ram/), mhz = get(/velocidad de ram/)
    const ram = get(/^(memoria ram|ram)$/) || option(/memoria|\bram\b/) || highlight('memory-stick')
    add('memory-stick', 'Memoria RAM', join([ram, ram && !/ddr/i.test(ram) ? kind : ''].filter(Boolean).join(' '), mhz))
    add('hard-drive', 'Almacenamiento', get(/^almacenamiento/) || option(/almacenamiento|disco|ssd/) || highlight('hard-drive'))
    const touch = get(/tactil/), hz = get(/frecuencia de pantalla/), inches = get(/^pantalla$/).replace(/\s*pulgadas/i, '"')
    add('monitor', 'Pantalla', inches ? join(inches, get(/^resolucion/).replace(/\s*\(.*\)/, '') || '', hz, touch ? 'Táctil' : '') : highlight('monitor'))
  }
  for (const [k, v] of specs) if (out.length < max && !used.has(k) && !/frecuencia base|sistema/.test(norm(k))) out.push({ icon: iconFor(`${k} ${v}`), label: k, value: v })
  if (!out.length) for (const h of p.highlights) out.push({ icon: iconFor(h), label: '', value: h })
  return out.slice(0, max)
}

/** "Desde" solo si alguna opción cuesta más que la base */
export const hasUpgrades = (p: CatalogProduct) => p.variants.some((v) => v.options.some((o) => o.priceDelta > 0))
export const giftOf = (p: CatalogProduct) => p.specs[GIFT_KEY]?.trim() ?? ''
