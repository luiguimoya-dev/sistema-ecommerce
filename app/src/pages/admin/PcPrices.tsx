import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import { cx, money } from '../../lib/format'
import { uploadImage } from '../../services/admin'
import { PARTS, PROGRAM_CATEGORIES, useCotizador, usePcCatalog, type PartType, type PcBuild, type PcCatalog, type PcComponent, type PcProgram } from '../../services/cotizador'

type Tab = 'builds' | 'components' | 'programs'
type Editing = { tab: 'builds'; row?: PcBuild } | { tab: 'components'; row?: PcComponent; type?: PartType } | { tab: 'programs'; row?: PcProgram }
const TYPES = Object.keys(PARTS) as PartType[]
const byName = (a: PcComponent, b: PcComponent) => a.name.localeCompare(b.name, 'es', { numeric: true })

/** Lista de precios de PC que usa la app del cotizador */
export default function PcPrices() {
  const { data, error, isLoading } = usePcCatalog()
  const [tab, setTab] = useState<Tab>('builds')
  const [editing, setEditing] = useState<Editing | null>(null)
  if (error && !data) return <p className="rounded-2xl bg-hot/10 p-4 font-semibold text-hot">{error.message}</p>
  if (isLoading || !data) return <div className="h-96 animate-pulse rounded-3xl bg-white" />
  const part = new Map(data.components.map((c) => [c.id, c]))
  const missing = data.components.filter((c) => c.price == null).length
  const add = { builds: 'Agregar equipo', components: 'Agregar componente', programs: 'Agregar programa' }[tab]

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Precios de PC</h1>
          <p className="text-sm text-ink-soft">Lo que cambies aquí llega solo a la app de todos los vendedores.</p>
        </div>
        <button onClick={() => setEditing({ tab })} className="btn-brand"><Plus size={18} />{add}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {([['builds', 'Equipos'], ['components', 'Componentes'], ['programs', 'Programas']] as const).map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)} className={cx('chip', tab === v && 'chip-on')}>{l} ({data[v].length})</button>
        ))}
      </div>

      {tab === 'builds' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.builds.map((b) => (
            <button key={b.id} onClick={() => setEditing({ tab, row: b })} className="flex flex-col rounded-3xl bg-white p-5 text-left transition hover:shadow-soft">
              <span className="flex items-start justify-between gap-3"><span className="font-display text-lg font-bold">{b.name}</span><span className="shrink-0 font-display text-lg font-extrabold text-brand-dark">{money(b.price)}</span></span>
              <span className="mt-1 block text-sm text-ink-soft">{b.partIds.map((id) => part.get(id)?.name).filter(Boolean).join(' · ')}</span>
              <span className="mt-auto flex items-center gap-1.5 pt-3 text-xs font-semibold text-brand-dark"><Pencil size={13} />Editar · Garantía {b.warrantyMonths} meses</span>
            </button>
          ))}
          {!data.builds.length && <Empty>Agrega tu primer equipo con su precio.</Empty>}
        </div>
      )}

      {tab === 'components' && (
        <>
          {missing > 0 && <p className="rounded-2xl bg-brand-soft p-4 text-sm">{missing === 1 ? 'Un componente no tiene' : `${missing} componentes no tienen`} precio. Mientras tanto, la app se lo pregunta al vendedor cada vez.</p>}
          {TYPES.map((t) => {
            const rows = data.components.filter((c) => c.type === t).sort(byName)
            if (!rows.length) return null
            return (
              <section key={t} className="overflow-hidden rounded-3xl bg-white">
                <div className="flex items-center justify-between bg-brand-soft px-5 py-2.5">
                  <h2 className="font-bold">{PARTS[t]}</h2>
                  <button onClick={() => setEditing({ tab, type: t })} aria-label={`Agregar ${PARTS[t].toLowerCase()}`} className="rounded-full p-1 hover:bg-white"><Plus size={18} /></button>
                </div>
                <ul className="divide-y divide-line">
                  {rows.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => setEditing({ tab, row: c })} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm hover:bg-paper">
                        {c.image && <img src={c.image} alt="" className="size-11 shrink-0 rounded-lg border border-line bg-white object-contain p-0.5" />}
                        <span className="mr-auto"><b className="block font-semibold">{c.name}</b><span className="text-xs text-ink-soft">{[c.detail, c.socket, c.ramType].filter(Boolean).join(' · ')}</span></span>
                        <span className={cx('shrink-0 tabular-nums', c.price == null ? 'text-brand-dark' : 'font-bold')}>{c.price == null ? 'Poner precio' : money(c.price)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </>
      )}

      {tab === 'programs' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[...new Set([...PROGRAM_CATEGORIES, ...data.programs.map((p) => p.category)])].map((cat) => {
            const rows = data.programs.filter((p) => p.category === cat)
            return rows.length > 0 && (
              <section key={cat} className="overflow-hidden rounded-3xl bg-white">
                <h2 className="bg-brand-soft px-5 py-2.5 font-bold">{cat}</h2>
                <ul className="divide-y divide-line">
                  {rows.map((p) => (
                    <li key={p.id}><button onClick={() => setEditing({ tab, row: p })} className={cx('w-full px-5 py-3 text-left text-sm hover:bg-paper', !p.active && 'opacity-60')}><b className="block font-semibold">{p.name}{!p.active && ' (oculto)'}</b><span className="text-xs text-ink-soft">{p.description}</span></button></li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}
      {editing && <Editor key={editing.row?.id ?? 'nuevo'} e={editing} catalog={data} onClose={() => setEditing(null)} />}
    </div>
  )
}

const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-3xl bg-white p-8 text-center text-ink-soft">{children}</p>

function Editor({ e, catalog, onClose }: { e: Editing; catalog: PcCatalog; onClose: () => void }) {
  const save = useCotizador('pc')
  const [type, setType] = useState<PartType>(e.tab === 'components' ? e.row?.type ?? e.type ?? 'cpu' : 'cpu')
  const [image, setImage] = useState(e.tab === 'components' ? e.row?.image ?? null : null)
  const [photo, setPhoto] = useState<{ busy?: boolean; error?: string }>({})
  const pick = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0]
    ev.target.value = ''
    if (!file) return
    setPhoto({ busy: true })
    try {
      setImage((await uploadImage(file)).url)
      setPhoto({})
    } catch (err) {
      setPhoto({ error: err instanceof Error ? err.message : 'No se pudo subir la foto' })
    }
  }
  const what = { builds: 'equipo', components: 'componente', programs: 'programa' }[e.tab]
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const f = new FormData(ev.currentTarget)
    const s = (k: string) => String(f.get(k) ?? '').trim()
    const n = (k: string) => (s(k) === '' ? null : Number(s(k)))
    const json = e.tab === 'builds' ? { name: s('name'), price: n('price'), warrantyMonths: n('warranty'), partIds: TYPES.map((t) => s(`p-${t}`)).filter(Boolean) }
      : e.tab === 'components' ? { type, name: s('name'), detail: s('detail'), price: n('price'), socket: s('socket') || null, ramType: s('ramType') || null, image }
      : { name: s('name'), category: s('category'), description: s('description'), active: f.get('active') === 'on' }
    save.mutate({ path: `pc/${e.tab}${e.row ? `/${e.row.id}` : ''}`, method: e.row ? 'PUT' : 'POST', json }, { onSuccess: onClose })
  }
  const remove = () => {
    if (e.row && confirm(`¿Quitar «${e.row.name}»? Las cotizaciones que ya hiciste no cambian.`)) save.mutate({ path: `pc/${e.tab}/${e.row.id}`, method: 'DELETE' }, { onSuccess: onClose })
  }
  const price = (required: boolean, value?: number | null) => <Field label="Precio (Bs)"><input name="price" type="number" min={required ? 1 : 0} step={1} required={required} defaultValue={value ?? ''} placeholder={required ? '' : 'Vacío: la app lo pregunta'} className="input tabular-nums" /></Field>

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(ev) => ev.stopPropagation()} className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl bg-white p-6">
        <div className="flex items-center justify-between"><p className="font-display text-xl font-bold">{e.row ? `Editar ${what}` : `Agregar ${what}`}</p><button type="button" onClick={onClose} aria-label="Cerrar"><X /></button></div>
        {e.tab === 'components' && (
          <Field label="Tipo"><select value={type} onChange={(ev) => setType(ev.target.value as PartType)} disabled={!!e.row} className="input">{TYPES.map((t) => <option key={t} value={t}>{PARTS[t]}</option>)}</select></Field>
        )}
        <Field label="Nombre"><input name="name" required maxLength={80} defaultValue={e.row?.name} autoFocus={!e.row} className="input" /></Field>
        {e.tab === 'builds' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {price(true, e.row?.price)}
              <Field label="Garantía (meses)"><input name="warranty" type="number" min={0} max={120} required defaultValue={e.row?.warrantyMonths ?? 36} className="input tabular-nums" /></Field>
            </div>
            <p className="text-sm font-semibold">Partes que incluye</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {TYPES.filter((t) => t !== 'extra').map((t) => {
                const options = catalog.components.filter((c) => c.type === t).sort(byName)
                return <Field key={t} label={PARTS[t]}><select name={`p-${t}`} defaultValue={options.find((c) => e.row?.partIds.includes(c.id))?.id ?? ''} className="input"><option value="">No incluye</option>{options.map((c) => <option key={c.id} value={c.id}>{[c.name, c.detail].filter(Boolean).join(', ')}</option>)}</select></Field>
              })}
            </div>
          </>
        )}
        {e.tab === 'components' && (
          <>
            <Field label="Detalle (opcional)"><input name="detail" maxLength={120} defaultValue={e.row?.detail} className="input" /></Field>
            {price(false, e.row?.price)}
            {(type === 'cpu' || type === 'placa') && <Field label="Zócalo, por ejemplo AM4 (avisa si no son compatibles)"><input name="socket" maxLength={20} defaultValue={e.row?.socket ?? ''} className="input" /></Field>}
            {(type === 'ram' || type === 'placa') && <Field label="Tipo de memoria"><select name="ramType" defaultValue={e.row?.ramType ?? ''} className="input"><option value="">Sin indicar</option>{[...new Set(['DDR3', 'DDR4', 'DDR5', ...(e.row?.ramType ? [e.row.ramType] : [])])].map((r) => <option key={r}>{r}</option>)}</select></Field>}
          </>
        )}
        {e.tab === 'components' && (
          <div>
            <p className="mb-1 text-sm font-medium">Foto (opcional)</p>
            <div className="flex flex-wrap items-center gap-3">
              {image && <img src={image} alt="Foto del componente" className="size-20 rounded-xl border border-line bg-white object-contain p-1" />}
              <label className="chip flex cursor-pointer items-center gap-1.5"><ImagePlus size={16} />{photo.busy ? 'Subiendo…' : image ? 'Cambiar foto' : 'Subir foto'}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={pick} disabled={photo.busy} className="sr-only" /></label>
              {image && <button type="button" onClick={() => setImage(null)} className="text-sm font-semibold text-hot">Quitar foto</button>}
            </div>
            <p className="mt-1 text-xs text-ink-soft">Si no subes una, la app muestra una de referencia. Se ve mejor con fondo blanco o transparente.</p>
            {photo.error && <p role="alert" className="mt-1 text-sm font-semibold text-hot">{photo.error}</p>}
          </div>
        )}
        {e.tab === 'programs' && (
          <>
            <Field label="Categoría"><select name="category" defaultValue={e.row?.category} className="input">{[...new Set([...PROGRAM_CATEGORIES, ...(e.row ? [e.row.category] : [])])].map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Para qué sirve"><input name="description" maxLength={120} defaultValue={e.row?.description} className="input" /></Field>
            <label className="flex items-center gap-2 text-sm"><input name="active" type="checkbox" defaultChecked={e.row?.active ?? true} className="size-4 accent-brand" />Mostrar en el catálogo de programas</label>
          </>
        )}
        {save.error && <p role="alert" className="text-sm font-semibold text-hot">{save.error.message}</p>}
        <div className="flex items-center gap-3">
          <button disabled={save.isPending || photo.busy} className="btn-brand flex-1">{save.isPending ? 'Guardando…' : 'Guardar'}</button>
          {e.row && <button type="button" onClick={remove} disabled={save.isPending} className="flex items-center gap-1.5 px-2 text-sm font-semibold text-hot"><Trash2 size={16} />Quitar</button>}
        </div>
      </form>
    </div>
  )
}
const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="block"><span className="mb-1 block text-sm font-medium">{label}</span>{children}</label>
