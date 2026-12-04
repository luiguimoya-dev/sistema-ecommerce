/**
 * Datos de fábrica por procesador: [núcleos, hilos, tipo de RAM, MHz].
 * El tipo de RAM solo figura si el procesador admite una única generación, y los MHz solo si la memoria
 * va soldada a esa velocidad. Lo escrito en el producto siempre manda sobre esta tabla.
 */
type Cpu = [cores: number, threads: number, ram?: string, mhz?: number]
const CPUS: Record<string, Cpu> = {
  '7120u': [2, 4, 'DDR5', 5500], '7220u': [2, 4, 'DDR5', 5500], '7320u': [4, 8, 'DDR5', 5500], '7520u': [4, 8, 'DDR5', 5500],
  '5500u': [6, 12, 'DDR4'], '5625u': [6, 12, 'DDR4'], '5825u': [8, 16, 'DDR4'],
  '7330u': [4, 8, 'DDR4'], '7530u': [6, 12, 'DDR4'], '7730u': [8, 16, 'DDR4'],
  '7445hs': [6, 12, 'DDR5'], '7535hs': [6, 12, 'DDR5'], '7735hs': [8, 16, 'DDR5'], '7840hs': [8, 16, 'DDR5'], '8845hs': [8, 16, 'DDR5'],
  '5600g': [6, 12, 'DDR4'], '5700g': [8, 16, 'DDR4'], '7600x': [6, 12, 'DDR5'], '7800x3d': [8, 16, 'DDR5'],
  n4020: [2, 2, 'DDR4'], n4500: [2, 2, 'DDR4'], n100: [4, 4],
  '1115g4': [2, 4], '1135g7': [4, 8], '1165g7': [4, 8],
  '1215u': [6, 8], '1235u': [10, 12], '1255u': [10, 12], '1315u': [6, 8], '1335u': [10, 12], '1355u': [10, 12],
  '12450h': [8, 12], '12450hx': [8, 12], '12500h': [12, 16], '13420h': [8, 12], '13450hx': [10, 16], '13500h': [12, 16], '13620h': [10, 16],
  '13650hx': [14, 20], '13700h': [14, 20], '14450hx': [10, 16], '14650hx': [16, 24], '14700hx': [20, 28], '14900hx': [24, 32],
  '12400': [6, 12], '13400': [10, 16], '14400': [10, 16], '12700': [12, 20], '13700': [16, 24], '13700t': [16, 24], '14700': [20, 28],
  '125h': [14, 18, 'DDR5'], '155h': [16, 22, 'DDR5'], '125u': [12, 14, 'DDR5'], '155u': [12, 14, 'DDR5'],
  'core 3 100u': [6, 8], 'core 5 120u': [10, 12], 'core 7 150u': [10, 12],
}
export function cpuInfo(name: string): Cpu | undefined {
  const n = name.toLowerCase().replace(/[™®]/g, '')
  const tokens: string[] = n.match(/[a-z]?\d{3,5}[a-z0-9]*/g) ?? []
  for (const [k, v] of Object.entries(CPUS)) if (k.includes(' ') ? n.includes(k) : tokens.includes(k)) return v
}
