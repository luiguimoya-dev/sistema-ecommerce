import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { DollarSign, FileText, LayoutDashboard, Package, ShoppingCart, MessageSquareText, Mail, LogOut, Store, KeyRound, X, Settings, BellRing, Bot, ClipboardList, Cpu, Smartphone } from 'lucide-react'
import { Logo } from '../../components/Brand'
import { useAdmin } from '../../store/admin'
import { changePassword, changeUsername, useStats } from '../../services/admin'
import { cx } from '../../lib/format'

const NAV = [
  { to: '/admin', label: 'Panel', icon: LayoutDashboard, end: true },
  { to: '/admin/pedidos', label: 'Pedidos', icon: ShoppingCart },
  { to: '/admin/cotizaciones', label: 'Cotizaciones', icon: ClipboardList },
  { to: '/admin/productos', label: 'Productos', icon: Package },
  { to: '/admin/precios', label: 'Precios y dólar', icon: DollarSign },
  { to: '/admin/precios-pc', label: 'Precios de PC', icon: Cpu },
  { to: '/admin/fichas', label: 'Fichas técnicas', icon: FileText },
  { to: '/admin/resenas', label: 'Reseñas', icon: MessageSquareText },
  { to: '/admin/suscriptores', label: 'Suscriptores', icon: Mail },
  { to: '/admin/techi', label: 'Techi', icon: Bot },
  { to: '/admin/app', label: 'App y vendedores', icon: Smartphone },
  { to: '/admin/configuracion', label: 'Configuración', icon: Settings },
]

export function AdminLayout() {
  const { token, user, logout } = useAdmin()
  const loc = useLocation()
  const [pwd, setPwd] = useState(false)
  const { data: stats } = useStats(!!token)
  if (!token) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />

  const badge = (to: string) => (to === '/admin/pedidos' ? stats?.byStatus.PENDIENTE : to === '/admin/resenas' ? stats?.pendingReviews : undefined)

  return (
    <div className="min-h-screen bg-[#eaf3fa] lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 z-30 flex items-center gap-2 overflow-x-auto border-b border-line bg-ink px-3 py-2 text-white no-scrollbar lg:h-screen lg:flex-col lg:items-stretch lg:gap-1 lg:border-0 lg:p-4">
        <Link to="/admin" className="mr-2 flex shrink-0 items-center gap-2 font-display text-lg font-extrabold lg:mb-6 lg:px-2">
          <Logo dark maxHeight={36} /><span className="hidden font-sans text-xs font-medium text-white/50 sm:inline">admin</span>
        </Link>
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition', isActive ? 'bg-white text-ink' : 'text-white/70 hover:bg-white/10 hover:text-white')}>
            <Icon size={18} /><span>{label}</span>
            {!!badge(to) && <span className="ml-auto rounded-full bg-hot px-1.5 text-[11px] font-bold text-white">{badge(to)}</span>}
          </NavLink>
        ))}
        <div className="flex shrink-0 gap-1 lg:mt-auto lg:flex-col">
          <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/70 hover:bg-white/10"><Store size={18} /><span className="hidden lg:inline">Ver tienda</span></a>
          <button onClick={() => setPwd(true)} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/70 hover:bg-white/10"><KeyRound size={18} /><span className="hidden lg:inline">Mi cuenta</span></button>
          <button onClick={logout} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/70 hover:bg-white/10"><LogOut size={18} /><span className="hidden lg:inline">Salir</span></button>
          <p className="hidden px-3 pt-3 text-xs text-white/40 lg:block">{user?.username ? `@${user.username}` : user?.name} · {user?.role === 'ADMIN' ? 'Administrador' : 'Personal'}</p>
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8"><Outlet /></main>
      <OrderAlert total={stats ? Object.values(stats.byStatus).reduce((n, v) => n + (v ?? 0), 0) : null} />
      {pwd && <PasswordDialog onClose={() => setPwd(false)} />}
    </div>
  )
}

