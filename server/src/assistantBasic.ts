import type { toProductDTO } from './db.js'
import type { StoreSettings } from './settings.js'

/**
 * Techi en "modo básico" (sin clave de IA): entiende la intención de la pregunta y responde con datos reales
 * del catálogo y de la tienda. Reconoce:
 *  - productos nombrados ("la ROG", "macbook", "este equipo") y los recomendados antes en la conversación;
 *  - comparaciones ("¿cuál es mejor?", "diferencia entre…", "vs");
 *  - características: batería, potencia, peso, pantalla, RAM, almacenamiento, gráficos, procesador;
 *  - precio (más barato, ofertas, presupuesto "hasta 5 mil", "entre 3000 y 6000"), stock y regalos;
 *  - uso (gaming, diseño, estudio, oficina, hogar, empresa) y tipo de equipo;
 *  - dudas de la tienda: pagos, envío, garantía, dirección, horario, contacto.
 * Con ANTHROPIC_API_KEY configurada, las preguntas las responde la IA (assistant.ts) y esto queda de respaldo.
 */
type ProductDTO = ReturnType<typeof toProductDTO>

/** Inicio de la respuesta cuando Techi no entendió (así el servidor la registra para enseñarle) */
export const UNCLEAR_PREFIX = 'No estoy seguro de haber entendido'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const has = (q: string, words: string[]) => words.some((w) => new RegExp(`(^|[^a-z0-9])${w}`).test(q))
const money = (n: number) => `Bs ${n.toLocaleString('es-BO')}`
const ref = (p: ProductDTO) => `**${p.name}** [[${p.slug}]]`
const USE_LABEL: Record<string, string> = { estudio: 'estudiar', oficina: 'la oficina', gaming: 'jugar', diseno: 'diseño y edición', hogar: 'el hogar', empresa: 'empresas' }

const USE_WORDS: Record<string, string[]> = {
  gaming: ['jug', 'juego', 'gamer', 'gaming', 'videojuego', 'fps', 'fortnite', 'valorant', 'warzone', 'gta', 'minecraft', 'steam'],
  diseno: ['diseno', 'disenar', 'edicion', 'editar', 'video', 'foto', 'arquitect', 'render', 'autocad', 'photoshop', 'premiere', 'revit', 'ingenier', '3d', 'blender', 'creador'],
  estudio: ['estudi', 'universi', 'colegio', 'clase', 'tarea', 'escuela', 'alumno', 'zoom', 'meet'],
  oficina: ['oficina', 'trabaj', 'excel', 'word', 'contab', 'administra', 'home office', 'teletrabajo'],
  empresa: ['empresa', 'negocio', 'pyme', 'corporativ', 'servidor'],
  hogar: ['casa', 'hogar', 'familia', 'netflix', 'pelicula', 'youtube', 'ninos', 'basico', 'navegar'],
}
const CAT_WORDS: Record<string, string[]> = {
  laptops: ['laptop', 'portatil', 'notebook', 'lap'],
  desktops: ['escritorio', 'pc ', 'cpu', 'torre', 'computadora de mesa'],
  'all-in-one': ['all in one', 'todo en uno', 'aio'],
  tablets: ['tablet', 'tableta', 'ipad'],
  printers: ['impresora', 'imprimir', 'impresion'],
  projectors: ['proyector', 'datashow', 'data show'],
  accessories: ['mouse', 'raton', 'teclado', 'audifono', 'auricular', 'monitor', 'mochila', 'accesorio', 'combo'],
}
const GENERIC = new Set(['laptop', 'gaming', 'pro', 'desktop', 'mini', 'combo', 'tech', 'urban', 'monitor', 'curvo', 'essential', 'slim', 'air', 'one', 'all', 'in', 'de', 'con', 'the'])

// ===== Lectura de características desde especificaciones, destacados y variantes =====
const fullText = (p: ProductDTO) =>
  norm([p.name, p.brand, p.shortDescription, ...p.highlights, ...Object.entries(p.specs).map(([k, v]) => `${k}: ${v}`), ...p.variants.map((g) => `${g.name}: ${g.options.map((o) => o.label).join(' ')}`)].join(' · '))

