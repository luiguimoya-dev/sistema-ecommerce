import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, CirclePlus, MessageCircle, Minus, Plus, RotateCcw, Search, ShieldCheck, Trash2, TriangleAlert, X } from 'lucide-react'
import { STORE } from '../config/store'
import { assetUrl } from '../lib/api'
import { cx, money, whatsappLink } from '../lib/format'
import { PARTS, type PartType } from '../services/cotizador'
import { amountOf, change, conflicts, partsOf, PENDING, usePc, type Build, type Part, type Slots } from '../services/pc'
import { PART_ICON, PcCombo } from '../components/pc/PcCombo'
import { buildSummary } from '../components/pc/BuildCards'

const TYPES = (Object.keys(PARTS) as PartType[]).filter((t) => t !== 'extra')
const lower = (t: PartType) => PARTS[t].toLowerCase().replace('ram', 'RAM')
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
interface Draft { buildId: string | null; slots: Slots; extras: { part: Part; quantity: number }[]; quantity: number }
const EMPTY: Draft = { buildId: null, slots: {}, extras: [], quantity: 1 }

// Lo elegido se conserva si se recarga la página o se visita otra
const KEY = 'novatech-arma-tu-pc'
const load = (): Draft => { try { return { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') } } catch { return EMPTY } }

const fromBuild = (b: Build, all: Part[], d: Draft): Draft => ({ ...d, buildId: b.id, slots: Object.fromEntries(partsOf(b, all).map((p) => [p.type, { part: p, includedId: p.id }])) })

export default function BuildPc() {
  const { data, error, refetch } = usePc()
  const [params, setParams] = useSearchParams()
  const [draft, setDraft] = useState<Draft>(load)
  const [open, setOpen] = useState<PartType | 'base' | 'resumen' | null>(null)
  const all = data?.components ?? []

  // Entra con un equipo base ya elegido: /arma-tu-pc?equipo=…
  const wanted = params.get('equipo')
  useEffect(() => {
    if (!data || !wanted) return
    const b = data.builds.find((x) => x.id === wanted)
    if (b) setDraft((d) => fromBuild(b, data.components, d))
    setParams({}, { replace: true })
  }, [data, wanted, setParams])
  // Los precios guardados se ponen al día; lo que la tienda ya no tiene se quita
  useEffect(() => {
    if (!data) return
    const fresh = (p: Part) => (p.id.startsWith('otro:') ? p : data.components.find((c) => c.id === p.id))
    setDraft((d) => {
      if (d.buildId && !data.builds.some((b) => b.id === d.buildId)) return { ...EMPTY, quantity: d.quantity }
      const slots: Slots = {}
      for (const [t, s] of Object.entries(d.slots) as [PartType, NonNullable<Slots[PartType]>][]) {
        const part = s.part && (fresh(s.part) ?? data.components.find((c) => c.id === s.includedId) ?? null)
        if (part || s.includedId) slots[t] = { ...s, part }
      }
      return { ...d, slots, extras: d.extras.flatMap((e) => { const part = fresh(e.part); return part ? [{ ...e, part }] : [] }) }
    })
  }, [data])
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(draft)) } catch { /* sin espacio: no pasa nada */ } }, [draft])

  const build = data?.builds.find((b) => b.id === draft.buildId)
  const chosen = TYPES.flatMap((t) => draft.slots[t]?.part ?? [])
  const amounts = [...TYPES.map((t) => { const s = draft.slots[t]; return s ? amountOf(s.part, s.includedId, all) : 0 }), ...draft.extras.map((e) => (e.part.price === null ? null : e.part.price * e.quantity))]
  const unit = (build?.price ?? 0) + amounts.reduce<number>((n, a) => n + (a ?? 0), 0)
  const pending = amounts.filter((a) => a === null).length
  const empty = !build && !chosen.length && !draft.extras.length
  const total = { value: unit * draft.quantity, pending, quantity: draft.quantity, known: empty || unit > 0 }
  const warnings = conflicts(draft.slots.cpu?.part, draft.slots.placa?.part, draft.slots.ram?.part)

  const choose = (type: PartType, part: Part | null) => {
    setDraft((d) => {
      if (type === 'extra') {
        if (!part) return d
        const same = d.extras.find((e) => e.part.id === part.id)
        return { ...d, extras: same ? d.extras.map((e) => (e === same ? { ...e, quantity: Math.min(20, e.quantity + 1) } : e)) : [...d.extras, { part, quantity: 1 }] }
      }
      const slots = { ...d.slots }
      const includedId = slots[type]?.includedId
      if (part || includedId) slots[type] = { part, includedId }
      else delete slots[type]
      return { ...d, slots }
    })
    setOpen(null)
  }
  const setExtra = (id: string, quantity: number) => setDraft((d) => ({ ...d, extras: d.extras.flatMap((e) => (e.part.id !== id ? [e] : quantity > 0 ? [{ ...e, quantity: Math.min(20, quantity) }] : [])) }))

  if (error) return (
    <div className="container-x py-20 text-center"><p className="font-display text-2xl font-bold">No pudimos cargar los componentes</p><button onClick={() => refetch()} className="btn-primary mt-6">Reintentar</button></div>
  )

  return (
    <div className="container-x pt-6 pb-8 sm:pt-10">
      <div className="mb-6">
        <h1 className="text-4xl font-extrabold sm:text-5xl">Arma tu PC</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Empieza con un equipo base o elige cada componente. El total cambia al instante.</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8">
        <section aria-label="Tu equipo" className="rounded-3xl bg-ink p-4 lg:sticky lg:top-24 lg:p-5">
          {/* Vertical solo si la pantalla es alta: el total siempre queda a la vista */}
          <PcCombo parts={chosen} onPick={setOpen} className="[@media(min-width:64rem)_and_(min-height:60rem)]:hidden" />
          <div className="mx-auto hidden [@media(min-width:64rem)_and_(min-height:60rem)]:block" style={{ width: 'min(100%, calc((100dvh - 27rem) * 0.7576))' }}><PcCombo parts={chosen} tall onPick={setOpen} /></div>
          <p className="mt-2 text-center text-xs text-sky">Imágenes de referencia</p>
          <TotalBar total={total} empty={empty} onContinue={() => setOpen('resumen')} className="mt-3 hidden lg:flex" />
        </section>

        <section aria-label="Componentes">
          <button onClick={() => setOpen('base')} disabled={!data} className={cx('flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition hover:border-brand', build ? 'border-brand bg-white' : 'border-sky bg-sky')}>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-xl leading-tight font-bold">{build?.name ?? 'Empezar con un equipo base'}</span>
              <span className="mt-0.5 block text-sm">{build ? `Equipo base: ${money(build.price)}` : 'Ya viene armado y con precio; cambia lo que quieras.'}</span>
            </span>
            {build ? <span className="text-sm font-bold">Cambiar</span> : <ArrowRight size={20} />}
          </button>

          {warnings.map((w) => <p key={w} role="alert" className="mt-3 flex items-center gap-3 rounded-2xl bg-ink p-4 text-sm text-white"><TriangleAlert size={20} className="shrink-0 text-accent" />{w}</p>)}

          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {!data ? TYPES.map((t) => <li key={t} className="h-[74px] animate-pulse bg-paper" />) : TYPES.map((t) => {
              const s = draft.slots[t], amount = s && amountOf(s.part, s.includedId, all)
              const included = !!s?.part && s.part.id === s.includedId
              return (
                <li key={t}>
                  <button onClick={() => setOpen(t)} className={cx('flex min-h-[74px] w-full items-center gap-3 px-3.5 py-2 text-left transition hover:bg-brand-soft/60', s?.part && 'bg-sky/15')}>
                    <PartPhoto type={t} part={s?.part} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] text-ink-soft">{PARTS[t]}</span>
                      {s && <span className="block text-[15px] leading-snug font-semibold">{s.part?.name ?? `Sin ${lower(t)}`}</span>}
                      {s?.part?.detail && <span className="block text-[13px] text-ink-soft">{s.part.detail}</span>}
                    </span>
                    <span className={cx('shrink-0 text-sm', included || amount === null ? 'text-ink-soft' : 'font-bold')}>{!s ? 'Agregar' : included ? 'Incluido' : amount === null || amount === undefined ? PENDING : s.includedId ? change(amount) : money(amount)}</span>
                  </button>
                </li>
              )
            })}
            {draft.extras.map((e) => (
              <li key={e.part.id} className="flex min-h-[74px] flex-wrap items-center gap-3 bg-sky/15 px-3.5 py-2">
                <PartPhoto type="extra" part={e.part} />
                <span className="min-w-0 flex-1"><span className="block text-[13px] text-ink-soft">Extra</span><span className="block text-[15px] font-semibold">{e.part.name}</span></span>
                <Counter value={e.quantity} min={0} onChange={(n) => setExtra(e.part.id, n)} />
                <span className={cx('text-sm', e.part.price === null ? 'text-ink-soft' : 'font-bold')}>{e.part.price === null ? PENDING : money(e.part.price * e.quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button onClick={() => setOpen('extra')} disabled={!data} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-dark"><CirclePlus size={18} />Agregar un extra</button>
            {!empty && <button onClick={() => setDraft(EMPTY)} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink"><RotateCcw size={16} />Empezar de nuevo</button>}
          </div>
          <a href={whatsappLink(`Hola ${STORE.name}, quiero ayuda para armar mi PC`)} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-dark"><MessageCircle size={18} />¿Dudas? Pregúntanos por WhatsApp</a>
        </section>
      </div>

      <TotalBar total={total} empty={empty} onContinue={() => setOpen('resumen')} className="fixed inset-x-0 bottom-[58px] z-30 flex bg-ink px-4 py-2.5 lg:hidden" />

      {data && open === 'base' && (
        <Sheet title="Elige un equipo base" onClose={() => setOpen(null)}>
          <ul className="space-y-2.5">
            {data.builds.map((b) => (
              <li key={b.id}>
                <button onClick={() => { setDraft((d) => fromBuild(b, all, d)); setOpen(null) }} className={cx('flex w-full items-center gap-3 rounded-2xl border bg-paper p-3 text-left transition hover:border-brand', b.id === build?.id ? 'border-brand' : 'border-line')}>
                  <span className="block w-28 shrink-0 sm:w-32"><PcCombo parts={partsOf(b, all)} /></span>
                  <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
                    <span className="block flex-1"><span className="block font-display text-lg leading-tight font-bold">{b.name}</span><span className="mt-0.5 block text-[13px] text-ink-soft">{buildSummary(b, all)}</span></span>
                    <span className="mt-1 block font-display text-lg font-bold whitespace-nowrap sm:mt-0">{money(b.price)}</span>
                  </span>
                </button>
              </li>
            ))}
            {!data.builds.length && <li className="py-6 text-ink-soft">Todavía no hay equipos base. Elige cada componente.</li>}
          </ul>
        </Sheet>
      )}
      {data && open && open !== 'base' && open !== 'resumen' && <Picker key={open} type={open} all={all} slots={draft.slots} onChoose={(p) => choose(open, p)} onClose={() => setOpen(null)} />}
      {open === 'resumen' && <Summary draft={draft} build={build} all={all} total={total} warnings={warnings} onQuantity={(quantity) => setDraft((d) => ({ ...d, quantity }))} onClose={() => setOpen(null)} />}
    </div>
  )
}

interface Total { value: number; pending: number; quantity: number; known: boolean }
const totalText = (t: Total) => (t.known ? money(t.value) : PENDING)

function TotalBar({ total, empty, onContinue, className }: { total: Total; empty: boolean; onContinue: () => void; className: string }) {
  return (
    <div className={cx('items-center justify-between gap-3 text-white', className)}>
      <div className="min-w-0" aria-live="polite">
        <p className="text-[13px] text-sky">{total.quantity > 1 ? `Total por ${total.quantity} equipos` : 'Total'}</p>
        <p className="font-display text-2xl leading-tight font-bold sm:text-3xl">{totalText(total)}</p>
        {total.pending > 0 && <p className="text-xs text-sky">{total.known && '+ '}{total.pending} {total.pending === 1 ? 'precio' : 'precios'} por confirmar</p>}
      </div>
      <button onClick={onContinue} disabled={empty} className="btn shrink-0 bg-accent text-ink hover:bg-white disabled:bg-white/25 disabled:text-white disabled:opacity-100">Continuar</button>
    </div>
  )
}

function PartPhoto({ type, part }: { type: PartType; part?: Part | null }) {
  const Icon = PART_ICON[type]
  return <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-paper text-ink/45">{part?.photo ? <img src={assetUrl(part.photo)} alt="" className="size-12 object-contain" /> : <Icon size={24} />}</span>
}

function Counter({ value, min, onChange }: { value: number; min: number; onChange: (n: number) => void }) {
  return (
    <span className="flex items-center rounded-full border border-line bg-white">
      <button type="button" className="grid size-10 place-items-center disabled:opacity-30" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={value === 1 && min === 0 ? 'Quitar' : 'Restar'}>{value === 1 && min === 0 ? <Trash2 size={15} /> : <Minus size={15} />}</button>
      <span className="w-6 text-center text-sm font-semibold">{value}</span>
      <button type="button" className="grid size-10 place-items-center disabled:opacity-30" disabled={value >= 20} onClick={() => onChange(value + 1)} aria-label="Sumar"><Plus size={15} /></button>
    </span>
  )
}

/** En el celular sube desde abajo; en pantallas grandes se abre al centro */
function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const before = document.body.style.overflow, focused = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    return () => { document.body.style.overflow = before; window.removeEventListener('keydown', key); focused?.focus?.() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex max-h-[85dvh] w-full max-w-xl flex-col rounded-t-3xl bg-white sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3"><h2 className="text-2xl font-bold">{title}</h2><button autoFocus onClick={onClose} aria-label="Cerrar" className="grid size-10 place-items-center rounded-full hover:bg-paper"><X /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-line p-4">{footer}</div>}
      </div>
    </div>, document.body)
}

function Picker({ type, all, slots, onChoose, onClose }: { type: PartType; all: Part[]; slots: Slots; onChoose: (p: Part | null) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [other, setOther] = useState('')
  const current = type === 'extra' ? undefined : slots[type]
  const options = all.filter((c) => c.type === type)
  const list = options.filter((c) => plain(`${c.name} ${c.detail}`).includes(plain(q.trim())))
  const others = { cpu: slots.cpu?.part, placa: slots.placa?.part, ram: slots.ram?.part }
  const add = (e: FormEvent) => {
    e.preventDefault()
    const name = other.trim()
    if (name) onChoose({ id: `otro:${name.toLowerCase()}`, type, name, detail: '', price: null, socket: null, ramType: null, photo: null })
  }
  return (
    <Sheet title={type === 'extra' ? 'Agregar un extra' : PARTS[type]} onClose={onClose}>
      {options.length > 6 && <label className="relative mb-2 block"><Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="input rounded-full pl-10" /></label>}
      {!list.length && <p className="py-3 text-sm text-ink-soft">{options.length ? `No hay resultados para «${q}».` : 'Escribe el que necesitas y te confirmamos el precio.'}</p>}
      <ul className="-mx-2">
        {list.map((c) => {
          const on = current?.part?.id === c.id, amount = amountOf(c, current?.includedId, all), included = current?.includedId === c.id
          const clash = ['cpu', 'placa', 'ram'].includes(type) && (() => { const x = { ...others, [type]: c }; return conflicts(x.cpu, x.placa, x.ram).length > 0 })()
          return (
            <li key={c.id}>
              <button onClick={() => (on ? onClose() : onChoose(c))} aria-pressed={on} className={cx('flex min-h-[74px] w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-paper', on && 'bg-sky/40')}>
                <PartPhoto type={type} part={c} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[15px] leading-snug font-semibold">{c.name}{on && <Check size={16} className="shrink-0 text-brand" />}</span>
                  {c.detail && <span className="block text-[13px] text-ink-soft">{c.detail}</span>}
                  {clash && <span className="flex items-center gap-1 text-[13px] font-medium text-brand-dark"><TriangleAlert size={13} className="shrink-0" />No es compatible con lo que elegiste</span>}
                </span>
                <span className={cx('shrink-0 text-sm', included || amount === null ? 'text-ink-soft' : 'font-bold')}>{included ? 'Incluido' : amount === null ? PENDING : current?.includedId ? change(amount) : money(amount)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <form onSubmit={add} className="mt-3 border-t border-line pt-4">
        <label className="block text-sm font-semibold">¿Buscas otro?
          <span className="mt-2 flex gap-2"><input value={other} onChange={(e) => setOther(e.target.value)} maxLength={80} placeholder="Escribe la marca y el modelo" className="input font-normal" /><button disabled={!other.trim()} className="btn-ghost shrink-0">Agregar</button></span>
        </label>
      </form>
      {current?.part && <button onClick={() => onChoose(null)} className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink"><Trash2 size={16} />Quitar {lower(type)}</button>}
    </Sheet>
  )
}

function Summary({ draft, build, all, total, warnings, onQuantity, onClose }: { draft: Draft; build?: Build; all: Part[]; total: Total; warnings: string[]; onQuantity: (n: number) => void; onClose: () => void }) {
  const lines = [
    ...TYPES.flatMap((t) => {
      const s = draft.slots[t]
      if (!s) return []
      const amount = amountOf(s.part, s.includedId, all)
      const name = s.part ? [s.part.name, s.part.detail].filter(Boolean).join(', ') : 'No lleva'
      return [{ label: PARTS[t], name, price: s.part && s.part.id === s.includedId ? 'Incluido' : amount === null ? PENDING : s.includedId ? change(amount) : money(amount) }]
    }),
    ...draft.extras.map((e) => ({ label: 'Extra', name: `${e.quantity > 1 ? `${e.quantity} × ` : ''}${e.part.name}`, price: e.part.price === null ? PENDING : money(e.part.price * e.quantity) })),
  ]
  const months = build?.warrantyMonths ?? 36
  const hardware = months % 12 ? `${months} meses` : months === 12 ? '1 año' : `${months / 12} años`
  const message = [
    `Hola ${STORE.name}, armé esta PC en su página:`,
    ...(build ? [`*Equipo base:* ${build.name} (${money(build.price)})`] : []),
    ...lines.map((l) => `• ${l.label}: ${l.name}${l.price === 'Incluido' ? '' : ` (${l.price})`}`),
    `*Cantidad:* ${draft.quantity}`,
    `*Total:* ${totalText(total)}${total.pending && total.known ? ' + precios por confirmar' : ''}`,
    '¿Me confirman precio y disponibilidad?',
  ].join('\n')
  return (
    <Sheet title="Tu PC" onClose={onClose} footer={
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[13px] text-ink-soft">{draft.quantity > 1 ? `Total por ${draft.quantity} equipos` : 'Total'}</p><p className="font-display text-3xl leading-tight font-bold">{totalText(total)}</p>{total.pending > 0 && <p className="text-xs text-ink-soft">{total.known && '+ '}{total.pending} {total.pending === 1 ? 'precio' : 'precios'} por confirmar</p>}</div>
          <Counter value={draft.quantity} min={1} onChange={onQuantity} />
        </div>
        <a href={whatsappLink(message)} target="_blank" rel="noreferrer" className="btn-brand w-full py-4 text-base"><MessageCircle size={18} />Pedir por WhatsApp</a>
      </div>
    }>
      {build && <p className="mb-2 flex justify-between gap-3 rounded-2xl bg-sky/40 p-3 text-sm font-semibold"><span>Equipo base: {build.name}</span><span className="whitespace-nowrap">{money(build.price)}</span></p>}
      {warnings.map((w) => <p key={w} className="mb-2 flex items-center gap-3 rounded-2xl bg-ink p-3 text-sm text-white"><TriangleAlert size={18} className="shrink-0 text-accent" />{w}</p>)}
      <dl className="divide-y divide-line text-sm">
        {lines.map((l, i) => <div key={i} className="flex items-baseline justify-between gap-3 py-2.5"><div className="min-w-0"><dt className="text-xs text-ink-soft">{l.label}</dt><dd className="font-semibold">{l.name}</dd></div><span className={cx('shrink-0', l.price === 'Incluido' || l.price === PENDING ? 'text-ink-soft' : 'font-bold')}>{l.price}</span></div>)}
      </dl>
      <p className="mt-3 flex gap-2 rounded-2xl bg-paper p-3 text-[13px] text-ink-soft"><ShieldCheck size={18} className="shrink-0 text-brand" /><span>Garantía de {hardware} en hardware y 1 año en software. Precios sujetos a disponibilidad.</span></p>
    </Sheet>
  )
}
