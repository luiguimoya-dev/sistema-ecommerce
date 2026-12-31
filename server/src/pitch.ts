/**
 * Frase de venta de cada producto: para quién es y qué va a disfrutar, sin repetir las características (ya van debajo).
 * Solo se usa si la descripción corta está vacía o es la automática del importador:
 * lo que la tienda escriba a mano en el panel siempre manda.
 */
interface PitchInput { slug: string; category: string; text: string; useCases: string[]; specs: Record<string, string> }

const AUTOMATIC = [
  /^\S.* con .+, .+ de RAM y .+\.$/, // laptops
  /^Impresora .*Conexión: .*\.$/,
  /^Monitor .+ de [\d.,]+ pulgadas.*\.$/,
  /^Gabinete .+ para PC.*\.$/,
  /^Tablet de [\d.,]+" con .+/,
]

/** Siempre la misma frase para el mismo producto, y distinta entre parecidos */
const pick = (list: string[], slug: string) => list[[...slug].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % list.length]

function laptop(p: PitchInput) {
  const cpu = p.specs.Procesador ?? '', ram = parseInt(p.specs['Memoria RAM'] ?? '') || 0
  const touch = /^s[ií]/i.test(p.specs['Pantalla táctil'] ?? '')
  const small = (parseFloat((p.specs.Pantalla ?? '').replace(',', '.')) || 99) < 15
  const tier = /ryzen (ai )?[79]|\bi[79]\b|core (ultra )?[79]\b/i.test(cpu) ? 3 : /ryzen (ai )?5|\bi5\b|core (ultra )?5\b/i.test(cpu) ? 2 : /ryzen 3|\bi3\b|core 3\b/i.test(cpu) ? 1 : 0
  const work = p.useCases.some((u) => u === 'empresa')

  if (p.useCases.includes('gaming')) return tier === 3
    ? 'Portátil gamer de alto rendimiento para juegos exigentes, diseño gráfico y edición de video.'
    : pick([
      'Hecha para ganar: gráficos potentes para tus juegos, tus diseños y tus videos.',
      'Potencia gamer lista para la partida, el streaming y tus proyectos de diseño gráfico.',
      'Portátil gamer de alto rendimiento para tus juegos favoritos y diseño gráfico.',
    ], p.slug)
  if (touch) return small
    ? 'Toca, escribe y crea: portátil táctil y compacta para clases, reuniones y trabajo en cualquier lugar.'
    : 'Pantalla táctil y gran velocidad para presentar, estudiar y trabajar con más libertad.'
  if (work) return tier >= 2
    ? ram >= 16
      ? 'Portátil profesional que no se detiene: muchas ventanas, reportes y videollamadas a la vez.'
      : pick([
        'Rapidez para tu empresa: sistemas, Excel y reuniones virtuales sin esperas.',
        'Tu aliada de oficina: ágil para vender, atender clientes y trabajar todo el día.',
        'Portátil de negocios ágil y confiable para profesionales que no pueden perder tiempo.',
      ], p.slug)
    : tier === 1
      ? pick([
        'Lista para la oficina: documentos, correo y videollamadas con buen ritmo.',
        'Portátil práctica para emprender: ventas, planillas y atención al cliente en un solo equipo.',
      ], p.slug)
      : pick([
        'Equipa tu negocio sin gastar de más: ideal para documentos, correo e internet.',
        'Trabajo diario a buen precio: planillas, correo y sistemas web con pantalla amplia.',
      ], p.slug)
  if (tier === 3) return pick([
    'Alto rendimiento para todo: trabajo pesado, diseño, programación y entretenimiento.',
    'Potencia y memoria de sobra para programar, diseñar y trabajar con todo abierto.',
  ], p.slug)
  if (tier === 2) return ram >= 16
    ? 'Portátil veloz para la universidad y el trabajo: abre todo a la vez y sigue sin pausas.'
    : 'Ágil para clases, trabajo y películas: la compañera ideal para tu día completo.'
  if (tier === 1) return pick([
    'Tu portátil para estudiar y trabajar: clases virtuales, tareas y series con buen ritmo.',
    'Perfecta para universitarios: investiga, escribe y conéctate a tus clases con comodidad.',
    'Para toda la familia: tareas, videollamadas y entretenimiento en un equipo confiable.',
  ], p.slug)
  return small
    ? pick([
      'Compacta y fácil de llevar: ideal para el colegio, tareas y navegar por internet.',
      'Ligera para tu mochila y tu bolsillo: clases, tareas y videos donde estés.',
    ], p.slug)
    : 'Tu primera portátil: pantalla amplia para tareas, clases virtuales e internet a buen precio.'
}

function printer(p: PitchInput) {
  const link = p.specs.Conectividad ?? '', extras = p.specs.Extras ?? ''
  const wifi = /wi-?fi/i.test(link), duplex = /autom/i.test(p.specs['Impresión a doble cara'] ?? '')
  const pages = p.specs['Rendimiento (negro / color)']?.match(/^[\d.]+/)?.[0]
  const tank = /tanque/i.test(p.specs['Sistema de tinta'] ?? '')
  if (wifi && duplex) return /\bADF\b/.test(extras)
    ? 'La oficina completa en un equipo: copia varias hojas seguidas, imprime por ambos lados y sin cables.'
    : 'Imprime desde tu celular y por ambos lados de la hoja: ahorra papel, tinta y tiempo.'
  if (wifi) return 'Imprime desde tu celular sin cables y olvídate de comprar tinta a cada rato.'
  if (pages && Number(pages.replace(/\./g, '')) >= 7000) return `Hecha para imprimir mucho: hasta ${pages} páginas en negro para tu negocio, oficina o colegio.`
  return tank ? 'Miles de páginas con tinta económica: perfecta para tareas, trabajos y pequeños negocios.' : 'Impresiones nítidas para tus tareas, tu trabajo y tu negocio.'
}

function tablet(p: PitchInput) {
  const all = Object.values(p.specs).join(' ')
  if (/teclado/i.test(all)) return 'Conviértela en tu mini laptop: trae teclado, mouse y funda para clases, tareas y diversión.'
  if (/4G|5G|LTE/.test(all)) return 'Internet donde vayas: pon tu chip y estudia, trabaja o mira tus series en cualquier lugar.'
  return 'Pantalla grande para estudiar, leer, jugar y ver tus series favoritas donde quieras.'
}

function accessory(p: PitchInput, text: string) {
  if (/^Monitor/.test(text)) return 'Trabaja, estudia y juega con más espacio en pantalla y mejor detalle.'
  if (/^Gabinete/.test(text)) return p.useCases.includes('gaming') ? 'Dale estilo gamer a tu setup y protege tus componentes.' : 'Ordenado y resistente para armar o renovar tu PC.'
  return text
}

/** Descripción que ve el cliente: la escrita en el panel o, si es la automática, la frase de venta */
export function pitch(p: PitchInput) {
  const text = p.text.trim()
  if (text && !AUTOMATIC.some((re) => re.test(text))) return text
  if (p.category === 'laptops') return laptop(p)
  if (p.category === 'printers') return printer(p)
  if (p.category === 'tablets') return tablet(p)
  if (p.category === 'accessories') return accessory(p, text)
  return text
}
