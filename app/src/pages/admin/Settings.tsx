import { useState, type ReactNode } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CheckCircle2, Eraser, ImagePlus, X } from 'lucide-react'
import { Logo } from '../../components/Brand'
import { removeBackground } from '../../lib/removeBg'
import { api, assetUrl } from '../../lib/api'
import { cacheSettings, type StoreSettings } from '../../config/store'
import { uploadImage } from '../../services/admin'
import { useAdmin } from '../../store/admin'
import { cx } from '../../lib/format'

export default function SettingsPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => api<StoreSettings>('/api/settings') })
  if (error) return <p className="rounded-2xl bg-hot/10 p-4 font-semibold text-hot">{error.message}</p>
  if (isLoading || !data) return <div className="h-96 animate-pulse rounded-3xl bg-white" />
  return <SettingsForm initial={data} />
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const isAdmin = useAdmin((s) => s.user?.role === 'ADMIN')
  const [s, setS] = useState<StoreSettings>(initial)
  const [uploading, setUploading] = useState(false)
  const save = useMutation({
    mutationFn: (body: StoreSettings) => api<StoreSettings>('/api/admin/settings', { method: 'PUT', json: body }),
    onSuccess: (saved) => { cacheSettings(saved); setS(saved) },
  })

  /** Actualiza un campo anidado: set(['payments','qr','enabled'], true) */
  const set = (path: string[], value: unknown) =>
    setS((prev) => {
      const next = structuredClone(prev) as unknown as Record<string, unknown>
      let o = next
      for (const k of path.slice(0, -1)) o = o[k] as Record<string, unknown>
      o[path.at(-1)!] = value
      save.reset()
      return next as unknown as StoreSettings
    })
  const text = (path: string[]) => ({
    value: String(path.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], s) ?? ''),
    onChange: (e: { target: { value: string } }) => set(path, e.target.value),
  })
  const num = (path: string[]) => ({
    type: 'number' as const,
    value: Number(path.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], s)),
    onChange: (e: { target: { value: string } }) => set(path, Number(e.target.value)),
  })

  const uploadQr = async (file?: File) => {
    if (!file) return
    setUploading(true)
    try { set(['payments', 'qr', 'imageUrl'], (await uploadImage(file, { exact: true })).url) } catch (e) { alert((e as Error).message) } finally { setUploading(false) }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate({ ...s, announcements: s.announcements.map((a) => a.trim()).filter(Boolean) }) }} className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">Configuración</h1>
        <p className="text-sm text-ink-soft">Datos de tu empresa y de cobro. Se muestran en la tienda: pie de página, botón de WhatsApp, checkout y seguimiento de pedidos.</p>
        {!isAdmin && <p className="mt-2 rounded-2xl bg-sun/20 p-3 text-sm font-semibold">Solo un administrador puede guardar cambios.</p>}
      </div>

      <LogoCard s={s} set={set} />

      <Card title="Datos de la empresa">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nombre de la tienda"><input required {...text(['name'])} className="input" /></Field>
          <Field label="Eslogan"><input {...text(['tagline'])} className="input" /></Field>
          <Field label="WhatsApp de ventas" hint="Con código de país, sin + ni espacios. Ej.: 59171234567">
            <div className="flex gap-2">
              <input required inputMode="numeric" {...text(['whatsapp'])} onChange={(e) => set(['whatsapp'], e.target.value.replace(/\D/g, ''))} className="input" />
              <a href={whatsappLinkFor(s.whatsapp)} target="_blank" rel="noreferrer" className="chip shrink-0">Probar</a>
            </div>
          </Field>
          <Field label="Teléfono visible (opcional)" hint="Si lo dejas vacío, se muestra el número de WhatsApp"><input {...text(['phone'])} className="input" /></Field>
          <Field label="Dirección" hint="Calle, número, referencia"><input required {...text(['address'])} className="input" /></Field>
          <Field label="Ciudad"><input required {...text(['city'])} className="input" /></Field>
          <Field label="Horario de atención"><input {...text(['hours'])} placeholder="Lun a Vie 9:00–19:00 · Sáb 9:00–13:00" className="input" /></Field>
          <Field label="Correo (opcional)"><input type="email" {...text(['email'])} className="input" /></Field>
          <Field label="Enlace de Google Maps (opcional)" hint="En Google Maps: Compartir → Copiar vínculo" className="sm:col-span-2"><input {...text(['mapsUrl'])} placeholder="https://maps.app.goo.gl/…" className="input" /></Field>
        </div>
      </Card>

      <Card title="Redes sociales" hint="Déjalas vacías si no las usas; solo se muestran las que completes.">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Facebook"><input {...text(['social', 'facebook'])} placeholder="https://facebook.com/…" className="input" /></Field>
          <Field label="Instagram"><input {...text(['social', 'instagram'])} placeholder="https://instagram.com/…" className="input" /></Field>
          <Field label="TikTok"><input {...text(['social', 'tiktok'])} placeholder="https://tiktok.com/@…" className="input" /></Field>
        </div>
      </Card>

      <Card title="Métodos de pago" hint="Activa los que aceptas. El cliente verá estos datos al confirmar su pedido.">
        <div className="space-y-4">
          <PayBlock title="Pago con QR" enabled={s.payments.qr.enabled} onToggle={(v) => set(['payments', 'qr', 'enabled'], v)}>
            <div className="flex flex-wrap items-start gap-4">
              {s.payments.qr.imageUrl ? (
                <div className="relative size-32 overflow-hidden rounded-2xl border border-line bg-white">
                  <img src={assetUrl(s.payments.qr.imageUrl)} alt="QR de cobro" className="size-full object-contain p-1" />
                  <button type="button" onClick={() => set(['payments', 'qr', 'imageUrl'], '')} className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-white shadow" aria-label="Quitar QR"><X size={12} /></button>
                </div>
              ) : (
                <label className={cx('grid size-32 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line text-center text-xs text-ink-soft hover:border-brand', uploading && 'animate-pulse')}>
                  <span className="flex flex-col items-center gap-1 p-2"><ImagePlus size={20} />{uploading ? 'Subiendo…' : 'Subir imagen del QR'}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => uploadQr(e.target.files?.[0])} />
                </label>
              )}
              <Field label="Indicaciones" className="min-w-60 flex-1"><textarea rows={3} {...text(['payments', 'qr', 'note'])} className="input" /></Field>
            </div>
            <p className="mt-2 text-xs text-ink-soft">Sube el QR de cobro de tu banco (sin monto fijo). El cliente verá el monto exacto y el código del pedido para la glosa.</p>
          </PayBlock>

          <PayBlock title="Transferencia bancaria" enabled={s.payments.transfer.enabled} onToggle={(v) => set(['payments', 'transfer', 'enabled'], v)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Banco"><input {...text(['payments', 'transfer', 'bank'])} placeholder="Ej.: Banco Unión" className="input" /></Field>
              <Field label="Tipo de cuenta"><input {...text(['payments', 'transfer', 'accountType'])} placeholder="Caja de ahorro / Cuenta corriente" className="input" /></Field>
              <Field label="Número de cuenta"><input {...text(['payments', 'transfer', 'accountNumber'])} className="input" /></Field>
              <Field label="Titular"><input {...text(['payments', 'transfer', 'accountHolder'])} className="input" /></Field>
              <Field label="CI / NIT del titular (opcional)"><input {...text(['payments', 'transfer', 'idNumber'])} className="input" /></Field>
            </div>
          </PayBlock>

          <PayBlock title="Contra entrega" enabled={s.payments.cod.enabled} onToggle={(v) => set(['payments', 'cod', 'enabled'], v)}>
            <Field label="Condiciones" hint="Ej.: zonas de cobertura, si aceptas QR al recibir, etc."><textarea rows={2} {...text(['payments', 'cod', 'note'])} className="input" /></Field>
          </PayBlock>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Envíos">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Envío gratis desde (Bs)"><input min={0} {...num(['freeShippingThreshold'])} className="input" /></Field>
            <Field label="Costo de envío (Bs)"><input min={0} {...num(['shippingCost'])} className="input" /></Field>
          </div>
        </Card>
        <Card title="Garantía y cambios">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Garantía (meses)"><input min={0} {...num(['warrantyMonths'])} className="input" /></Field>
            <Field label="Días para cambios"><input min={0} {...num(['returnDays'])} className="input" /></Field>
          </div>
        </Card>
      </div>

      <Card title="Mensajes y cifras de confianza" hint="Usa cifras reales de tu negocio: los clientes confían más en datos verificables. Lo que dejes vacío o en 0 no se muestra.">
        <Field label="Barra de anuncios (uno por línea, máx. 6)">
          <textarea rows={4} value={s.announcements.join('\n')} onChange={(e) => set(['announcements'], e.target.value.split('\n').slice(0, 6))} className="input" />
        </Field>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <Field label="Clientes"><input {...text(['stats', 'customers'])} placeholder="+12.000" className="input" /></Field>
          <Field label="Calificación (0–5)"><input step="0.1" min={0} max={5} {...num(['stats', 'rating'])} className="input" /></Field>
          <Field label="N.º de reseñas"><input {...text(['stats', 'reviews'])} className="input" /></Field>
          <Field label="Años en el mercado"><input min={0} {...num(['stats', 'yearsInBusiness'])} className="input" /></Field>
        </div>
      </Card>

      {save.error && <p className="rounded-2xl bg-hot/10 p-4 text-sm font-semibold text-hot">{save.error.message}</p>}
      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-[#eaf3fa] py-4">
        <button disabled={!isAdmin || save.isPending} className="btn-brand">{save.isPending ? 'Guardando…' : 'Guardar configuración'}</button>
        {save.isSuccess && <span className="flex items-center gap-1 text-sm font-semibold text-mint"><CheckCircle2 size={16} />Guardado. La tienda ya muestra los nuevos datos.</span>}
      </div>
    </form>
  )
}

