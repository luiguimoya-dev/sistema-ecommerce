import {
  BatteryFull, Camera, CircuitBoard, Cpu, Gauge, HardDrive, Headphones, Layers, MemoryStick, Monitor, PackageCheck, Printer, SunMedium, Weight, Wifi, Zap, AppWindow, type LucideIcon,
} from 'lucide-react'
import { useMemo } from 'react'
import { describeItem, sheetItems, type SheetIcon } from '../lib/techSheet'
import type { Product } from '../types'

const ICONS: Record<SheetIcon, LucideIcon> = {
  cpu: Cpu, cores: Layers, gpu: CircuitBoard, ram: MemoryStick, storage: HardDrive, screen: Monitor, os: AppWindow, battery: BatteryFull, weight: Weight, link: Wifi,
  camera: Camera, printer: Printer, speed: Gauge, light: SunMedium, audio: Headphones, power: Zap, check: PackageCheck,
}

/** Lo principal del producto de un vistazo: ícono, nombre del dato y el dato en grande */
export default function SpecCards({ product, selections }: { product: Product; selections: Record<string, string> }) {
  const cards = useMemo(() => sheetItems(product, selections).slice(0, 6).map((item) => {
    const d = describeItem(item, product)
    const hz = item.icon === 'screen' ? product.specs['Frecuencia de pantalla'] : ''
    return { icon: item.icon, ...d, sub: [...d.sub.map((s) => s.replace(/\s*\(\d+ x \d+\)/, '')), hz].filter(Boolean).join(' · ') }
  }), [product, selections])
  if (!cards.length) return null
  return (
    <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3" aria-label="Características principales">
      {cards.map(({ icon, label, main, sub }, i) => {
        const Icon = ICONS[icon]
        return (
          <li key={`${label}${i}`} className={`flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3 shadow-soft transition hover:-translate-y-0.5 hover:border-brand sm:flex-row sm:items-center sm:gap-3.5 sm:p-4 ${cards.length % 2 && i === cards.length - 1 ? 'col-span-2' : ''}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-ink to-brand text-accent sm:size-12"><Icon size={22} /></span>
            <span className="min-w-0">
              <span className="block text-[11px] font-bold tracking-wide text-brand-dark uppercase">{label}</span>
              <span className="line-clamp-3 font-display text-base leading-tight font-bold sm:text-lg">{main}</span>
              {sub && <span className="block text-xs leading-snug text-ink-soft">{sub}</span>}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
