import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Plus, Trash2, X, PlayCircle } from 'lucide-react'
import { rateText, salePrice, uploadImage, useAdminProduct, useDeleteProduct, usePricing, useSaveProduct, type ProductInput } from '../../services/admin'
import { money } from '../../lib/format'
import { useCategories } from '../../services/catalog'
import { useAdmin } from '../../store/admin'
import { assetUrl } from '../../lib/api'
import { cx } from '../../lib/format'
import { videoInfo } from '../../lib/video'
import { SPEC_TEMPLATES } from '../../config/specTemplates'
import { removeBackground } from '../../lib/removeBg'
import { BADGES, USE_CASES } from '../../config/useCases'
import { ProductCard } from '../../components/ProductCard'
import type { Badge, Product, UseCase, VariantGroup } from '../../types'

const EMPTY: ProductInput = {
  name: '', slug: '', brand: '', category: 'laptops', price: 0, compareAtPrice: null, costUsd: null, marginPct: null, stock: 0, active: true,
  shortDescription: '', badges: [], useCases: [], colors: ['#2b2f3a', '#0094b3'], highlights: [], specs: {}, variants: [], images: [], shape: null, videoUrl: '',
}

const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function ProductFormPage() {
  const { id } = useParams()
  const isNew = !id || id === 'nuevo'
  const { data, isLoading, error } = useAdminProduct(isNew ? undefined : id)
  if (!isNew && isLoading) return <div className="h-96 animate-pulse rounded-3xl bg-white" />
  if (!isNew && error) return <p className="rounded-2xl bg-hot/10 p-4 font-semibold text-hot">{error.message}</p>
  return <ProductForm key={id ?? 'nuevo'} id={isNew ? undefined : id} initial={data ? toInput(data) : EMPTY} rating={data ? { rating: data.rating, reviewCount: data.reviewCount } : undefined} />
}

function toInput(p: Product): ProductInput {
  return {
    name: p.name, slug: p.slug, brand: p.brand, category: p.category, price: p.price, compareAtPrice: p.compareAtPrice ?? null, costUsd: p.costUsd ?? null, marginPct: p.marginPct ?? null,
    stock: p.stock, active: p.active ?? true, shortDescription: p.shortDescription, badges: p.badges, useCases: p.useCases,
    colors: p.colors.length === 2 ? p.colors : EMPTY.colors, highlights: p.highlights, specs: p.specs, variants: p.variants,
    images: p.images ?? [], shape: p.shape ?? null, videoUrl: p.videoUrl ?? '',
  }
}