const whatsappLinkFor = (n: string) => `https://wa.me/${n}?text=${encodeURIComponent('Prueba desde el panel')}`

function PayBlock({ title, enabled, onToggle, children }: { title: string; enabled: boolean; onToggle: (v: boolean) => void; children: ReactNode }) {
  return (
    <div className={cx('rounded-2xl border p-4 transition', enabled ? 'border-brand/30 bg-brand-soft/30' : 'border-line')}>
      <label className="flex cursor-pointer items-center justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="flex items-center gap-2 text-sm text-ink-soft">
          {enabled ? 'Activo' : 'Inactivo'}
          <input type="checkbox" checked={enabled} onChange={(e) => onToggle(e.target.checked)} className="peer sr-only" />
          <span className={cx('relative h-6 w-11 rounded-full transition', enabled ? 'bg-mint' : 'bg-line')}>
            <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', enabled ? 'left-[22px]' : 'left-0.5')} />
          </span>
        </span>
      </label>
      {enabled && <div className="mt-4">{children}</div>}
    </div>
  )
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {hint && <p className="mb-3 text-xs text-ink-soft">{hint}</p>}
      <div className={hint ? '' : 'mt-3'}>{children}</div>
    </section>
  )
}

function Field({ label, hint, className, children }: { label: string; hint?: string; className?: string; children: ReactNode }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  )
}

