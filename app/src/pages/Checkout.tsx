import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Lock, QrCode, Landmark, HandCoins, MessageCircle, Tag } from 'lucide-react'
import { enabledPayments, PAYMENT_METHODS, STORE, type PaymentMethod } from '../config/store'
import { cartTotals, useCart } from '../store/shop'
import { useCartQuote, usePlaceOrder, useProductsByIds } from '../services/catalog'
import { cx, deliveryEstimate, money, whatsappLink } from '../lib/format'
import { ProductImage } from '../components/ProductCard'
import { PaymentInstructions } from '../components/PaymentInstructions'
import { Guarantees } from '../components/ui'

const PAYMENT_ICONS = { qr: QrCode, transfer: Landmark, cod: HandCoins }

export default function Checkout() {
  const { items, clear } = useCart()
  const qc = useQueryClient()
  const [delivery, setDelivery] = useState<'ship' | 'pickup'>('ship')
  const payments = enabledPayments()
  const [payment, setPayment] = useState<PaymentMethod>(payments[0] ?? 'qr')
  const [order, setOrder] = useState<{ code: string; total: number; method: PaymentMethod } | null>(null)
  const { data: products = [] } = useProductsByIds(items.map((i) => i.productId))

  const lineItems = items.map((i) => ({ productId: i.productId, quantity: i.quantity, selections: i.selections }))
  const quote = useCartQuote({ items: lineItems, delivery })
  const placeOrder = usePlaceOrder()
  const local = cartTotals(items)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    placeOrder.mutate(
      {
        items: lineItems,
        delivery,
        paymentMethod: payment,
        customer: { name: f.name, phone: f.phone, email: f.email ?? '', taxId: f.nit || undefined },
        address: delivery === 'ship' ? { city: f.city, zone: f.zone, address: f.address } : undefined,
        notes: f.notes || undefined,
      },
      {
        onSuccess: (res) => {
          setOrder({ ...res, method: payment })
          clear()
          qc.invalidateQueries({ queryKey: ['products'] }) // el stock cambió
          window.scrollTo({ top: 0 })
        },
      },
    )
  }

  if (order)
    return (
      <div className="container-x max-w-xl py-20 text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}><CheckCircle2 size={72} className="mx-auto text-mint" /></motion.div>
        <h1 className="mt-6 text-4xl font-extrabold">¡Gracias por tu compra!</h1>
        <p className="mt-3 text-ink-soft">
          Tu pedido <b className="text-ink">{order.code}</b> por <b className="text-ink">{money(order.total)}</b> fue registrado.
          {order.method === 'cod' ? ' Te contactaremos para coordinar la entrega.' : ' Para completarlo, realiza el pago:'}
        </p>
        <div className="mt-6"><PaymentInstructions method={order.method} total={order.total} code={order.code} /></div>
        <p className="mt-4 text-sm text-ink-soft">Guarda tu código: con él y tu celular puedes <Link to="/pedido" className="font-semibold text-brand underline">seguir tu pedido</Link>.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {order.method === 'cod' && <a href={whatsappLink(`Hola ${STORE.name}, acabo de hacer el pedido ${order.code}`)} target="_blank" rel="noreferrer" className="btn-brand"><MessageCircle size={16} />Confirmar por WhatsApp</a>}
          <Link to="/" className="btn-ghost">Volver a la tienda</Link>
        </div>
      </div>
    )

  if (items.length === 0)
    return (
      <div className="container-x py-20 text-center">
        <h1 className="text-3xl font-bold">Tu carrito está vacío</h1>
        <Link to="/catalogo" className="btn-primary mt-6">Explorar productos</Link>
      </div>
    )

  const q = quote.data
  return (
    <div className="container-x py-10">
      <h1 className="mb-2 text-4xl font-extrabold">Finalizar compra</h1>
      <p className="mb-8 flex items-center gap-2 text-sm text-ink-soft"><Lock size={14} />Tus datos están protegidos y cifrados</p>
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <fieldset className="rounded-3xl bg-white p-6">
            <legend className="sr-only">Contacto</legend>
            <p className="mb-4 font-display text-xl font-bold">1. Tus datos</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required minLength={3} name="name" placeholder="Nombre completo" className="input sm:col-span-2" autoComplete="name" />
              <input required minLength={7} name="phone" type="tel" placeholder="Celular / WhatsApp" className="input" autoComplete="tel" />
              <input name="email" type="email" placeholder="Correo (opcional)" className="input" autoComplete="email" />
              <input name="nit" placeholder="CI / NIT (opcional)" className="input sm:col-span-2" />
            </div>
          </fieldset>

          <fieldset className="rounded-3xl bg-white p-6">
            <p className="mb-4 font-display text-xl font-bold">2. Entrega</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {([['ship', 'Envío a domicilio', `${STORE.shippingCost ? money(STORE.shippingCost) : 'Costo por coordinar'} · llega ${deliveryEstimate()}`], ['pickup', 'Retiro en tienda', 'Gratis · listo en 2 horas']] as const).map(([id, label, desc]) => (
                <label key={id} className={cx('cursor-pointer rounded-2xl border-2 p-4 transition', delivery === id ? 'border-ink' : 'border-line')}>
                  <input type="radio" name="delivery" className="sr-only" checked={delivery === id} onChange={() => setDelivery(id)} />
                  <p className="font-semibold">{label}</p><p className="text-xs text-ink-soft">{desc}</p>
                </label>
              ))}
            </div>
            {delivery === 'ship' && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input required name="city" placeholder="Ciudad" className="input" />
                <input required name="zone" placeholder="Zona / barrio" className="input" />
                <input required name="address" placeholder="Dirección y referencias" className="input sm:col-span-2" autoComplete="street-address" />
              </div>
            )}
          </fieldset>

          <fieldset className="rounded-3xl bg-white p-6">
            <p className="mb-4 font-display text-xl font-bold">3. Método de pago</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {payments.map((id) => {
                const Icon = PAYMENT_ICONS[id]
                const desc = id === 'cod' && STORE.payments.cod.note ? STORE.payments.cod.note : PAYMENT_METHODS[id].desc
                return (
                  <label key={id} className={cx('flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition', payment === id ? 'border-ink' : 'border-line')}>
                    <input type="radio" name="payment" className="sr-only" checked={payment === id} onChange={() => setPayment(id)} />
                    <Icon className="shrink-0 text-brand" />
                    <div><p className="font-semibold">{PAYMENT_METHODS[id].label}</p><p className="text-xs text-ink-soft">{desc}</p></div>
                  </label>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-ink-soft">Al confirmar te mostramos {payment === 'cod' ? 'cómo coordinamos la entrega' : 'los datos para pagar'}. No cobramos nada hasta que confirmes.</p>
            <textarea name="notes" rows={2} maxLength={500} placeholder="Notas para tu pedido (opcional)" className="input mt-4" />
          </fieldset>
        </div>

        <aside className="h-fit space-y-4 rounded-3xl bg-white p-6 lg:sticky lg:top-24">
          <p className="font-display text-xl font-bold">Resumen</p>
          <ul className="space-y-3">
            {items.map((i, idx) => {
              const p = products.find((x) => x.id === i.productId)
              const serverLine = q?.lines[idx] // el servidor devuelve las líneas en el mismo orden
              return (
                <li key={i.key} className="flex items-center gap-3">
                  <div className="relative w-14 shrink-0 overflow-hidden rounded-xl">
                    {p ? <ProductImage product={p} /> : <div className="aspect-square bg-line" />}
                    <span className="absolute top-0 right-0 grid size-5 place-items-center rounded-bl-lg bg-ink text-[10px] font-bold text-white">{i.quantity}</span>
                  </div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{i.name}</p><p className="truncate text-xs text-ink-soft">{Object.values(i.selections).join(' · ')}</p></div>
                  <span className="text-sm font-semibold">{money((serverLine?.unitPrice ?? i.price) * i.quantity)}</span>
                </li>
              )
            })}
          </ul>

          {quote.error ? (
            <p className="rounded-2xl bg-hot/10 p-3 text-sm font-semibold text-hot">{quote.error.message}</p>
          ) : (
            <dl className={cx('space-y-2 border-t border-line pt-4 text-sm transition', quote.isFetching && 'opacity-60')}>
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(q?.subtotal ?? local.subtotal)}</dd></div>
              {q?.bundles.map((b) => (
                <div key={b.name} className="flex justify-between font-semibold text-mint"><dt className="flex items-center gap-1"><Tag size={14} />Combo {b.name}</dt><dd>-{money(b.amount)}</dd></div>
              ))}
              <div className="flex justify-between"><dt>Envío</dt><dd className={cx(q?.shipping === 0 && delivery === 'pickup' && 'font-semibold text-mint')}>{!q ? '…' : q.shipping === 0 ? (delivery === 'pickup' ? 'Gratis' : 'Por coordinar') : money(q.shipping)}</dd></div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-bold"><dt>Total</dt><dd>{q ? money(q.total) : '…'}</dd></div>
            </dl>
          )}

          {placeOrder.error && <p className="rounded-2xl bg-hot/10 p-3 text-sm font-semibold text-hot">{placeOrder.error.message}</p>}
          <button disabled={placeOrder.isPending || !!quote.error || !q} className="btn-brand w-full py-4 text-base">
            <Lock size={16} />{placeOrder.isPending ? 'Procesando…' : 'Confirmar pedido'}
          </button>
          <Guarantees />
        </aside>
      </form>
    </div>
  )
}
