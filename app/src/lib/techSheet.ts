import { cpuInfo } from '../config/processors'
import { GIFT_KEY } from '../config/specTemplates'
import type { Product } from '../types'

/** Convierte los datos de un producto en las tarjetas de su ficha técnica (máximo 8, normalmente 6). */
export type SheetIcon =
  | 'cpu' | 'cores' | 'gpu' | 'ram' | 'storage' | 'screen' | 'os' | 'battery' | 'weight' | 'link' | 'camera'
  | 'printer' | 'speed' | 'light' | 'audio' | 'power' | 'check'
export type SheetItem = { icon: SheetIcon; main: string; sub: string[] }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** Orden importa: la primera regla que coincide gana */
const RULES: [SheetIcon, RegExp][] = [
  ['printer', /resolucion de impresion/],
  ['light', /lumen|brillo|contraste|lampara/],
  ['battery', /bateria|mah\b|autonomia/],
  ['camera', /camara|webcam/],
  ['gpu', /grafic|tarjeta de video|geforce|rtx|gtx|radeon|\bgpu\b|memoria de video/],
  ['cpu', /procesador|ryzen|intel core|\bcore i\d|celeron|athlon|octa-?core|chip apple/],
  ['storage', /almacenamiento|\bssd\b|\bhdd\b|\brom\b|nvme/],
  ['ram', /memoria ram|\bram\b|ddr\d/],
  ['screen', /pantalla|resolucion|pulgadas|\bqhd\b|full hd|panel|tamano de proyeccion/],
  ['os', /sistema operativo|^sistema$|windows|macos|android/],
  ['link', /conexi|conectividad|puerto|bluetooth|wi-?fi|inalambric|hdmi|usb|multi-dispositivo|compatibilidad/],
  ['printer', /imprim|impres|tinta|toner|duplex|laser|^tipo|^funciones|ciclo/],
  ['speed', /velocidad|\bppm\b|paginas|rendimiento|\bdpi\b|\bhz\b/],
  ['audio', /audio|sonido|altavoz|microfono|drivers|silencios/],
  ['power', /fuente|carga|potencia/],
  ['weight', /peso|\bkg\b|\bcm\b|capacidad/],
]
const classify = (text: string): SheetIcon => RULES.find(([, re]) => re.test(norm(text)))?.[0] ?? 'check'

/** Solo se muestra una tarjeta de cada uno de estos tipos */
const SINGLE: SheetIcon[] = ['cpu', 'gpu', 'ram', 'storage', 'screen', 'os']
/** Quita el título repetido: "Memoria RAM 8 GB DDR5" → "8 GB DDR5" */
const strip = (s: string) => s.replace(/^(procesador|chip|memoria ram|ram|almacenamiento|pantalla|tarjeta (de video|gr[aá]fica)|gr[aá]ficos?)\s*:?\s+/i, '')

