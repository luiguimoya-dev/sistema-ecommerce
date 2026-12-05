import { useState, type ReactNode } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Info, RefreshCw, ShieldCheck } from 'lucide-react'
import { api } from '../../lib/api'
import { cx, money } from '../../lib/format'
import { rateText, salePrice, usePricing, type PricingSettings, type PricingStatus } from '../../services/admin'
import { useAdmin } from '../../store/admin'

/** Tipo de cambio del dólar y ganancia: privado, solo para el panel */
export default function PricingPage() {
  const { data, error, isLoading } = usePricing()
  if (error) return <p className="rounded-2xl bg-hot/10 p-4 font-semibold text-hot">{error.message}</p>
  if (isLoading || !data) return <div className="h-96 animate-pulse rounded-3xl bg-white" />
  return <PricingForm key={JSON.stringify(data.settings)} status={data} />
}

const REASON = {
  min: 'Se usa tu tipo de cambio mínimo: el dólar está más bajo o no se pudo consultar. Así nunca vendes por debajo de lo que pagaste.',
  auto: 'Se usa el dólar paralelo del día (se revisa cada hora).',
  manual: 'Se usa el tipo de cambio que escribiste a mano.',
}

function PricingForm({ status }: { status: PricingStatus }) {
  const isAdmin = useAdmin((s) => s.user?.role === 'ADMIN')
  const qc = useQueryClient()
  const [s, setS] = useState<PricingSettings>(status.settings)
  const [done, setDone] = useState('')
  const set = <K extends keyof PricingSettings>(k: K, v: PricingSettings[K]) => { setDone(''); setS((x) => ({ ...x, [k]: v })) }
  const after = (r: PricingStatus & { changed: number }) => {
    qc.setQueryData(['admin', 'pricing'], r)
    for (const k of [['admin'], ['products'], ['products-infinite'], ['product'], ['bundles']]) void qc.invalidateQueries({ queryKey: k })
    setDone(r.changed ? `Listo. Se actualizaron ${r.changed} ${r.changed === 1 ? 'precio' : 'precios'}.` : 'Listo. Ningún precio necesitaba cambiar.')
  }
  const save = useMutation({ mutationFn: () => api<PricingStatus & { changed: number }>('/api/admin/pricing', { method: 'PUT', json: s }), onSuccess: after })
  const refresh = useMutation({ mutationFn: () => api<PricingStatus & { changed: number }>('/api/admin/pricing/refresh', { method: 'POST' }), onSuccess: after })

  // Vista previa con lo que está escrito (antes de guardar)
  const base = s.mode === 'manual' ? s.manualRate : status.market?.rate ?? s.minRate
  const rate = Math.max(base || 0, s.minRate || 0)
  const reason = rate > base || (s.mode === 'auto' && !status.market) ? 'min' : s.mode
  const dirty = JSON.stringify(s) !== JSON.stringify(status.settings)
  const valid = s.minRate >= 1 && s.manualRate >= 1 && s.defaultMarginPct >= 0
  const [cost, setCost] = useState(500)
  const [margin, setMargin] = useState<number | ''>('')
  const m = margin === '' ? s.defaultMarginPct : margin
  const exact = cost * rate * (1 + m / 100)

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">Precios y dólar</h1>
        <p className="text-sm text-ink-soft">Solo el personal ve esta página. Los clientes ven únicamente el precio final en bolivianos.</p>
      </div>

      {/* Tipo de cambio en uso */}
      <section className="grid gap-4 rounded-3xl bg-ink p-6 text-white sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <p className="text-sm text-white/70">Tipo de cambio que usan los precios{dirty ? ' (al guardar)' : ''}</p>
          <p className="font-display text-5xl font-extrabold tabular-nums">Bs {rateText(rate)}</p>
          <p className="mt-2 flex max-w-xl gap-2 text-sm text-white/80"><Info size={16} className="mt-0.5 shrink-0 text-accent" />{REASON[reason]}</p>
        </div>
        <div className="rounded-2xl bg-white/10 p-4 text-sm">
          <p className="text-white/70">Dólar paralelo hoy</p>
          <p className="text-2xl font-bold tabular-nums">{status.market ? `Bs ${rateText(status.market.rate)}` : 'Sin dato'}</p>
          {status.market && <p className="text-xs text-white/60">{status.market.source} · {new Date(status.market.at).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' })}</p>}
          {isAdmin && (
            <button onClick={() => refresh.mutate()} disabled={refresh.isPending} className="mt-3 flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold hover:bg-white/25 disabled:opacity-50">
              <RefreshCw size={14} className={cx(refresh.isPending && 'animate-spin')} />{refresh.isPending ? 'Consultando…' : 'Consultar ahora'}
            </button>
          )}
        </div>
      </section>
      {refresh.error && <p role="alert" className="rounded-2xl bg-hot/10 p-3 text-sm font-semibold text-hot">{refresh.error.message}</p>}

      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="space-y-5">
        <Card title="¿Qué tipo de cambio usar?">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
            {([['auto', 'Automático', 'El dólar paralelo del día, revisado cada hora.'], ['manual', 'Manual', 'Uno fijo que tú decides, para todos los productos.']] as const).map(([v, t, d]) => (
              <button key={v} type="button" role="radio" aria-checked={s.mode === v} disabled={!isAdmin} onClick={() => set('mode', v)}
                className={cx('rounded-2xl border-2 p-4 text-left transition', s.mode === v ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand/40')}>
                <span className="block font-bold">{t}</span><span className="text-sm text-ink-soft">{d}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {s.mode === 'manual' && <Num label="Tipo de cambio manual (Bs por 1 USD)" value={s.manualRate} step={0.01} onChange={(v) => set('manualRate', v)} disabled={!isAdmin} />}
            <Num label="Tipo de cambio mínimo" hint="Nunca se usa uno menor (el de tu compra)" value={s.minRate} step={0.01} onChange={(v) => set('minRate', v)} disabled={!isAdmin} />
            <Num label="Ganancia por defecto (%)" hint="Para productos sin ganancia propia" value={s.defaultMarginPct} step={0.5} onChange={(v) => set('defaultMarginPct', v)} disabled={!isAdmin} />
          </div>
        </Card>

        <Card title="Calculadora">
          <div className="grid gap-3 sm:grid-cols-3">
            <Num label="Costo (USD)" value={cost} step={0.01} onChange={setCost} />
            <label className="block"><span className="mb-1 block text-sm font-medium">Ganancia (%)</span>
              <input type="number" min={0} step={0.5} value={margin} placeholder={`${s.defaultMarginPct} (por defecto)`} onChange={(e) => setMargin(e.target.value === '' ? '' : Number(e.target.value))} className="input" /></label>
            <div className="rounded-2xl bg-brand-soft p-3">
              <p className="text-xs text-ink-soft">Precio de venta</p>
              <p className="font-display text-2xl font-extrabold text-brand-dark">{money(salePrice(cost || 0, m, rate))}</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            {cost || 0} USD × {rateText(rate)} = Bs {((cost || 0) * rate).toLocaleString('es-BO', { maximumFractionDigits: 2 })}; + {m} % de ganancia = Bs {(exact || 0).toLocaleString('es-BO', { maximumFractionDigits: 2 })}; se redondea hacia arriba a {money(salePrice(cost || 0, m, rate))} (siempre termina en 00 o 50).
          </p>
        </Card>

        {status.history.length > 1 && (
          <Card title="Dólar paralelo, últimos días">
            <div className="flex flex-wrap gap-2">
              {[...status.history].reverse().slice(0, 14).map((h) => (
                <span key={h.date} className="rounded-xl bg-paper px-3 py-2 text-sm"><span className="block text-xs text-ink-soft">{h.date.slice(8)}/{h.date.slice(5, 7)}</span><b className="tabular-nums">{rateText(h.rate)}</b></span>
              ))}
            </div>
          </Card>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && <button disabled={!valid || save.isPending} className="btn-brand disabled:opacity-50">{save.isPending ? 'Guardando…' : 'Guardar y actualizar precios'}</button>}
          {!isAdmin && <p className="text-sm text-ink-soft">Solo el administrador puede cambiar estos datos.</p>}
          {done && <p className="flex items-center gap-1.5 text-sm font-semibold text-mint"><CheckCircle2 size={16} />{done}</p>}
          {save.error && <p className="text-sm font-semibold text-hot">{save.error.message}</p>}
        </div>
        <p className="flex gap-2 text-sm text-ink-soft"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" />
          {status.withCost} {status.withCost === 1 ? 'producto tiene' : 'productos tienen'} costo en dólares y se actualizan solos. Los demás conservan el precio que escribiste en bolivianos.</p>
      </form>
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className="rounded-3xl bg-white p-6"><h2 className="mb-3 font-display text-lg font-bold">{title}</h2>{children}</section>
}
function Num({ label, hint, value, step, onChange, disabled }: { label: string; hint?: string; value: number; step: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input type="number" min={0} step={step} required value={Number.isNaN(value) ? '' : value} disabled={disabled} onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))} className="input tabular-nums" />
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  )
}
