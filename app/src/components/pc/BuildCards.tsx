import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { money } from '../../lib/format'
import { partsOf, usePc, type Build, type Part } from '../../services/pc'
import { PcCombo } from './PcCombo'

/** «8 GB DDR4 · 256 GB SSD SATA · 20 pulgadas LED» */
export const buildSummary = (b: Build, all: Part[]) => ['ram', 'disco', 'monitor'].flatMap((t) => partsOf(b, all).find((p) => p.type === t)?.name ?? []).join(' · ')

/** Equipos base que se abren listos para cambiar en «Arma tu PC» */
export function BuildCards({ max, className }: { max?: number; className?: string }) {
  const { data } = usePc()
  if (!data?.builds.length) return null
  return (
    <ul className={className ?? 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'}>
      {data.builds.slice(0, max).map((b) => (
        <li key={b.id}>
          <Link to={`/arma-tu-pc?equipo=${encodeURIComponent(b.id)}`} className="group flex h-full flex-col rounded-3xl bg-white p-3 shadow-soft transition hover:-translate-y-1 hover:shadow-lift">
            <PcCombo parts={partsOf(b, data.components)} />
            <div className="flex flex-1 flex-col p-2 pt-4">
              <p className="font-display text-xl leading-tight font-bold">{b.name}</p>
              <p className="mt-1 text-sm text-ink-soft">{buildSummary(b, data.components)}</p>
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className="font-display text-xl font-bold">{money(b.price)}</span>
                <span className="flex items-center gap-1 text-sm font-semibold text-brand">Personalizar<ArrowRight size={15} className="transition group-hover:translate-x-1" /></span>
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
