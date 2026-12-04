import { useState } from 'react'
import { Check, Copy, HandCoins, Landmark, MessageCircle, QrCode } from 'lucide-react'
import { PAYMENT_METHODS, STORE, type PaymentMethod } from '../config/store'
import { assetUrl } from '../lib/api'
import { money, whatsappLink } from '../lib/format'

/** Cómo pagar un pedido según el método elegido. Los datos salen de Configuración en el panel. */
export function PaymentInstructions({ method, total, code }: { method: PaymentMethod; total: number; code: string }) {
  const proofMsg = `Hola ${STORE.name}, envío el comprobante de pago del pedido ${code} por ${money(total)}.`
  const p = STORE.payments

  return (
    <div className="rounded-3xl bg-white p-6 text-left">
      <p className="flex items-center gap-2 font-display text-lg font-bold">
        {method === 'qr' ? <QrCode className="text-brand" /> : method === 'transfer' ? <Landmark className="text-brand" /> : <HandCoins className="text-brand" />}
        {PAYMENT_METHODS[method].label}
      </p>

      {method === 'qr' && (
        <div className="mt-4 grid items-center gap-5 sm:grid-cols-[200px_1fr]">
          {p.qr.imageUrl ? (
            <img src={assetUrl(p.qr.imageUrl)} alt="Código QR para pagar" className="mx-auto aspect-square w-full max-w-[200px] rounded-2xl border border-line object-contain p-2" />
          ) : (
            <div className="grid aspect-square w-full max-w-[200px] place-items-center rounded-2xl bg-paper p-4 text-center text-xs text-ink-soft">Te enviaremos el QR por WhatsApp</div>
          )}
          <div className="space-y-2 text-sm">
            <Row label="Monto exacto" value={money(total)} />
            <Row label="Referencia / glosa" value={code} copy />
            {p.qr.note && <p className="text-ink-soft">{p.qr.note}</p>}
            {p.qr.imageUrl && <a href={assetUrl(p.qr.imageUrl)} download={`QR-${STORE.name}.png`} className="inline-block text-sm font-semibold text-brand underline">Descargar QR</a>}
          </div>
        </div>
      )}

      {method === 'transfer' && (
        <div className="mt-4 space-y-2 text-sm">
          {p.transfer.accountNumber ? (
            <>
              {p.transfer.bank && <Row label="Banco" value={p.transfer.bank} />}
              {p.transfer.accountType && <Row label="Tipo de cuenta" value={p.transfer.accountType} />}
              <Row label="N.º de cuenta" value={p.transfer.accountNumber} copy />
              {p.transfer.accountHolder && <Row label="Titular" value={p.transfer.accountHolder} />}
              {p.transfer.idNumber && <Row label="CI / NIT" value={p.transfer.idNumber} />}
            </>
          ) : (
            <p className="text-ink-soft">Te enviaremos los datos de la cuenta por WhatsApp.</p>
          )}
          <Row label="Monto exacto" value={money(total)} />
          <Row label="Glosa" value={code} copy />
        </div>
      )}

      {method === 'cod' && (
        <div className="mt-3 space-y-2 text-sm">
          <Row label="Monto a pagar al recibir" value={money(total)} />
          {p.cod.note && <p className="text-ink-soft">{p.cod.note}</p>}
          <p className="text-ink-soft">Te escribiremos por WhatsApp para coordinar la entrega.</p>
        </div>
      )}

      {method !== 'cod' && (
        <a href={whatsappLink(proofMsg)} target="_blank" rel="noreferrer" className="btn mt-5 w-full bg-[#25d366] text-white hover:brightness-95">
          <MessageCircle size={16} />Enviar comprobante por WhatsApp
        </a>
      )}
    </div>
  )
}

function Row({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  const [done, setDone] = useState(false)
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2">
      <span className="text-ink-soft">{label}</span>
      <span className="flex items-center gap-2 font-semibold">
        {value}
        {copy && (
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500) })}
            aria-label={`Copiar ${label}`}
            className="text-ink-soft hover:text-brand"
          >
            {done ? <Check size={15} className="text-mint" /> : <Copy size={15} />}
          </button>
        )}
      </span>
    </div>
  )
}