function batteryHours(p: ProductDTO) {
  const t = fullText(p)
  const h = t.match(/hasta\s*(\d+)\s*(h|horas)\b/) ?? t.match(/bateria:\s*(\d+)\s*(h|horas)\b/)
  if (h) return Number(h[1])
  const wh = t.match(/(\d+)\s*wh/)
  if (!wh) return 0
  // Estimación aproximada para comparar: las laptops gamer consumen el doble
  return Math.round(Number(wh[1]) / (/rtx|gaming/.test(t) ? 12 : 6))
}
function perf(p: ProductDTO) {
  const t = fullText(p)
  const rtx = t.match(/rtx\s*(\d{4})/)
  let gpu = rtx ? Number(rtx[1]) / 100 - 10 + (t.includes('super') ? 3 : 0) : t.match(/m[1-4]\b|gpu 10/) ? 18 : t.includes('arc') ? 10 : t.includes('radeon') ? 6 : 3
  const cpu =
    t.match(/i9|ryzen 9|core ultra 9/) ? 10 : t.match(/i7|ryzen 7|core ultra 7/) ? 8 : t.match(/apple m3|m3\b/) ? 8.5 : t.match(/i5|ryzen 5|core ultra 5/) ? 6 : t.match(/i3|ryzen 3/) ? 4 : t.match(/celeron|athlon|pentium/) ? 1.5 : 3
  if (t.includes('rtx 30') || t.includes('rtx 40')) gpu = Math.max(gpu, 20)
  return gpu * 2 + cpu * 1.5 + ram(p) / 4
}
function ram(p: ProductDTO) {
  const t = fullText(p)
  const m = t.match(/(?:memoria ram|ram)[^0-9]{0,12}(\d{1,2})\s*gb/) ?? t.match(/(\d{1,2})\s*gb\s*(?:ddr|lpddr|ram)/)
  return m ? Number(m[1]) : 0
}
function weight(p: ProductDTO) {
  const m = fullText(p).match(/(\d+[.,]?\d*)\s*kg/)
  return m ? Number(m[1].replace(',', '.')) : 0
}
function screenScore(p: ProductDTO) {
  const t = fullText(p)
  return (t.includes('oled') ? 4 : 0) + (t.match(/240\s*hz/) ? 3 : t.match(/1[2-6]\d\s*hz/) ? 2 : 0) + (t.match(/qhd|2k|2\.8k|4k|retina|2560/) ? 2 : 0) + (t.match(/(\d{2})[.,]?\d?"/) ? Number(t.match(/(\d{2})[.,]?\d?"/)![1]) / 10 : 0)
}
const spec = (p: ProductDTO, ...keys: string[]) => {
  for (const [k, v] of Object.entries(p.specs)) if (keys.some((key) => norm(k).includes(key))) return v
  return ''
}
const savings = (p: ProductDTO) => (p.compareAtPrice && p.compareAtPrice > p.price ? p.compareAtPrice - p.price : 0)

/** Frase de venta corta con datos reales: ahorro, stock bajo, regalo, envío gratis */
function hooks(p: ProductDTO, s: StoreSettings) {
  const out: string[] = []
  if (savings(p)) out.push(`ahorras ${money(savings(p))}`)
  if (p.specs['Regalo por tu compra']) out.push(`🎁 de regalo: ${p.specs['Regalo por tu compra']}`)
  if (p.stock > 0 && p.stock <= 5) out.push(`¡solo quedan ${p.stock}!`)
  if (p.price >= s.freeShippingThreshold) out.push('envío gratis')
  return out.length ? ` (${out.join(', ')})` : ''
}
function line(p: ProductDTO, s: StoreSettings, why: string) {
  return `• ${ref(p)} — ${money(p.price)}: ${why}${hooks(p, s)}`
}
const highlight = (p: ProductDTO, n = 2) => (p.highlights.length ? p.highlights.slice(0, n).join(', ') : p.shortDescription)

// ===== Detección de lo que pregunta el cliente =====
/** Productos nombrados en la pregunta: por palabras distintivas ("strix", "macbook") o pares de marca/modelo ("hp 15") */
function findProducts(q: string, products: ProductDTO[]) {
  const word = (w: string) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(q)
  const scored = products.map((p) => {
    const tokens = norm(`${p.brand} ${p.name}`).split(/[^a-z0-9]+/).filter(Boolean)
    const words = [...tokens, ...p.slug.split('-')].filter((w) => w.length >= 3 && !GENERIC.has(w) && w !== norm(p.brand))
    const pairs = tokens.slice(1).map((t, i) => `${tokens[i]} ${t}`).filter((pair) => !pair.split(' ').every((w) => GENERIC.has(w)))
    const score = new Set(words.filter(word)).size + pairs.filter(word).length * 2
    return { p, score }
  })
  return scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.p)
}
const COMPUTERS = ['laptops', 'desktops', 'all-in-one', 'tablets']
function parseBudget(q: string) {
  const nums = [...q.matchAll(/(\d+(?:[.,]\d+)?)\s*(mil|k)?/g)]
    .map((m) => Number(m[1].replace(/[.,](\d{3})$/, '$1').replace(',', '.')) * (m[2] ? 1000 : 1))
    .filter((n) => n >= 100)
  if (!nums.length) return {}
  if (has(q, ['entre']) && nums.length >= 2) return { min: Math.min(...nums), max: Math.max(...nums) }
  if (has(q, ['desde', 'mas de', 'minimo'])) return { min: nums[0] }
  return { max: nums[0] }
}

