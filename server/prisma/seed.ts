/**
 * Carga datos iniciales: categorías, productos de ejemplo, combos y el usuario administrador.
 * Ejecutar con: npm run db:seed  (es seguro repetirlo: actualiza en lugar de duplicar)
 */
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { BUNDLES, CATEGORIES, PRODUCTS } from './seed-data.ts'

process.loadEnvFile()
const db = new PrismaClient()
const json = (v: unknown) => JSON.stringify(v ?? null)

async function main() {
  for (const [i, c] of CATEGORIES.entries()) {
    await db.category.upsert({ where: { id: c.id }, update: { ...c, sortOrder: i }, create: { ...c, sortOrder: i } })
  }

  for (const p of PRODUCTS) {
    const data = {
      slug: p.slug, name: p.name, brand: p.brand, categoryId: p.category,
      price: p.price, compareAtPrice: p.compareAtPrice ?? null, stock: p.stock,
      // Valores del demo; en adelante se recalculan con las reseñas reales
      rating: p.rating, reviewCount: p.reviewCount,
      shortDescription: p.shortDescription, badges: json(p.badges), useCases: json(p.useCases),
      colors: json(p.colors), highlights: json(p.highlights), specs: json(p.specs),
      variants: json(p.variants), images: json(p.images ?? []), shape: p.shape ?? null,
      createdAt: new Date(p.createdAt),
    }
    await db.product.upsert({ where: { id: p.id }, update: data, create: { id: p.id, ...data } })
    await db.review.deleteMany({ where: { productId: p.id } })
    await db.review.createMany({
      data: p.reviews.map((r) => ({ productId: p.id, author: r.author, rating: r.rating, title: r.title, body: r.body, verified: r.verified, createdAt: new Date(r.date) })),
    })
  }

  for (const b of BUNDLES) {
    const data = { name: b.name, description: b.description, discountPct: b.discountPct, productIds: json(b.productIds) }
    await db.bundle.upsert({ where: { id: b.id }, update: data, create: { id: b.id, ...data } })
  }

  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD
  const username = (process.env.ADMIN_USERNAME || 'admin').toLowerCase()
  if (email && password) {
    const passwordHash = await bcrypt.hash(password, 10)
    await db.user.upsert({ where: { email }, update: { passwordHash, role: 'ADMIN', username }, create: { email, username, name: 'Administrador', passwordHash, role: 'ADMIN' } })
    console.log(`Administrador listo: usuario "${username}" (contraseña en server/.env)`)
  }
  console.log(`Seed completo: ${CATEGORIES.length} categorías, ${PRODUCTS.length} productos, ${BUNDLES.length} combos.`)
}

main().finally(() => db.$disconnect())