function shape(icon: SheetIcon, value: string, sub: string[]): SheetItem {
  if (icon === 'storage' || icon === 'ram') {
    const m = value.match(/^([\d.,]+\s*[GTM]B(?:\s+(?:SSD|HDD|DDR\d\w?))?)\s*(.*)$/i)
    const rest = m ? [m[2], ...sub].filter(Boolean) : []
    if (m) return { icon, main: m[1], sub: rest.length ? rest.slice(0, 2) : [icon === 'ram' ? 'Memoria RAM' : 'Almacenamiento'] }
  }
  if (icon === 'screen') {
    const m = value.match(/^([\d.,]+)\s*(?:"|”|''|pulgadas)\s*(.*)$/i)
    if (m) return { icon, main: `${m[1]}"`, sub: ['Pulgadas', m[2], ...sub].filter(Boolean).slice(0, 3) }
  }
  return { icon, main: value, sub: sub.filter(Boolean) }
}

export function sheetItems(product: Product, selections: Record<string, string> = {}): SheetItem[] {
  // Lo elegido por el cliente (RAM, almacenamiento) manda sobre la especificación
  const specs = Object.entries({ ...product.specs, ...selections })
    .filter(([k, v]) => v?.trim() && k !== GIFT_KEY && !/garantia|^modelo$|^color$/.test(norm(k)) && !/^(no|sí \/ no)$/i.test(v.trim()))
  const find = (re: RegExp) => specs.find(([k]) => re.test(norm(k)))
  const highlightOf = (icon: SheetIcon) => product.highlights.find((h) => classify(h) === icon)
  const used = new Set<string>()
  const items: SheetItem[] = []

  const add = (icon: SheetIcon, key: RegExp, extras: [RegExp, ((v: string) => string)?][] = []) => {
    const hit = find(key)
    const fromHighlight = highlightOf(icon)
    let value = hit?.[1]
    if (hit) used.add(hit[0])
    // Un destacado que amplía el dato ("Intel Core i5 14va gen" frente a "Intel Core i5")
    if (fromHighlight && (!value || norm(fromHighlight).includes(norm(value))) && (value || /\d|rtx|radeon|intel|amd|windows/i.test(fromHighlight))) value = fromHighlight
    if (!value) return
    const sub = extras.map(([re, fmt]) => {
      const e = find(re)
      if (!e) return ''
      used.add(e[0])
      return fmt ? fmt(e[1]) : e[1]
    })
    items.push(shape(icon, strip(value), sub))
  }

  const isDevice = ['laptops', 'desktops', 'all-in-one', 'tablets'].includes(product.category)
  if (isDevice) {
    add('cpu', /^procesador/)
    const cpu = items.find((i) => i.icon === 'cpu')
    if (cpu) cpu.main = cpu.main.replace(/\s*\(?\d+\s*n[uú]cleos\)?$/i, '') // los núcleos van en su propia tarjeta
    const info = deviceInfo(product, selections)
    // Núcleos e hilos, en la tarjeta al lado del procesador
    if (info.cores) items.push({ icon: 'cores', main: `${info.cores} Núcleos`, sub: info.threads ? [`${info.threads} Hilos`] : [] })
    add('gpu', /^(tarjeta grafica|graficos?)/)
    const gpu = items.find((i) => i.icon === 'gpu')
    if (gpu) {
      if (info.gpuMemory) gpu.main = gpu.main.replace(/\s*\(?\d+\s*[GM]B\)?$/i, '')
      gpu.sub = [[info.gpuMemory, info.gpuType].filter(Boolean).join(' ')].filter(Boolean)
    }
    add('ram', /^(memoria ram|ram)$/)
    const ram = items.find((i) => i.icon === 'ram')
    if (ram) {
      const size = ram.main.match(/^[\d.,]+\s*[GT]B/i)?.[0] ?? ram.main
      ram.main = [size, info.ramType].filter(Boolean).join(' ')
      ram.sub = [info.ramSpeed || 'Memoria RAM']
    }
    add('storage', /^almacenamiento/)
    add('screen', /^pantalla$/, [[/^resolucion/], [/tactil/, () => 'Táctil']])
    // Ya mostrados, o que no van en la ficha (sistema operativo)
    for (const [k] of specs) if (/^sistema|nucleos|memoria de video|tipo de (ram|grafica)|velocidad de ram/.test(norm(k))) used.add(k)
  }
  const taken = new Set(items.map((i) => i.icon))
  for (const [k, v] of specs) {
    if (used.has(k)) continue
    const byKey = classify(k)
    items.push({ icon: byKey === 'check' && !/^extras/.test(norm(k)) ? classify(v) : byKey, main: v, sub: [k] })
  }
  // Primero los destacados que aportan algo distinto a lo ya mostrado
  const seen = new Set(items.map((i) => i.icon))
  const ordered = [...product.highlights].sort((a, b) => Number(seen.has(classify(a))) - Number(seen.has(classify(b))))
  for (const h of ordered) {
    if (items.length >= 6) break
    const icon = classify(h)
    if (isDevice && SINGLE.includes(icon) && taken.has(icon)) continue
    if (items.some((i) => norm(i.main) === norm(h))) continue
    items.push({ icon, main: h, sub: [] })
  }
  return items.slice(0, items.length > 6 && isDevice ? 6 : 8)
}

/** Núcleos, hilos, tipo de gráfica y RAM: primero lo escrito en el producto, luego lo que se deduce con certeza */
export function deviceInfo(p: Product, selections: Record<string, string> = {}) {
  const all = Object.entries({ ...p.specs, ...selections })
  const get = (re: RegExp) => all.find(([k, v]) => re.test(norm(k)) && v.trim())?.[1] ?? ''
  const cpuText = [get(/^procesador/), ...p.highlights.filter((h) => classify(h) === 'cpu')].join(' ')
  const cpu = cpuInfo(cpuText)
  const coreText = norm(get(/nucleos/) || cpuText)
  const cores = coreText.match(/(\d+)\s*nucleos/)?.[1] ?? cpu?.[0]
  const threads = coreText.match(/(\d+)\s*hilos/)?.[1] ?? cpu?.[1]

  const gpuText = [get(/^(tarjeta grafica|graficos?)/), ...p.highlights.filter((h) => classify(h) === 'gpu')].join(' ')
  const vram = get(/memoria de video/)
  const declared = norm(get(/tipo de grafica/) + ' ' + vram + ' ' + gpuText)
  const gpuType = !gpuText.trim() ? ''
    : /mixta|hibrida/.test(declared) ? 'Mixta'
    : /integrada/.test(declared) && /dedicad/.test(declared) ? 'Mixta'
    : /dedicad/.test(declared) ? 'Dedicada'
    : /integrad/.test(declared) ? 'Integrada'
    : /rtx|gtx|geforce|quadro|radeon rx|arc [ab]\d/.test(declared) ? 'Dedicada'
    : /uhd|iris|intel (hd|arc|graphics)|radeon|vega|gpu \d+ nucleos/.test(declared) ? 'Integrada' : ''
  const gpuMemory = (vram + ' ' + gpuText).match(/\d+\s*[GM]B/i)?.[0] ?? ''

  const ramText = [get(/tipo de ram/), get(/^(memoria ram|ram)$/), get(/velocidad de ram/), ...p.highlights.filter((h) => classify(h) === 'ram')].join(' ')
  const ramType = ramText.match(/(LP)?DDR\dX?/i)?.[0].toUpperCase() ?? cpu?.[2] ?? ''
  const mhz = ramText.match(/(\d{4,5})\s*(?:MHz|MT\/s)/i)?.[1] ?? get(/velocidad de ram/).match(/\d{4,5}/)?.[0] ?? (ramType === cpu?.[2] ? cpu?.[3] : undefined)
  return { cores, threads, gpuType, gpuMemory, ramType, ramSpeed: mhz ? `${mhz} MHz` : '' }
}

/** Datos de la ficha que faltan en el producto (solo equipos); se avisa al administrador */
export function sheetMissing(p: Product, selections: Record<string, string> = {}) {
  if (!['laptops', 'desktops', 'all-in-one'].includes(p.category)) return []
  const i = deviceInfo(p, selections)
  const hasRam = sheetItems(p, selections).some((x) => x.icon === 'ram')
  return [
    !i.cores && 'núcleos / hilos',
    !i.gpuType && 'tarjeta gráfica y su tipo',
    i.gpuType && i.gpuType !== 'Integrada' && !i.gpuMemory && 'memoria de video',
    !hasRam && 'memoria RAM',
    !i.ramType && 'tipo de RAM (DDR4 o DDR5)',
    !i.ramSpeed && 'velocidad de RAM (MHz)',
  ].filter(Boolean) as string[]
}

const LABELS: Record<SheetIcon, string> = {
  cpu: 'Procesador', cores: 'Núcleos e hilos', gpu: 'Tarjeta gráfica', ram: 'Memoria RAM', storage: 'Almacenamiento', screen: 'Pantalla', os: 'Sistema', battery: 'Batería',
  weight: 'Peso y medidas', link: 'Conexión', camera: 'Cámara', printer: 'Impresión', speed: 'Velocidad', light: 'Imagen', audio: 'Sonido', power: 'Energía', check: 'Incluye',
}

/** Nombre del dato y sus textos sin repetirlo: { Procesador, "Intel Core 5 210H" } */
export function describeItem(item: SheetItem, product: Product) {
  // En los datos sueltos, el primer texto secundario es el nombre de la especificación
  const own = item.sub[0] && item.sub[0] in product.specs ? item.sub[0] : ''
  const label = own || LABELS[item.icon]
  const sub = item.sub.filter((s) => s !== label && s !== 'Pulgadas' && norm(s) !== norm(label))
  return { label, main: item.icon === 'screen' && item.sub[0] === 'Pulgadas' ? `${item.main.replace(/["”']+$/, '')} pulgadas` : item.main, sub }
}

/** Título de la ficha: nombre a la izquierda y modelo (o marca) a la derecha */
export function sheetTitle(p: Product) {
  const model = Object.entries(p.specs).find(([k]) => norm(k) === 'modelo')?.[1]
  if (!model) return { left: p.name, right: norm(p.name).startsWith(norm(p.brand)) ? '' : p.brand }
  return { left: norm(p.name).startsWith(norm(p.brand)) ? p.name : `${p.brand} ${p.name}`, right: model }
}