/** Logo: subir imagen (con opción de quitarle el fondo), tamaño, nombre al lado y fondo del ícono NT */
function LogoCard({ s, set }: { s: StoreSettings; set: (path: string[], value: unknown) => void }) {
  const [busy, setBusy] = useState('')
  const [removeBg, setRemoveBg] = useState(true)
  const [err, setErr] = useState('')
  const logo = s.logo

  const upload = async (file: File, strip: boolean) => {
    setErr('')
    setBusy(strip ? 'Quitando el fondo…' : 'Subiendo…')
    try {
      const final = strip ? await removeBackground(file) : file
      setBusy('Subiendo…')
      set(['logo', 'imageUrl'], (await uploadImage(final, { exact: true })).url)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy('')
    }
  }
  const stripCurrent = async () => {
    const blob = await fetch(assetUrl(logo.imageUrl)).then((r) => r.blob())
    await upload(new File([blob], 'logo'), true)
  }

  return (
    <Card title="Logo de la tienda" hint="Se muestra en el encabezado, el menú, el pie de página y el panel. Recomendado: PNG con fondo transparente, o JPG/PNG sobre fondo liso (se puede quitar el fondo aquí).">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid min-h-28 place-items-center rounded-2xl border border-line bg-paper p-4"><Logo logo={logo} name={s.name} maxHeight={80} /></div>
        <div className="grid min-h-28 place-items-center rounded-2xl bg-ink p-4"><Logo logo={logo} name={s.name} maxHeight={80} dark /></div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className={cx('btn-primary cursor-pointer', busy && 'pointer-events-none opacity-60')}>
          <ImagePlus size={16} />{busy || (logo.imageUrl ? 'Cambiar logo' : 'Subir mi logo')}
          <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) upload(file, removeBg) }} />
        </label>
        {logo.imageUrl && (
          <>
            <button type="button" disabled={!!busy} onClick={stripCurrent} className="btn-ghost"><Eraser size={16} />Quitar fondo al logo actual</button>
            <button type="button" disabled={!!busy} onClick={() => set(['logo', 'imageUrl'], '')} className="btn-ghost">Usar logo NT predeterminado</button>
          </>
        )}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} className="size-4 accent-brand" />Quitar el fondo automáticamente al subir (ideal para logos sobre fondo blanco o liso)</label>
      {err && <p className="mt-2 text-sm font-semibold text-hot">{err}</p>}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label={`Tamaño del logo: ${logo.height} px`} hint="En el celular se ajusta para que entre en el encabezado.">
          <input type="range" min={28} max={80} step={2} value={logo.height} onChange={(e) => set(['logo', 'height'], Number(e.target.value))} className="w-full accent-brand" />
        </Field>
        <div className="space-y-2 pt-1 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={logo.showName} onChange={(e) => set(['logo', 'showName'], e.target.checked)} className="size-4 accent-brand" />Mostrar el nombre de la tienda junto al logo</label>
          {!logo.imageUrl && (
            <label className="flex items-center gap-2"><input type="checkbox" checked={logo.markBackground} onChange={(e) => set(['logo', 'markBackground'], e.target.checked)} className="size-4 accent-brand" />Fondo del ícono NT (cuadro con degradado)</label>
          )}
        </div>
      </div>
    </Card>
  )
}
