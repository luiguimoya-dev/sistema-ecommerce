import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import qrcode from 'qrcode-generator'
import { Copy, Download, KeyRound, Smartphone, Upload, UserPlus, X } from 'lucide-react'
import { API_URL } from '../../lib/api'
import { cx } from '../../lib/format'
import { useAppRelease, useCotizador, useSellers, type Seller } from '../../services/cotizador'
import { useAdmin } from '../../store/admin'

/** Vendedores que usan la app del cotizador, y el instalador */
export default function AppSellers() {
  const isAdmin = useAdmin((s) => s.user?.role === 'ADMIN')
  const { data: sellers, error } = useSellers()
  const save = useCotizador('sellers')
  const [form, setForm] = useState<Seller | 'new' | null>(null)
  const toggle = (s: Seller) => {
    if (s.active && !confirm(`¿Quitarle el acceso a ${s.name}? Saldrá de la app en todos sus equipos. Sus cotizaciones se conservan.`)) return
    save.mutate({ path: `sellers/${s.id}`, method: 'PATCH', json: { active: !s.active } })
  }
  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold">App y vendedores</h1>
        <p className="text-sm text-ink-soft">Cada vendedor entra a la app del cotizador con su propio usuario. No puede entrar a este panel.</p>
      </div>
      <Installer isAdmin={isAdmin} />

      <section className="rounded-3xl bg-white p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Vendedores</h2>
          {isAdmin && <button onClick={() => setForm('new')} className="btn-brand"><UserPlus size={18} />Agregar vendedor</button>}
        </div>
        {(error || save.error) && <p role="alert" className="mb-3 text-sm font-semibold text-hot">{(error ?? save.error)!.message}</p>}
        {!sellers && !error && <div className="h-24 animate-pulse rounded-2xl bg-paper" />}
        {sellers?.length === 0 && <p className="py-6 text-center text-sm text-ink-soft">Todavía no hay vendedores. Tú puedes entrar a la app con tu mismo usuario del panel.</p>}
        <ul className="divide-y divide-line">
          {sellers?.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
              <div className="min-w-0 grow basis-60">
                <p className={cx('font-semibold', !s.active && 'text-ink-soft')}>{s.name}{!s.active && ' (sin acceso)'}</p>
                <p className="text-xs text-ink-soft">{s.role === 'VENDEDOR' ? `@${s.username}` : 'Usuario del panel'} · {s.quotes} {s.quotes === 1 ? 'cotización' : 'cotizaciones'} · {s.lastSeenAt ? `Conectado ${new Date(s.lastSeenAt).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' })}` : 'Aún no entró a la app'}</p>
              </div>
              {isAdmin && s.role === 'VENDEDOR' && (
                <div className="flex gap-2">
                  <button onClick={() => setForm(s)} className="chip"><KeyRound size={14} />Contraseña</button>
                  <button onClick={() => toggle(s)} disabled={save.isPending} className="chip">{s.active ? 'Quitar acceso' : 'Dar acceso'}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {!isAdmin && <p className="mt-3 text-sm text-ink-soft">Solo el administrador puede agregar vendedores.</p>}
      </section>
      {form && <SellerForm seller={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
    </div>
  )
}

function SellerForm({ seller, onClose }: { seller?: Seller; onClose: () => void }) {
  const save = useCotizador('sellers')
  const [error, setError] = useState('')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('password') !== f.get('repeat')) return setError('Las contraseñas no son iguales')
    setError('')
    const json = { name: f.get('name'), password: f.get('password'), ...(!seller && { username: f.get('username') }) }
    save.mutate(seller ? { path: `sellers/${seller.id}`, method: 'PATCH', json } : { path: 'sellers', method: 'POST', json }, { onSuccess: onClose })
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-sm space-y-4 overflow-y-auto rounded-3xl bg-white p-6">
        <div className="flex items-center justify-between"><p className="font-display text-xl font-bold">{seller ? `Contraseña de ${seller.name}` : 'Agregar vendedor'}</p><button type="button" onClick={onClose} aria-label="Cerrar"><X /></button></div>
        <label className="block text-sm font-medium">Nombre (sale en las cotizaciones)<input name="name" required minLength={2} maxLength={80} defaultValue={seller?.name} autoComplete="off" className="input mt-1" /></label>
        {!seller && <label className="block text-sm font-medium">Usuario<input name="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9._\-]{3,30}" title="De 3 a 30 caracteres: letras, números, punto o guion, sin espacios" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="por ejemplo: maria" className="input mt-1" /></label>}
        <label className="block text-sm font-medium">Contraseña nueva (10 letras o más)<input name="password" type="password" required minLength={10} maxLength={100} autoComplete="new-password" className="input mt-1" /></label>
        <label className="block text-sm font-medium">Repite la contraseña<input name="repeat" type="password" required autoComplete="new-password" className="input mt-1" /></label>
        {seller && <p className="text-xs text-ink-soft">Tendrá que volver a entrar en todos sus equipos.</p>}
        {(error || save.error) && <p role="alert" className="text-sm font-semibold text-hot">{error || save.error!.message}</p>}
        <button disabled={save.isPending} className="btn-brand w-full">{save.isPending ? 'Guardando…' : 'Guardar'}</button>
      </form>
    </div>
  )
}

function Installer({ isAdmin }: { isAdmin: boolean }) {
  const { data, error } = useAppRelease()
  const upload = useCotizador('app')
  const [file, setFile] = useState<File | null>(null)
  const [version, setVersion] = useState('')
  const [copied, setCopied] = useState(false)
  const r = data?.release
  const link = r ? `${API_URL || location.origin}/api/app/descargar/${r.token}` : ''
  const qr = useMemo(() => {
    if (!link) return ''
    const q = qrcode(0, 'M')
    q.addData(link)
    q.make()
    return q.createDataURL(6, 0)
  }, [link])
  const choose = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null
    setFile(f)
    setVersion(/(\d+\.\d+\.\d+)/.exec(f?.name ?? '')?.[1] ?? '')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    upload.mutate({ path: `app?version=${encodeURIComponent(version)}`, method: 'POST', body }, { onSuccess: () => setFile(null) })
  }
  return (
    <section className="rounded-3xl bg-ink p-5 text-white sm:p-6">
      <div className="flex flex-wrap items-center gap-6">
        <div className="min-w-0 flex-1 basis-72">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold"><Smartphone size={20} className="text-accent" />Instalar la app en Android</h2>
          {error && <p className="mt-2 text-sm">{error.message}</p>}
          {r ? (
            <>
              <p className="mt-1 text-sm text-white/80">Versión {r.version} · {Math.round(r.size / 1048576)} MB · {new Date(r.at).toLocaleDateString('es-BO')}</p>
              <ol className="mt-3 list-inside list-decimal space-y-1 text-sm text-white/90">
                <li>Escanea el código con el celular o la tablet Android.</li>
                <li>Abre el archivo descargado y acepta instalar.</li>
                <li>Entra con el usuario del vendedor.</li>
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                <button onClick={() => void navigator.clipboard.writeText(link).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })} className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-ink"><Copy size={16} />{copied ? 'Copiado' : 'Copiar enlace'}</button>
                <a href={link} className="flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25"><Download size={16} />Descargar</a>
              </div>
            </>
          ) : data && <p className="mt-2 text-sm text-white/80">Todavía no subiste el instalador. Elige el archivo «Cotizador-NovaTech» (.apk) y quedará listo para tus vendedores.</p>}
        </div>
        {qr && <img src={qr} alt="Código QR para instalar la app" className="size-40 rounded-2xl bg-white p-3" />}
      </div>
      {isAdmin && (
        <form onSubmit={submit} className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/15 pt-4 text-sm">
          <label className="flex cursor-pointer items-center gap-2 rounded-full bg-white/15 px-4 py-2 font-semibold hover:bg-white/25"><Upload size={16} />{file ? file.name : r ? 'Subir una versión nueva' : 'Elegir archivo'}<input type="file" accept=".apk,application/vnd.android.package-archive" onChange={choose} className="sr-only" /></label>
          {file && <><label className="flex items-center gap-2">Versión<input value={version} onChange={(e) => setVersion(e.target.value)} required pattern="\d+\.\d+\.\d+" title="Con este formato: 1.2.0" className="w-24 rounded-xl bg-white px-3 py-2 text-ink" /></label>
            <button disabled={upload.isPending} className="rounded-full bg-accent px-4 py-2 font-semibold text-ink disabled:opacity-60">{upload.isPending ? 'Subiendo…' : 'Publicar para los vendedores'}</button></>}
          {upload.error && <p role="alert" className="basis-full font-semibold">{upload.error.message}</p>}
        </form>
      )}
    </section>
  )
}