function PasswordDialog({ onClose }: { onClose: () => void }) {
  const { user, setUsername, setToken } = useAdmin()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [userMsg, setUserMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('next') !== f.get('repeat')) return setMsg({ ok: false, text: 'Las contraseñas nuevas no coinciden' })
    try {
      setToken((await changePassword(String(f.get('current')), String(f.get('next')))).token)
      setMsg({ ok: true, text: 'Contraseña actualizada. En tus otros equipos y en la app hay que volver a entrar.' })
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message })
    }
  }
  const submitUser = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    try {
      const res = await changeUsername(String(f.get('current')), String(f.get('username')))
      setUsername(res.username)
      setUserMsg({ ok: true, text: `Listo: ahora entras como "${res.username}"` })
    } catch (err) {
      setUserMsg({ ok: false, text: (err as Error).message })
    }
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-sm space-y-5 overflow-y-auto rounded-3xl bg-white p-6">
        <div className="flex items-center justify-between"><p className="font-display text-xl font-bold">Mi cuenta</p><button type="button" onClick={onClose} aria-label="Cerrar"><X /></button></div>

        <form onSubmit={submitUser} className="space-y-3">
          <p className="text-sm font-semibold">Usuario para entrar al panel</p>
          <input name="username" defaultValue={user?.username ?? ''} required minLength={3} maxLength={30} pattern="[A-Za-z0-9._-]{3,30}" title="De 3 a 30 caracteres: letras, números, punto, guion o guion bajo (sin espacios)" placeholder="Nuevo usuario" className="input" autoComplete="username" autoCapitalize="none" spellCheck={false} />
          <input name="current" type="password" required placeholder="Tu contraseña actual (para confirmar)" className="input" autoComplete="current-password" />
          {userMsg && <p className={cx('text-sm font-semibold', userMsg.ok ? 'text-mint' : 'text-hot')}>{userMsg.text}</p>}
          <button className="btn-ghost w-full">Cambiar usuario</button>
        </form>

        <form onSubmit={submit} className="space-y-3 border-t border-line pt-5">
          <p className="text-sm font-semibold">Cambiar contraseña</p>
          <input name="current" type="password" required placeholder="Contraseña actual" className="input" autoComplete="current-password" />
          <input name="next" type="password" required minLength={10} placeholder="Nueva (mín. 10 caracteres)" className="input" autoComplete="new-password" />
          <input name="repeat" type="password" required placeholder="Repite la nueva" className="input" autoComplete="new-password" />
          {msg && <p className={cx('text-sm font-semibold', msg.ok ? 'text-mint' : 'text-hot')}>{msg.text}</p>}
          <button className="btn-primary w-full">Guardar contraseña</button>
        </form>
      </div>
    </div>
  )
}

export function AdminLogin() {
  const { token, login } = useAdmin()
  const loc = useLocation()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (token) return <Navigate to={(loc.state as { from?: string } | null)?.from ?? '/admin'} replace />

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      await login(String(f.get('usuario')), String(f.get('password')))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-ink p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-8">
        <Logo maxHeight={48} />
        <div><h1 className="text-2xl font-bold">Panel de administración</h1><p className="text-sm text-ink-soft">Ingresa con tu cuenta de personal.</p></div>
        <input name="usuario" type="text" required placeholder="Usuario" className="input" autoComplete="username" autoCapitalize="none" spellCheck={false} />
        <input name="password" type="password" required placeholder="Contraseña" className="input" autoComplete="current-password" />
        {error && <p className="text-sm font-semibold text-hot">{error}</p>}
        <button disabled={busy} className="btn-brand w-full py-3.5">{busy ? 'Ingresando…' : 'Ingresar'}</button>
        <Link to="/" className="block text-center text-sm text-ink-soft hover:text-ink">← Volver a la tienda</Link>
      </form>
    </div>
  )
}

/**
 * Aviso gratuito de pedidos nuevos: sonido, aviso en pantalla, número en el título de la pestaña y
 * notificación del navegador (aunque estés en otra pestaña). No usa correo ni SMS.
 */
function OrderAlert({ total }: { total: number | null }) {
  const prev = useRef<number | null>(null)
  const [fresh, setFresh] = useState(0)
  const [perm, setPerm] = useState(() => (typeof Notification === 'undefined' ? 'denied' : Notification.permission))
  const baseTitle = useRef(document.title)

  useEffect(() => {
    if (total === null) return
    if (prev.current !== null && total > prev.current) {
      const n = total - prev.current
      setFresh((f) => f + n)
      beep()
      if (perm === 'granted') {
        try { new Notification('🛎️ ¡Nuevo pedido!', { body: n === 1 ? 'Entró un pedido nuevo en la tienda.' : `Entraron ${n} pedidos nuevos.`, icon: '/favicon.svg', tag: 'nuevo-pedido' }) } catch { /* sin soporte */ }
      }
    }
    prev.current = total
  }, [total, perm])

  useEffect(() => {
    document.title = fresh ? `(${fresh}) Nuevo pedido · ${baseTitle.current}` : baseTitle.current
  }, [fresh])

  const ask = async () => setPerm(await Notification.requestPermission())

  return (
    <>
      {perm === 'default' && (
        <button onClick={ask} className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lift hover:bg-brand">
          <BellRing size={16} className="text-accent" />Activar avisos de pedidos
        </button>
      )}
      {fresh > 0 && (
        <div role="alert" className="fixed top-4 right-4 z-50 flex items-center gap-3 rounded-2xl bg-ink p-4 pr-3 text-white shadow-lift">
          <span className="grid size-10 place-items-center rounded-full bg-accent text-ink"><BellRing size={20} /></span>
          <div>
            <p className="font-bold">{fresh === 1 ? '¡Nuevo pedido!' : `¡${fresh} pedidos nuevos!`}</p>
            <Link to="/admin/pedidos" onClick={() => setFresh(0)} className="text-sm text-accent underline">Ver pedidos</Link>
          </div>
          <button onClick={() => setFresh(0)} aria-label="Cerrar aviso" className="ml-2 rounded-full p-1 text-white/60 hover:text-white"><X size={16} /></button>
        </div>
      )}
    </>
  )
}

/** Campanita de dos tonos generada por el navegador (sin archivos de audio) */
function beep() {
  try {
    const ctx = new AudioContext()
    ;[880, 1320].forEach((freq, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = freq
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.35)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.18)
      o.stop(ctx.currentTime + i * 0.18 + 0.4)
    })
  } catch { /* el navegador bloqueó el audio */ }
}