function ProductForm({ id, initial, rating }: { id?: string; initial: ProductInput; rating?: { rating: number; reviewCount: number } }) {
  const nav = useNavigate()
  const isAdmin = useAdmin((s) => s.user?.role === 'ADMIN')
  const { data: cats = [] } = useCategories()
  const save = useSaveProduct()
  const del = useDeleteProduct()
  const [f, setF] = useState<ProductInput>(initial)
  const [slugTouched, setSlugTouched] = useState(!!id)
  const [specRows, setSpecRows] = useState<[string, string][]>(() => withTemplate(Object.entries(initial.specs), initial.category))
  const [uploading, setUploading] = useState(false)
  const [uploadErr, setUploadErr] = useState('')
  const [cutBg, setCutBg] = useState(true)
  const { data: pricing } = usePricing()
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((s) => ({ ...s, [k]: v }))
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  // Con costo en dólares el precio se calcula (el servidor hace el mismo cálculo al guardar)
  const margin = f.marginPct ?? pricing?.settings.defaultMarginPct ?? 0
  const autoPrice = f.costUsd != null && pricing ? salePrice(f.costUsd, margin, pricing.rate) : null
  const data: ProductInput = {
    ...f,
    price: autoPrice ?? f.price,
    highlights: f.highlights.map((h) => h.trim()).filter(Boolean),
    specs: Object.fromEntries(specRows.filter(([k, v]) => k.trim() && v.trim()).map(([k, v]) => [k.trim(), v.trim()])),
  }
  const preview: Product = { ...data, id: id ?? 'preview', rating: rating?.rating ?? 0, reviewCount: rating?.reviewCount ?? 0, reviews: [], createdAt: '', compareAtPrice: data.compareAtPrice ?? undefined, shape: data.shape ?? undefined }

  const onUpload = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true)
    setUploadErr('')
    try {
      const urls: string[] = []
      for (const file of Array.from(files)) urls.push((await uploadImage(cutBg ? await removeBackground(file, 30) : file)).url)
      set('images', [...f.images!, ...urls])
    } catch (e) {
      setUploadErr((e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const submit = () =>
    save.mutate({ id, data }, { onSuccess: (p) => nav(id ? '/admin/productos' : `/admin/productos/${p.id}`, { replace: true }) })

  const remove = () => {
    if (!id || !confirm('¿Eliminar este producto? Si ya tiene ventas se archivará en lugar de borrarse.')) return
    del.mutate(id, { onSuccess: () => nav('/admin/productos') })
  }

  return (
    <div className="space-y-5">
      <Link to="/admin/productos" className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink"><ArrowLeft size={16} />Productos</Link>
      <h1 className="text-3xl font-extrabold">{id ? 'Editar producto' : 'Nuevo producto'}</h1>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <form onSubmit={(e) => { e.preventDefault(); submit() }} className="space-y-5">
          <Card title="Información básica">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre" className="sm:col-span-2">
                <input required value={f.name} onChange={(e) => { set('name', e.target.value); if (!slugTouched) set('slug', slugify(e.target.value)) }} className="input" />
              </Field>
              <Field label="URL (slug)" hint={`/producto/${f.slug || '…'}`}>
                <input required value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)) }} className="input" />
              </Field>
              <Field label="Marca"><input required value={f.brand} onChange={(e) => set('brand', e.target.value)} className="input" /></Field>
              <Field label="Categoría">
                <select value={f.category} onChange={(e) => { set('category', e.target.value); setSpecRows((rows) => withTemplate(rows, e.target.value)) }} className="input">
                  {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              {f.category === 'accessories' && (
                <Field label="Ilustración (si no hay fotos)">
                  <select value={f.shape ?? ''} onChange={(e) => set('shape', (e.target.value || null) as ProductInput['shape'])} className="input">
                    <option value="">Audífonos + teclado</option><option value="mouse">Mouse</option><option value="keyboard">Teclado</option>
                    <option value="headset">Audífonos</option><option value="monitor">Monitor</option><option value="bag">Mochila</option><option value="case">Gabinete</option>
                  </select>
                </Field>
              )}
              <Field label="Frase de venta (debajo del nombre)" className="sm:col-span-2">
                <textarea rows={2} maxLength={400} value={f.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} className="input" />
              </Field>
            </div>
          </Card>

          <Card title="Precio e inventario" hint="Con costo en dólares, el precio en Bs se calcula solo y sigue al tipo de cambio. Sin costo, escribe el precio en Bs. El costo y la ganancia no los ve el cliente.">
            <div className="mb-3 grid gap-3 rounded-2xl bg-paper p-3 sm:grid-cols-3">
              <Field label="Costo de compra (USD)" hint="Opcional · privado">
                <input type="number" min={0} step={0.01} value={f.costUsd ?? ''} placeholder="Ej. 450" onChange={(e) => set('costUsd', e.target.value === '' ? null : Number(e.target.value))} className="input" />
              </Field>
              <Field label="Ganancia (%)" hint={f.marginPct == null ? `Vacío = ${pricing?.settings.defaultMarginPct ?? '…'} % por defecto` : 'Solo para este producto'}>
                <input type="number" min={0} step={0.5} value={f.marginPct ?? ''} disabled={f.costUsd == null} placeholder={pricing ? `${pricing.settings.defaultMarginPct}` : ''} onChange={(e) => set('marginPct', e.target.value === '' ? null : Number(e.target.value))} className="input disabled:opacity-50" />
              </Field>
              <div className="text-xs text-ink-soft sm:pt-6">
                {autoPrice != null && pricing
                  ? <>{f.costUsd} USD × {rateText(pricing.rate)} + {margin} % = <b className="text-ink">{money(autoPrice)}</b> <Link to="/admin/precios" className="text-brand underline">Tipo de cambio</Link></>
                  : 'Sin costo: el precio no cambia con el dólar.'}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Precio de venta (Bs)" hint={autoPrice != null ? 'Calculado: termina en 00 o 50' : undefined}>
                <input required type="number" min={0} value={autoPrice ?? f.price} readOnly={autoPrice != null} onChange={(e) => set('price', Number(e.target.value))} className={cx('input', autoPrice != null && 'bg-brand-soft font-bold')} />
              </Field>
              <Field label="Precio anterior (tachado)" hint="Opcional, para mostrar descuento">
                <input type="number" min={0} value={f.compareAtPrice ?? ''} onChange={(e) => set('compareAtPrice', e.target.value ? Number(e.target.value) : null)} className="input" />
              </Field>
              <Field label="Stock"><input required type="number" min={0} value={f.stock} onChange={(e) => set('stock', Number(e.target.value))} className="input" /></Field>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.active} onChange={(e) => set('active', e.target.checked)} className="size-4 accent-brand" />Publicado en la tienda</label>
          </Card>

          <Card title="Imágenes" hint="JPG, PNG o WEBP de hasta 5 MB. La primera es la principal. Sin fotos se usa una ilustración.">
            <div className="flex flex-wrap gap-3">
              {f.images!.map((url, i) => (
                <div key={url} className="relative size-24 overflow-hidden rounded-2xl border border-line bg-white">
                  <img src={assetUrl(url)} alt="" className="size-full object-contain" />
                  {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-ink px-1 text-[10px] text-white">Principal</span>}
                  <button type="button" onClick={() => set('images', f.images!.filter((x) => x !== url))} className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-white shadow" aria-label="Quitar imagen"><X size={12} /></button>
                </div>
              ))}
              <label className={cx('grid size-24 cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line text-xs text-ink-soft hover:border-brand', uploading && 'animate-pulse')}>
                <span className="flex flex-col items-center gap-1"><ImagePlus size={20} />{uploading ? 'Subiendo…' : 'Agregar'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => onUpload(e.target.files)} />
              </label>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={cutBg} onChange={(e) => setCutBg(e.target.checked)} className="size-4 accent-brand" />Quitar el fondo de las fotos al subir (para fotos sobre fondo blanco o liso; el producto se verá sobre el escenario tecnológico)</label>
            {uploadErr && <p className="mt-2 text-sm font-semibold text-hot">{uploadErr}</p>}
            {f.images!.length === 0 && (
              <div className="mt-4 flex items-center gap-4 text-sm">
                <span>Colores de la ilustración:</span>
                {[0, 1].map((i) => (
                  <input key={i} type="color" value={f.colors[i]} onChange={(e) => set('colors', f.colors.map((c, j) => (j === i ? e.target.value : c)))} aria-label={`Color ${i + 1}`} className="h-9 w-12 cursor-pointer rounded border border-line" />
                ))}
              </div>
            )}
          </Card>

          <Card title="Video del producto (opcional)" hint="Pega el enlace de YouTube, TikTok, Vimeo o Facebook. Si el producto no tiene video, déjalo vacío.">
            <input type="url" value={f.videoUrl ?? ''} onChange={(e) => set('videoUrl', e.target.value.trim())} placeholder="https://www.youtube.com/watch?v=…" className="input" />
            {f.videoUrl && (() => {
              const v = videoInfo(f.videoUrl)
              return (
                <p className={cx('mt-2 flex items-center gap-1.5 text-sm font-semibold', v ? 'text-mint' : 'text-hot')}>
                  <PlayCircle size={16} />
                  {!v ? 'El enlace no es válido (debe empezar con https://)' : v.embed ? `Video de ${v.platform}: se verá dentro de la ficha` : `Video de ${v.platform}: se mostrará un botón para abrirlo`}
                </p>
              )
            })()}
          </Card>

          <Card title="Etiquetas y usos">
            <p className="mb-2 text-sm font-medium">Etiquetas en la tarjeta</p>
            <div className="flex flex-wrap gap-2">
              {BADGES.map((b) => <button type="button" key={b} onClick={() => set('badges', toggle<Badge>(f.badges, b))} className={cx('chip', f.badges.includes(b) && 'chip-on')}>{b}</button>)}
            </div>
            <p className="mt-4 mb-2 text-sm font-medium">Ideal para (filtros y asesor)</p>
            <div className="flex flex-wrap gap-2">
              {USE_CASES.map((u) => <button type="button" key={u.id} onClick={() => set('useCases', toggle<UseCase>(f.useCases, u.id))} className={cx('chip', f.useCases.includes(u.id) && 'chip-on')}>{u.emoji} {u.label}</button>)}
            </div>
          </Card>

          <Card title="Puntos destacados" hint="Uno por línea, máximo 8. Se muestran en la ficha y en la tarjeta.">
            <textarea rows={4} value={f.highlights.join('\n')} onChange={(e) => set('highlights', e.target.value.split('\n').slice(0, 8))} className="input" placeholder={'Pantalla 14" OLED\nHasta 14 h de batería'} />
          </Card>

          <Card title="Especificaciones" hint={SPEC_TEMPLATES[f.category] ? 'Campos sugeridos para esta categoría. Completa los que apliquen; los vacíos no se muestran en la tienda.' : undefined}>
            <div className="space-y-2">
              {specRows.map(([k, v], i) => (
                <div key={i} className="flex gap-2">
                  <input value={k} onChange={(e) => setSpecRows(specRows.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))} placeholder="Ej. Procesador" className="input w-2/5" />
                  <input value={v} onChange={(e) => setSpecRows(specRows.map((r, j) => (j === i ? [r[0], e.target.value] : r)))} placeholder={`Ej. ${exampleFor(f.category, k)}`} className="input flex-1" />
                  <button type="button" onClick={() => setSpecRows(specRows.filter((_, j) => j !== i))} className="px-2 text-ink-soft hover:text-hot" aria-label="Quitar"><Trash2 size={16} /></button>
                </div>
              ))}
              <button type="button" onClick={() => setSpecRows([...specRows, ['', '']])} className="chip"><Plus size={14} />Agregar especificación</button>
            </div>
          </Card>

          <Card title="Variantes" hint="Ej. Memoria RAM con opciones 16 GB (+0) y 32 GB (+750). La primera opción es la predeterminada.">
            <VariantsEditor value={f.variants} onChange={(v) => set('variants', v)} />
          </Card>

          {save.error && <p className="rounded-2xl bg-hot/10 p-4 text-sm font-semibold text-hot">{save.error.message}</p>}
          <div className="sticky bottom-0 flex flex-wrap gap-3 border-t border-line bg-[#eaf3fa] py-4">
            <button disabled={save.isPending} className="btn-brand">{save.isPending ? 'Guardando…' : id ? 'Guardar cambios' : 'Crear producto'}</button>
            <Link to="/admin/productos" className="btn-ghost">Cancelar</Link>
            {id && f.active && <a href={`/producto/${f.slug}`} target="_blank" rel="noreferrer" className="btn-ghost">Ver en tienda</a>}
            {id && isAdmin && <button type="button" onClick={remove} disabled={del.isPending} className="btn ml-auto text-hot hover:bg-hot/10">Eliminar</button>}
          </div>
        </form>

        <aside className="hidden xl:block">
          <div className="sticky top-8">
            <p className="mb-3 text-sm font-semibold text-ink-soft">Vista previa en la tienda</p>
            <div className="pointer-events-none"><ProductCard product={preview} /></div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function VariantsEditor({ value, onChange }: { value: VariantGroup[]; onChange: (v: VariantGroup[]) => void }) {
  const upd = (gi: number, g: VariantGroup) => onChange(value.map((x, i) => (i === gi ? g : x)))
  return (
    <div className="space-y-4">
      {value.map((g, gi) => (
        <div key={gi} className="rounded-2xl border border-line p-3">
          <div className="mb-2 flex gap-2">
            <input value={g.name} onChange={(e) => upd(gi, { ...g, name: e.target.value })} placeholder="Nombre (ej. Memoria RAM)" className="input flex-1 font-semibold" />
            <button type="button" onClick={() => onChange(value.filter((_, i) => i !== gi))} className="px-2 text-ink-soft hover:text-hot" aria-label="Quitar grupo"><Trash2 size={16} /></button>
          </div>
          {g.options.map((o, oi) => (
            <div key={oi} className="mb-2 flex items-center gap-2 pl-2">
              <input value={o.label} onChange={(e) => upd(gi, { ...g, options: g.options.map((x, i) => (i === oi ? { ...x, label: e.target.value } : x)) })} placeholder="Opción (ej. 32 GB)" className="input flex-1" />
              <span className="text-sm text-ink-soft">+Bs</span>
              <input type="number" value={o.priceDelta} onChange={(e) => upd(gi, { ...g, options: g.options.map((x, i) => (i === oi ? { ...x, priceDelta: Number(e.target.value) } : x)) })} className="input w-28" aria-label="Diferencia de precio" />
              <button type="button" disabled={g.options.length === 1} onClick={() => upd(gi, { ...g, options: g.options.filter((_, i) => i !== oi) })} className="px-2 text-ink-soft hover:text-hot disabled:opacity-30" aria-label="Quitar opción"><X size={16} /></button>
            </div>
          ))}
          <button type="button" onClick={() => upd(gi, { ...g, options: [...g.options, { label: '', priceDelta: 0 }] })} className="ml-2 text-sm font-semibold text-brand">+ Opción</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { name: '', options: [{ label: '', priceDelta: 0 }] }])} className="chip"><Plus size={14} />Agregar grupo de variantes</button>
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

/** Pone primero los campos de la plantilla de la categoría (conservando lo ya escrito) y luego los campos propios. */
function withTemplate(rows: [string, string][], category: string): [string, string][] {
  const template = SPEC_TEMPLATES[category] ?? []
  const allTemplateKeys = new Set(Object.values(SPEC_TEMPLATES).flat().map((t) => t.key))
  const value = (key: string) => rows.find(([k]) => k === key)?.[1] ?? ''
  const fromTemplate: [string, string][] = template.map((t) => [t.key, value(t.key)])
  const keys = new Set(template.map((t) => t.key))
  // Se quitan los campos vacíos que venían de la plantilla de otra categoría
  const extras = rows.filter(([k, v]) => !keys.has(k) && (v.trim() || !allTemplateKeys.has(k)))
  return [...fromTemplate, ...extras]
}

function exampleFor(category: string, key: string) {
  return SPEC_TEMPLATES[category]?.find((t) => t.key === key)?.example ?? 'Intel Core i5'
}