// ===== Corrección de errores de tipeo ("lapto", "mackbook", "baterya") =====
const KEYWORDS = [
  'laptop', 'portatil', 'computadora', 'escritorio', 'tablet', 'impresora', 'proyector', 'accesorio', 'monitor', 'teclado', 'audifonos',
  'bateria', 'barata', 'barato', 'economica', 'economico', 'potente', 'liviana', 'liviano', 'pantalla', 'procesador', 'memoria',
  'almacenamiento', 'garantia', 'envio', 'gaming', 'diseno', 'estudiar', 'universidad', 'oficina', 'empresa', 'trabajo',
  'oferta', 'ofertas', 'descuento', 'compara', 'comparar', 'diferencia', 'recomiendas', 'recomienda', 'recomendacion', 'presupuesto',
  'grafica', 'tarjeta', 'rendimiento', 'resolucion', 'transferencia', 'entrega', 'whatsapp', 'direccion', 'horario',
]
function lev(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 9
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}
let vocabCache: { key: string; words: string[] } | null = null
function vocabulary(products: ProductDTO[]) {
  const key = products.map((p) => p.id).join()
  if (vocabCache?.key !== key) {
    const fromProducts = products.flatMap((p) => norm(`${p.brand} ${p.name}`).split(/[^a-z0-9]+/)).filter((w) => w.length >= 4)
    vocabCache = { key, words: [...new Set([...KEYWORDS, ...fromProducts])] }
  }
  return vocabCache.words
}
function fixTypos(q: string, products: ProductDTO[]) {
  const vocab = vocabulary(products)
  return q.replace(/[a-z]{4,}/g, (w) => {
    if (vocab.includes(w) || Object.values(USE_WORDS).flat().some((k) => w.startsWith(k))) return w
    const max = w.length >= 7 ? 2 : 1
    let best = ''
    let bestD = max + 1
    for (const v of vocab) {
      const dist = lev(w, v)
      if (dist < bestD) { best = v; bestD = dist }
    }
    return bestD <= max ? best : w
  })
}

// ===== Glosario: explica términos y recomienda equipos que lo cumplen =====
type Topic = { when: string[]; answer: string; pick?: (p: ProductDTO) => number }
const TOPICS: Topic[] = [
  { when: ['ram', 'memoria ram'], answer: 'La **RAM** es la memoria de trabajo: mientras más tengas, más programas y pestañas abres sin que se ponga lento. 👉 **8 GB** alcanza para estudio y oficina, **16 GB** es lo ideal para diseño y juegos, y **32 GB** para edición de video o 3D.', pick: (p) => ram(p) },
  { when: ['ssd', 'hdd', 'disco duro', 'nvme', 'almacenamiento'], answer: 'Un **SSD** es el disco moderno: enciende el equipo en segundos y abre programas hasta 10 veces más rápido que un disco duro (HDD). Todos nuestros equipos traen SSD. 👉 **512 GB** alcanza para la mayoría; si guardas muchos videos o juegos, elige **1 TB**.', pick: (p) => (fullText(p).match(/(\d)\s*tb/) ? 2 : fullText(p).includes('ssd') ? 1 : 0) },
  { when: ['i3', 'i5', 'i7', 'i9', 'ryzen', 'core ultra', 'procesador', 'intel o amd', 'amd o intel', 'intel', 'amd'], answer: 'El **procesador** es el cerebro del equipo. 👉 **i3 / Ryzen 3**: tareas básicas. **i5 / Ryzen 5 / Core Ultra 5**: el punto ideal para estudio, oficina y algo de diseño. **i7 / Ryzen 7**: diseño, programación y juegos exigentes. **i9 / Ryzen 9**: lo máximo para edición pesada y gaming. Intel y AMD rinden parecido en la misma gama; elige por precio.', pick: (p) => perf(p) },
  { when: ['tarjeta grafica', 'tarjeta de video', 'grafica dedicada', 'gpu', 'rtx', 'nvidia', 'integrada', 'dedicada'], answer: 'La **tarjeta gráfica** (GPU) dibuja las imágenes. Para estudio y oficina basta la **integrada**. Para jugar, editar video o diseñar en 3D necesitas una **dedicada** como una NVIDIA RTX: más alto el número (4070 > 3050), más potencia.', pick: (p) => (fullText(p).includes('rtx') ? perf(p) : 0) },
  { when: ['oled', 'ips', 'hz', 'refresco', 'qhd', 'full hd', '4k', 'resolucion', 'retina'], answer: 'Sobre la **pantalla**: **Full HD** se ve nítida, **QHD/2K/Retina** más detallada, y **OLED** tiene negros perfectos y colores intensos (ideal para diseño y películas). Los **Hz** son cuántas veces se actualiza la imagen por segundo: 60 Hz para uso normal, **120 a 240 Hz** para juegos fluidos.', pick: (p) => screenScore(p) },
  { when: ['mac', 'macos', 'macbook', 'windows'], answer: '**Windows** es compatible con casi todos los programas y juegos, y hay equipos de todos los precios. **Mac** destaca por su batería, su pantalla y su silencio; es muy popular en diseño. Si juegas o usas programas de ingeniería, elige Windows.' },
  { when: ['laptop o', 'portatil o', 'escritorio o', 'all in one o', 'laptop vs', 'pc vs'], answer: 'Una **laptop** te acompaña a todos lados. Una **PC de escritorio** da más potencia por el mismo precio y se puede ampliar. Una **All in One** ahorra espacio y cables, ideal para casa u oficina. 👉 Si te mueves mucho, laptop; si trabajas siempre en el mismo lugar, escritorio o All in One.' },
  { when: ['tinta continua', 'ecotank', 'laser', 'tinta'], answer: 'Las impresoras de **tinta continua** (como EcoTank) imprimen miles de páginas a color con una sola carga: son las más económicas por hoja. Las **láser** son ideales para oficinas que imprimen mucho en blanco y negro: rápidas y sin secado.', pick: (p) => (p.category === 'printers' ? 1 + (fullText(p).includes('tinta') ? 1 : 0) : 0) },
  { when: ['lumenes', 'lumen', 'ansi'], answer: 'Los **lúmenes** miden el brillo de un proyector: **3000 o más** sirven para salas con algo de luz, y más de 3500 para ambientes iluminados o auditorios.', pick: (p) => (p.category === 'projectors' ? 1 : 0) },
]
const ASKS_MEANING = ['que es', 'que son', 'que significa', 'para que sirve', 'diferencia', 'cual es mejor', 'que conviene', 'cual conviene', 'necesito', 'cuanta', 'cuanto', 'vale la pena', 'importa', ' vs ', ' o ', 'explica', 'como elijo', 'como escojo']

