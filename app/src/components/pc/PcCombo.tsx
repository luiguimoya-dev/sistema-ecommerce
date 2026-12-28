import { Cpu, CircuitBoard, Gpu, Grid2x2, HardDrive, Keyboard, MemoryStick, Monitor, PcCase, Plug, Speaker, SquarePlus, type LucideIcon } from 'lucide-react'
import { assetUrl } from '../../lib/api'
import { cx } from '../../lib/format'
import { PARTS, type PartType } from '../../services/cotizador'
import type { Part } from '../../services/pc'

export const PART_ICON: Record<PartType, LucideIcon> = {
  cpu: Cpu, placa: CircuitBoard, ram: MemoryStick, disco: HardDrive, video: Gpu, gabinete: PcCase, fuente: Plug, monitor: Monitor, teclado: Keyboard, parlantes: Speaker, sistema: Grid2x2, extra: SquarePlus,
}

/** Lugar de cada foto [x, y, ancho, alto], de atrás hacia adelante. Son los mismos de la app móvil (combo_pc.dart) */
type Zones = Partial<Record<PartType, [number, number, number, number]>>
const WIDE: Zones = {
  gabinete: [452, 10, 178, 262], monitor: [12, 12, 222, 190], placa: [244, 10, 118, 150], cpu: [344, 104, 142, 156], sistema: [378, 18, 62, 62], fuente: [244, 174, 92, 76],
  teclado: [12, 214, 218, 78], parlantes: [14, 302, 104, 84], ram: [134, 318, 186, 58], disco: [336, 284, 108, 102], video: [460, 290, 168, 90],
}
const TALL: Zones = {
  gabinete: [262, 12, 222, 312], cpu: [94, 100, 196, 206], sistema: [18, 18, 74, 74], fuente: [382, 334, 102, 84], placa: [16, 270, 148, 186], video: [178, 330, 192, 92],
  ram: [178, 434, 196, 56], disco: [384, 428, 100, 92], monitor: [14, 468, 206, 180], parlantes: [238, 500, 100, 78], teclado: [236, 584, 250, 66],
}

/** Las fotos de lo elegido, juntas. Con `onPick`, los lugares vacíos se ven y todo se puede tocar */
export function PcCombo({ parts, tall, onPick, className }: { parts: Part[]; tall?: boolean; onPick?: (t: PartType) => void; className?: string }) {
  const [w, h] = tall ? [500, 660] : [640, 400]
  // Algunos gabinetes ya traen teclado y mouse
  const bundled = parts.some((p) => p.type === 'gabinete' && /teclado/i.test(p.detail))
  return (
    <div className={cx('relative w-full overflow-hidden rounded-2xl bg-paper', className)} style={{ aspectRatio: `${w} / ${h}` }}>
      <span className="absolute aspect-square w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky/60" style={{ left: '86%', top: tall ? '22%' : '30%' }} />
      <span className="absolute aspect-square w-[68%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/25" style={{ left: '12%', top: '108%' }} />
      {(Object.entries(tall ? TALL : WIDE) as [PartType, [number, number, number, number]][]).map(([type, [x, y, zw, zh]]) => {
        const part = parts.find((p) => p.type === type)
        const photo = part?.photo ?? (type === 'teclado' && !part && bundled ? '/partes/teclado-mouse.webp' : null)
        const Icon = PART_ICON[type]
        const style = { left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%`, width: `${(zw / w) * 100}%`, height: `${(zh / h) * 100}%` }
        const inside = photo
          ? <img src={assetUrl(photo)} alt="" className="size-full object-contain drop-shadow-[0_6px_10px_rgb(11_45_91/0.18)]" />
          : (onPick || part) && <span className={cx('grid size-full place-items-center rounded-xl border text-ink/45', part ? 'border-brand bg-white' : 'border-dashed border-ink/25 bg-white/60')}><Icon className="size-[38%] max-h-8" /></span>
        if (!inside) return null
        return onPick
          ? <button key={type} type="button" tabIndex={-1} onClick={() => onPick(type)} aria-label={`Elegir ${PARTS[type].toLowerCase()}`} title={part?.name ?? PARTS[type]} className="absolute transition hover:scale-105" style={style}>{inside}</button>
          : <span key={type} className="absolute" style={style}>{inside}</span>
      })}
    </div>
  )
}
