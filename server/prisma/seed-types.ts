// Tipos usados solo por los datos de ejemplo del seed.
export interface Category { id: string; name: string; description: string; color: string }
export interface VariantGroup { name: string; options: { label: string; priceDelta: number }[] }
export interface Review { author: string; rating: number; date: string; title: string; body: string; verified: boolean }
export interface Product {
  id: string; slug: string; name: string; brand: string; category: string
  price: number; compareAtPrice?: number; rating: number; reviewCount: number; stock: number
  badges: string[]; useCases: string[]; colors: string[]; shortDescription: string; highlights: string[]
  specs: Record<string, string>; variants: VariantGroup[]; reviews: Review[]; images?: string[]
  shape?: string; createdAt: string
}
