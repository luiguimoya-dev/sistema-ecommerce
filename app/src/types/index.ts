export type CategoryId = 'laptops' | 'tablets' | 'desktops' | 'all-in-one' | 'printers' | 'projectors' | 'accessories' | (string & {})

export type AccessoryShape = 'mouse' | 'keyboard' | 'headset' | 'monitor' | 'bag' | 'case'

export type UseCase = 'estudio' | 'oficina' | 'gaming' | 'diseno' | 'hogar' | 'empresa'

export type Badge = 'Más vendido' | 'Nuevo' | 'Oferta' | 'Elección del experto' | 'Últimas unidades'

export interface Category {
  id: CategoryId
  name: string
  description: string
  color: string
  productCount?: number
}

export interface VariantOption {
  label: string
  priceDelta: number
}

export interface VariantGroup {
  name: string // "Memoria RAM", "Almacenamiento", "Color"
  options: VariantOption[]
}

export interface Review {
  id?: string
  author: string
  rating: number
  date: string
  title: string
  body: string
  verified: boolean
  approved?: boolean
}

export interface Product {
  id: string
  slug: string
  name: string
  brand: string
  category: CategoryId
  price: number
  compareAtPrice?: number
  rating: number
  reviewCount: number
  stock: number
  active?: boolean
  badges: Badge[]
  useCases: UseCase[]
  colors: string[] // hex usados en el render del producto
  shortDescription: string
  highlights: string[]
  specs: Record<string, string>
  variants: VariantGroup[]
  reviews: Review[]
  images?: string[] // URLs de fotos reales; si no hay, se usa el render ilustrado
  shape?: AccessoryShape // tipo de ilustración para accesorios
  videoUrl?: string // enlace opcional al video del producto
  costUsd?: number | null // solo en el panel: costo de compra en dólares
  marginPct?: number | null // solo en el panel: ganancia (%); vacío = la de por defecto
  createdAt: string
}

export interface Bundle {
  id: string
  name: string
  description: string
  discountPct: number
  products: Product[]
  total: number
  finalPrice: number
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface CartItem {
  key: string // productId + variantes elegidas
  productId: string
  name: string
  price: number
  quantity: number
  selections: Record<string, string>
}

export interface CartQuote {
  lines: { productId: string; name: string; selections: Record<string, string>; unitPrice: number; quantity: number }[]
  subtotal: number
  discount: number
  bundles: { name: string; amount: number }[]
  shipping: number
  total: number
}

export interface OrderInput {
  items: { productId: string; quantity: number; selections: Record<string, string> }[]
  delivery: 'ship' | 'pickup'
  customer: { name: string; phone: string; email: string; taxId?: string }
  address?: { city: string; zone: string; address: string }
  paymentMethod: 'qr' | 'transfer' | 'cod'
  notes?: string
}

export type OrderStatus = 'PENDIENTE' | 'PAGADO' | 'ENVIADO' | 'ENTREGADO' | 'CANCELADO'

export interface Order {
  id: string
  code: string
  status: OrderStatus
  customerName: string
  phone: string
  email: string
  taxId?: string | null
  delivery: 'ship' | 'pickup'
  city?: string | null
  zone?: string | null
  address?: string | null
  paymentMethod: OrderInput['paymentMethod']
  subtotal: number
  discount: number
  shipping: number
  total: number
  notes?: string | null
  createdAt: string
  items: { id: string; productId: string; name: string; selections: Record<string, string>; unitPrice: number; quantity: number }[]
}

export interface ProductQuery {
  category?: CategoryId
  brands?: string[]
  useCase?: UseCase
  search?: string
  maxPrice?: number
  sort?: 'relevance' | 'price-asc' | 'price-desc' | 'rating' | 'newest'
}
