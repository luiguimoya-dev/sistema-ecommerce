import { PrismaClient, type Product as DbProduct, type Review as DbReview } from '@prisma/client'
import { pitch } from './pitch.js'

export const db = new PrismaClient()

const parse = <T>(s: string | null | undefined, fallback: T): T => {
  if (!s) return fallback
  try { return JSON.parse(s) as T } catch { return fallback }
}

export interface VariantGroup { name: string; options: { label: string; priceDelta: number }[] }

/** Convierte un registro de la BD al formato que consume la app (mismo shape que app/src/types). */
export function toProductDTO(p: DbProduct & { reviews?: DbReview[] }) {
  const useCases = parse<string[]>(p.useCases, [])
  const specs = parse<Record<string, string>>(p.specs, {})
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    category: p.categoryId,
    price: p.price,
    compareAtPrice: p.compareAtPrice ?? undefined,
    rating: Math.round(p.rating * 10) / 10,
    reviewCount: p.reviewCount,
    stock: p.stock,
    active: p.active,
    badges: parse<string[]>(p.badges, []),
    useCases,
    colors: parse<string[]>(p.colors, ['#2b2f3a', '#0094b3']),
    shortDescription: pitch({ slug: p.slug, category: p.categoryId, text: p.shortDescription, useCases, specs }),
    highlights: parse<string[]>(p.highlights, []),
    specs,
    variants: parse<VariantGroup[]>(p.variants, []),
    images: parse<string[]>(p.images, []),
    shape: p.shape ?? undefined,
    videoUrl: p.videoUrl ?? undefined,
    createdAt: p.createdAt.toISOString().slice(0, 10),
    reviews: (p.reviews ?? []).map((r) => ({
      id: r.id, author: r.author, rating: r.rating, title: r.title, body: r.body, verified: r.verified,
      approved: r.approved, date: r.createdAt.toISOString().slice(0, 10),
    })),
  }
}

export const parseJson = parse

/** Recalcula promedio y cantidad de reseñas aprobadas de un producto. */
export async function refreshRating(productId: string) {
  const agg = await db.review.aggregate({ where: { productId, approved: true }, _avg: { rating: true }, _count: true })
  await db.product.update({ where: { id: productId }, data: { rating: agg._avg.rating ?? 0, reviewCount: agg._count } })
}