function explain(q: string, products: ProductDTO[], s: StoreSettings) {
  if (!ASKS_MEANING.some((w) => q.includes(w.trim()) || q.includes(w))) return ''
  const topic = TOPICS.find((t) => has(q, t.when))
  if (!topic) return ''
  const picks = topic.pick
    ? products.filter((p) => p.stock > 0 && COMPUTERS.concat('printers', 'projectors').includes(p.category) && topic.pick!(p) > 0).sort((a, b) => topic.pick!(b) - topic.pick!(a)).slice(0, 2)
    : []
  return `${topic.answer}${picks.length ? `\n\nTe recomiendo:\n${picks.map((p) => line(p, s, highlight(p))).join('\n')}` : ''}\n¿Para qué lo usarás? Así te digo cuál te conviene.`
}

export function basicAnswer(question: string, products: ProductDTO[], s: StoreSettings, viewing?: ProductDTO, mentionedSlugs: string[] = [], previous: string[] = []): string {
  const q = fixTypos(norm(question), products)
  const inStock = products.filter((p) => p.stock > 0)
  let uses = Object.keys(USE_WORDS).filter((u) => has(q, USE_WORDS[u]))
  let cats = Object.keys(CAT_WORDS).filter((c) => has(q, CAT_WORDS[c]))
  let budget = parseBudget(q)
  // Memoria de la conversación: "¿y la más barata?" mantiene el uso, tipo y presupuesto dichos antes
  const followUp = /^(y|e|entonces|y si|ok y|pero)\b/.test(q) || q.split(/\s+/).length <= 6
  if (followUp && previous.length) {
    const before = fixTypos(norm(previous.slice(-3).join(' · ')), products)
    if (!uses.length) uses = Object.keys(USE_WORDS).filter((u) => has(before, USE_WORDS[u]))
    if (!cats.length) cats = Object.keys(CAT_WORDS).filter((c) => has(before, CAT_WORDS[c]))
    if (!budget.max && !budget.min) budget = parseBudget(before)
  }
  const named = findProducts(q, products)
  const fromChat = products.filter((p) => mentionedSlugs.includes(p.slug))
  const pointsBack = has(q, ['esa', 'ese', 'esos', 'esas', 'estos', 'estas', 'entre ellos', 'de las', 'de los', 'cual de', 'cual me', 'ellas', 'ellos'])
  // En una ficha, "¿tiene stock?", "¿cuánta RAM tiene?" o "¿sirve para jugar?" se refieren a ese producto
  const aboutViewing = !!viewing && !named.length && !cats.length && !budget.max && !budget.min &&
    (has(q, ['este', 'esta', 'esto']) || !has(q, ['cual', 'cuales', 'mejor', 'recomiend', 'oferta', 'otro', 'otra', 'opciones', 'barat', 'potente', 'liviana']))
  const thisOne = aboutViewing ? [viewing!] : []
  // Productos de los que habla: nombrados > "este" (ficha) > los recomendados antes en el chat
  const focus = named.length ? named : thisOne.length ? thisOne : pointsBack && fromChat.length ? fromChat : []

  // ---- Saludo / agradecimiento ----
  if (/^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|que tal)\b/.test(q) && q.length < 25) {
    return `¡Hola! 👋 Soy Techi. Cuéntame para qué necesitas el equipo y tu presupuesto, y te digo cuál te conviene. Por ejemplo: "laptop para diseño hasta Bs 8.000".`
  }
  if (/^(gracias|muchas gracias|ok|listo|perfecto|genial|excelente)\b/.test(q) && q.length < 30) {
    return `¡Con gusto! 💙 Si te decides, agrégalo al carrito y paga con ${payments(s)}. Y si quieres hablar con una persona, toca **Asesor humano**.`
  }

  // ---- Explicar términos técnicos (RAM, SSD, i5 vs i7, OLED, Hz…) ----
  if (!focus.length) {
    const lesson = explain(q, products, s)
    if (lesson) return lesson
  }

  // ---- Dudas de la tienda ----
  const store: string[] = []
  if (has(q, ['pago', 'pagar', 'qr', 'transferencia', 'efectivo', 'tarjeta', 'cuota', 'credito', 'contra entrega', 'deposito'])) {
    store.push(`💳 Puedes pagar con **${payments(s)}**.${has(q, ['tarjeta', 'cuota', 'credito']) ? ' Por ahora no trabajamos con tarjeta ni cuotas.' : ''}${s.payments.cod.enabled && s.payments.cod.note ? ` Contra entrega: ${s.payments.cod.note}` : ''}`)
  }
  if (has(q, ['envio', 'enviar', 'delivery', 'llega', 'demora', 'tarda', 'entrega', 'despacho', 'domicilio'])) {
    store.push(`🚚 Envío **gratis** en compras desde ${money(s.freeShippingThreshold)}; si no, cuesta ${money(s.shippingCost)}. Llega en 1 a 3 días hábiles, y también puedes retirarlo gratis en tienda.`)
  }
  if (has(q, ['garantia', 'devolu', 'cambio', 'falla', 'defecto', 'reparac', 'servicio tecnico', 'original'])) {
    store.push(`🛡️ Todos los equipos son **originales y sellados**, con **garantía oficial de ${s.warrantyMonths} meses** y ${s.returnDays} días para cambios. Además tienes soporte técnico por WhatsApp.`)
  }
  if (has(q, ['donde', 'direccion', 'ubicacion', 'ubicados', 'tienda fisica', 'local', 'horario', 'atienden', 'abren', 'cierran', 'como llego'])) {
    store.push(`📍 Estamos en ${s.address}, ${s.city}. Horario: ${s.hours}.`)
  }
  if (has(q, ['whatsapp', 'telefono', 'celular', 'contacto', 'llamar', 'numero', 'humano', 'persona'])) {
    store.push(`📱 Escríbenos por WhatsApp al +${s.whatsapp}, o toca **Asesor humano** aquí abajo.`)
  }
  const askingProducts = focus.length || uses.length || cats.length || budget.max || budget.min ||
    has(q, ['recomiend', 'conviene', 'mejor', 'barat', 'econom', 'potente', 'bateria', 'liviana', 'pantalla', 'compar', 'diferencia', 'oferta', 'descuento', 'stock', 'tiene', 'trae', 'cuanto cuesta', 'precio'])
  if (store.length && !askingProducts) return `${store.join('\n')}\n¿Te ayudo a elegir tu equipo?`

  // ---- Base de candidatos ----
  let pool = (focus.length ? focus : inStock).filter((p) => (!cats.length || cats.includes(p.category)) && (!budget.max || p.price <= budget.max) && (!budget.min || p.price >= budget.min))
  // Sin categoría pedida, "lo más barato" o "para jugar" se refiere a equipos, no a accesorios
  if (!focus.length && !cats.length) {
    const computers = pool.filter((p) => COMPUTERS.includes(p.category))
    if (computers.length) pool = computers
  }
  if (!focus.length && uses.length) {
    const fit = pool.filter((p) => uses.some((u) => p.useCases.includes(u as never)))
    if (fit.length) pool = fit
  }
  const prefix = store.length ? `${store.join('\n')}\n\n` : ''

  // ---- Comparar ----
  const wantsCompare = has(q, ['compar', 'diferencia', 'vs', 'versus', 'cual es mejor', 'cual conviene', 'cual me conviene', 'cual elijo', 'o la', 'o el'])
  const toCompare = focus.length >= 2 ? focus : wantsCompare && fromChat.length >= 2 && !named.length ? fromChat : []
  if (toCompare.length >= 2) return prefix + compare(toCompare.slice(0, 3), uses, s)

  // ---- Pregunta sobre un producto concreto ----
  if (focus.length === 1) return prefix + aboutOne(focus[0], q, products, s)

  // ---- Por característica ----
  const rank = (score: (p: ProductDTO) => number, why: (p: ProductDTO) => string, title: string) => {
    const list = pool.filter((p) => score(p) > 0).sort((a, b) => score(b) - score(a)).slice(0, 3)
    if (!list.length) return ''
    return `${prefix}${title}\n${list.map((p) => line(p, s, why(p))).join('\n')}\n${closing(list[0], uses)}`
  }
  const laptopsFirst = (list: ProductDTO[]) => (cats.length ? list : list.filter((p) => ['laptops', 'tablets'].includes(p.category)))
  if (has(q, ['bateria', 'autonomia', 'dura la carga', 'cargador', 'horas'])) {
    pool = laptopsFirst(pool).length ? laptopsFirst(pool) : pool
    const r = rank(batteryHours, (p) => `${spec(p, 'bateria') || highlight(p)}`, '🔋 Los que más duran sin enchufe:')
    if (r) return r
  }
  if (has(q, ['liviana', 'liviano', 'ligera', 'ligero', 'peso', 'pesa', 'llevar', 'transportar', 'viaj'])) {
    pool = laptopsFirst(pool).length ? laptopsFirst(pool) : pool
    const r = rank((p) => (weight(p) ? 10 - weight(p) : 0), (p) => `pesa ${spec(p, 'peso')}${batteryHours(p) ? `, batería ${spec(p, 'bateria')}` : ''}`, '🎒 Los más livianos para llevar a todos lados:')
    if (r) return r
  }
  if (has(q, ['pantalla', 'oled', 'resolucion', 'hz', 'colores', 'monitor'])) {
    const r = rank(screenScore, (p) => spec(p, 'pantalla', 'resolucion') || highlight(p), '🖥️ Las mejores pantallas:')
    if (r) return r
  }
  if (has(q, ['potente', 'rapid', 'rendimiento', 'poder', 'procesador', 'grafica', 'tarjeta de video', 'gpu', 'rtx', 'nvidia', 'mejor equipo', 'el mejor', 'la mejor', 'top', 'gama alta'])) {
    const r = rank(perf, (p) => [spec(p, 'procesador'), spec(p, 'grafic')].filter(Boolean).join(' + ') || highlight(p), '⚡ Los más potentes:')
    if (r) return r
  }
  if (has(q, ['ram', 'memoria', 'almacenamiento', 'ssd', 'disco', 'espacio', 'gb'])) {
    const r = rank((p) => ram(p) + (fullText(p).match(/(\d)\s*tb/) ? 8 : 0), (p) => p.variants.map((g) => `${g.name}: ${g.options.map((o) => o.label).join(' o ')}`).join('; ') || highlight(p), '💾 Con más memoria y almacenamiento (puedes elegir la versión al comprar):')
    if (r) return r
  }
  if (has(q, ['oferta', 'descuento', 'promo', 'rebaja', 'regalo', 'liquidacion'])) {
    const r = rank((p) => savings(p) + (p.specs['Regalo por tu compra'] ? 1 : 0), (p) => highlight(p), '🔥 Ofertas de hoy:')
    if (r) return r
    return `${prefix}Hoy no tenemos descuentos activos, pero todos los equipos incluyen garantía oficial de ${s.warrantyMonths} meses y envío gratis desde ${money(s.freeShippingThreshold)}. ¿Qué equipo buscas?`
  }
  if (has(q, ['barat', 'econom', 'menor precio', 'menos cuesta', 'accesible', 'poco presupuesto', 'presupuesto bajo'])) {
    const list = pool.sort((a, b) => a.price - b.price).slice(0, 3)
    if (list.length) return `${prefix}💰 Las opciones más económicas${uses.length ? ` para ${uses.map((u) => USE_LABEL[u]).join(' y ')}` : ''}:\n${list.map((p) => line(p, s, highlight(p))).join('\n')}\n${closing(list[0], uses)}`
  }

  // ---- Recomendación general (uso, tipo, presupuesto) ----
  const list = pool
    .map((p) => ({ p, score: (uses.some((u) => p.useCases.includes(u as never)) ? 5 : 0) + p.rating + (uses.includes('gaming') || uses.includes('diseno') ? perf(p) / 10 : 0) + (p.badges.length ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.p)
  if (!list.length) {
    const nearest = inStock.filter((p) => !cats.length || cats.includes(p.category)).sort((a, b) => Math.abs(a.price - (budget.max ?? 0)) - Math.abs(b.price - (budget.max ?? 0))).slice(0, 2)
    return `${prefix}Con esas condiciones no tengo un equipo exacto${budget.max ? ` hasta ${money(budget.max)}` : ''}.${nearest.length ? ` Lo más cercano:\n${nearest.map((p) => line(p, s, highlight(p))).join('\n')}` : ''}\n¿Me cuentas un poco más para qué lo usarás?`
  }
  const range = budget.min && budget.max ? `entre ${money(budget.min)} y ${money(budget.max)}` : budget.max ? `hasta ${money(budget.max)}` : budget.min ? `desde ${money(budget.min)}` : ''
  const what = [uses.length ? `para ${uses.map((u) => USE_LABEL[u]).join(' y ')}` : '', range].filter(Boolean).join(' ')
  // Pocas opciones dentro del presupuesto: sugiere una que lo supera un poco (hasta 25 %)
  if (list.length < 3 && budget.max) {
    const stretch = inStock
      .filter((p) => !list.includes(p) && p.price > budget.max! && p.price <= budget.max! * 1.25 && (!cats.length ? COMPUTERS.includes(p.category) : cats.includes(p.category)) && (!uses.length || uses.some((u) => p.useCases.includes(u as never))))
      .sort((a, b) => a.price - b.price)[0]
    if (stretch) {
      return `${prefix}Para lo que buscas (${what}), te recomiendo:\n${list.map((p) => line(p, s, whyFor(p, uses))).join('\n')}\n💡 Si puedes estirar un poco el presupuesto (${money(stretch.price - budget.max!)} más), mira ${ref(stretch)} — ${money(stretch.price)}: ${whyFor(stretch, uses)}${hooks(stretch, s)}.\n${closing(list[0], uses)}`
    }
  }
  // Pregunta sin nada reconocible: lo dice con honestidad y ofrece un asesor humano
  const unclear = !what && !uses.length && !cats.length && !store.length && q.split(/\s+/).length >= 4
  if (unclear) {
    return `${UNCLEAR_PREFIX} 🤔 pero te cuento lo más pedido:\n${list.map((p) => line(p, s, highlight(p))).join('\n')}\nPuedes preguntarme cosas como "laptop para diseño hasta Bs 8.000", "¿cuál tiene mejor batería?" o "compara la ROG con la MacBook". Si prefieres, toca **Asesor humano** y te responde una persona.`
  }
  const intro = what ? `Para lo que buscas (${what}), te recomiendo:` : uses.length || cats.length ? 'Te recomiendo:' : 'Estos son los favoritos de nuestros clientes:'
  const ask = !uses.length && !budget.max ? '\n¿Para qué lo usarás y cuánto quieres invertir? Así afino la recomendación.' : ''
  return `${prefix}${intro}\n${list.map((p) => line(p, s, whyFor(p, uses))).join('\n')}\n${closing(list[0], uses)}${ask}`
}

function payments(s: StoreSettings) {
  return [s.payments.qr.enabled && 'QR', s.payments.transfer.enabled && 'transferencia', s.payments.cod.enabled && 'contra entrega'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' o $1')
}

function whyFor(p: ProductDTO, uses: string[]) {
  if (uses.includes('gaming')) return spec(p, 'grafic') ? `${spec(p, 'grafic')} para jugar fluido` : highlight(p)
  if (uses.includes('diseno')) return [spec(p, 'pantalla'), spec(p, 'procesador')].filter(Boolean).join(' + ') || highlight(p)
  if (uses.includes('estudio')) return [batteryHours(p) ? `batería ${spec(p, 'bateria')}` : '', weight(p) ? `${spec(p, 'peso')}` : '', highlight(p, 1)].filter(Boolean).join(', ')
  return highlight(p)
}

function closing(top: ProductDTO, uses: string[]) {
  const reason = uses.includes('gaming') ? 'si quieres jugar en alto sin trabas' : uses.includes('diseno') ? 'si trabajas con diseño o video' : uses.includes('estudio') ? 'para estudiar con comodidad' : 'por su equilibrio entre precio y rendimiento'
  return `👉 Mi favorito es ${ref(top)} ${reason}. ¿Lo agregas al carrito o quieres que lo compare con otro?`
}

function aboutOne(p: ProductDTO, q: string, all: ProductDTO[], s: StoreSettings) {
  // Pregunta por un dato puntual: "¿qué procesador tiene?", "¿cuánto pesa?", "¿tiene stock?"
  const asks: [string[], string, string][] = [
    [['procesador', 'cpu', 'intel', 'amd', 'ryzen'], 'procesador', 'El procesador'],
    [['grafica', 'tarjeta de video', 'gpu', 'rtx', 'nvidia'], 'grafic', 'Los gráficos'],
    [['bateria', 'autonomia', 'dura'], 'bateria', 'La batería'],
    [['peso', 'pesa', 'liviana'], 'peso', 'El peso'],
    [['pantalla', 'resolucion', 'pulgadas', 'hz'], 'pantalla', 'La pantalla'],
    [['sistema', 'windows', 'macos', 'office'], 'sistema', 'El sistema'],
    [['conexion', 'puerto', 'bluetooth', 'wifi', 'hdmi', 'usb'], 'conex', 'La conectividad'],
  ]
  const facts: string[] = []
  for (const [words, key, label] of asks) if (has(q, words)) facts.push(spec(p, key) ? `${label}: **${spec(p, key)}**.` : `${label} no figura en la ficha; te lo confirmamos por WhatsApp.`)
  if (has(q, ['ram', 'memoria', 'almacenamiento', 'ssd', 'disco'])) {
    facts.push(p.variants.length ? `Puedes elegir ${p.variants.map((g) => `${g.name.toLowerCase()}: ${g.options.map((o) => (o.priceDelta ? `${o.label} (+${money(o.priceDelta)})` : o.label)).join(' o ')}`).join('; ')}.` : spec(p, 'memoria', 'almacen') || p.highlights.filter((h) => /gb|tb/i.test(h)).join(', ') || 'La memoria no figura en la ficha; te la confirmamos por WhatsApp.')
  }
  if (has(q, ['stock', 'disponible', 'hay', 'queda', 'tienen'])) facts.push(p.stock <= 0 ? 'Ahora mismo está agotado.' : p.stock <= 5 ? `Sí, pero ¡solo quedan ${p.stock}!` : 'Sí, está en stock y listo para enviar.')
  if (has(q, ['precio', 'cuesta', 'vale', 'cuanto'])) facts.push(`Cuesta **${money(p.price)}**${savings(p) ? `, antes ${money(p.compareAtPrice!)}: ahorras ${money(savings(p))}` : ''}.`)

  const uses = Object.keys(USE_WORDS).filter((u) => has(q, USE_WORDS[u]))
  if (uses.length) {
    const ok = uses.filter((u) => p.useCases.includes(u as never))
    facts.push(ok.length ? `✅ Sí, es ideal para ${ok.map((u) => USE_LABEL[u]).join(' y ')}: ${highlight(p, 3)}.` : `Para ${uses.map((u) => USE_LABEL[u]).join(' y ')} no es lo más indicado.`)
    if (!ok.length) {
      // Alternativa del mismo tipo (otra laptop si mira una laptop), la de precio más cercano
      const fits = all.filter((x) => x.stock > 0 && x.id !== p.id && uses.some((u) => x.useCases.includes(u as never)))
      const sameType = fits.filter((x) => x.category === p.category)
      const alt = (sameType.length ? sameType : fits.filter((x) => COMPUTERS.includes(x.category))).sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price))[0]
      if (alt) facts.push(`Te conviene más ${ref(alt)} (${money(alt.price)}): ${highlight(alt)}.`)
    }
  }
  if (facts.length) return `Sobre ${ref(p)}:\n${facts.join('\n')}\n¿Quieres agregarlo al carrito?`

  // Resumen de venta del producto
  const similar = all.filter((x) => x.id !== p.id && x.category === p.category && x.stock > 0).sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price)).slice(0, 1)
  return [
    `${ref(p)} cuesta **${money(p.price)}**${savings(p) ? ` (antes ${money(p.compareAtPrice!)}: ahorras ${money(savings(p))})` : ''}.`,
    p.useCases.length ? `Es ideal para ${p.useCases.map((u) => USE_LABEL[u] ?? u).join(', ')}.` : '',
    `Lo mejor: ${highlight(p, 4)}.`,
    p.specs['Regalo por tu compra'] ? `🎁 Por tu compra te llevas gratis: ${p.specs['Regalo por tu compra']}.` : '',
    p.stock <= 0 ? 'Ahora mismo está agotado.' : p.stock <= 5 ? `¡Solo quedan ${p.stock} unidades!` : 'En stock, listo para enviar.',
    `Incluye garantía oficial de ${s.warrantyMonths} meses${p.price >= s.freeShippingThreshold ? ' y envío gratis' : ''}.`,
    similar.length ? `Si quieres comparar, mira también ${ref(similar[0])} (${money(similar[0].price)}).` : '',
    '¿Para qué lo usarás? Así te confirmo si es el indicado.',
  ].filter(Boolean).join('\n')
}

