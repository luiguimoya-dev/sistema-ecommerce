import { useEffect, useRef, useState } from 'react'
import { FileDown } from 'lucide-react'
import { API_URL } from '../lib/api'
import { useCatalogFiles } from '../services/pc'

/** Catálogos en PDF, uno por tipo de producto. El servidor los arma en el momento */
export function CatalogMenu() {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const { data, error } = useCatalogFiles(open)
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', out)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div ref={box} className="relative ml-0.5 shrink-0 min-[95rem]:absolute min-[95rem]:top-1/2 min-[95rem]:right-2 min-[95rem]:-translate-y-1/2">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Descargar catálogo en PDF" title="Elegir qué catálogo descargar"
        className="grid size-10 place-items-center rounded-full bg-brand text-[13px] font-semibold whitespace-nowrap text-white transition hover:bg-brand-dark min-[95rem]:flex min-[95rem]:h-11 min-[95rem]:w-auto min-[95rem]:gap-1.5 min-[95rem]:px-3">
        <FileDown size={17} /><span className="hidden min-[95rem]:inline">Catálogo PDF</span>
      </button>
      {open && (
        <div className="absolute top-full right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-3xl border border-line bg-white p-3 shadow-lift">
          <p className="px-3 pt-1 pb-2 font-display text-lg font-bold">¿Qué catálogo quieres?</p>
          {error && <p className="px-3 pb-2 text-sm">{error.message}</p>}
          {!data && !error && <div className="m-2 h-24 animate-pulse rounded-2xl bg-paper" />}
          {data?.length === 0 && <p className="px-3 pb-2 text-sm text-ink-soft">Todavía no hay productos disponibles.</p>}
          <ul>
            {data?.map((c) => (
              <li key={c.id}>
                <a href={`${API_URL}/api/catalogo/${c.id}.pdf`} download onClick={() => setOpen(false)} className="flex min-h-12 items-center gap-3 rounded-2xl px-3 py-2 hover:bg-brand-soft">
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{c.name}</span><span className="block text-xs text-ink-soft">{c.count} {c.count === 1 ? 'modelo' : 'modelos'}</span></span>
                  <FileDown size={17} className="shrink-0 text-brand" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