function compare(list: ProductDTO[], uses: string[], s: StoreSettings) {
  const rows = list.map((p) => {
    const bits = [spec(p, 'procesador'), spec(p, 'grafic'), spec(p, 'pantalla'), batteryHours(p) ? `batería ${spec(p, 'bateria')}` : '', weight(p) ? spec(p, 'peso') : ''].filter(Boolean)
    return `• ${ref(p)} — **${money(p.price)}**: ${bits.length ? bits.join(' · ') : highlight(p, 3)}${hooks(p, s)}`
  })
  const strongest = [...list].sort((a, b) => perf(b) - perf(a))[0]
  const cheapest = [...list].sort((a, b) => a.price - b.price)[0]
  const longest = [...list].sort((a, b) => batteryHours(b) - batteryHours(a))[0]
  const verdict: string[] = []
  const useFit = uses.length ? list.find((p) => uses.some((u) => p.useCases.includes(u as never))) : undefined
  if (useFit) verdict.push(`👉 Para ${uses.map((u) => USE_LABEL[u]).join(' y ')}, te conviene ${ref(useFit)}.`)
  if (strongest !== cheapest) {
    verdict.push(`⚡ Si buscas máximo rendimiento: ${ref(strongest)}.`)
    verdict.push(`💰 Si quieres ahorrar: ${ref(cheapest)} (${money(Math.abs(strongest.price - cheapest.price))} menos).`)
  }
  if (batteryHours(longest) && longest !== strongest && longest !== cheapest) verdict.push(`🔋 Si necesitas batería: ${ref(longest)}.`)
  return `Comparemos:\n${rows.join('\n')}\n${verdict.join('\n') || `Los dos son muy buenas opciones; ${ref(list[0])} es el más elegido.`}\n¿Para qué lo usarás principalmente? Te digo cuál cerrar.`
}
