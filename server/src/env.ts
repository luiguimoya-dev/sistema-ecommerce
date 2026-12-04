import { existsSync } from 'node:fs'
import { z } from 'zod'

if (existsSync('.env')) process.loadEnvFile()

// Mensajes de validación en español para los clientes y el panel
z.config(z.locales.es())

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().default(3333),
  JWT_SECRET: z.string().min(24, 'JWT_SECRET debe tener al menos 24 caracteres'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  NODE_ENV: z.string().default('development'),
  SITE_URL: z.string().optional(), // dominio público, ej. https://novatech.com.bo (para Google y vistas previas)
  ANTHROPIC_API_KEY: z.string().optional(), // Techi con IA (opcional: sin clave responde en modo básico)
})

export const env = schema.parse(process.env)

/** Reglas internas. Envío, pagos y datos de la empresa se editan desde el panel (settings.ts) */
export const SHOP = {
  orderPrefix: 'NT',
  lowStockThreshold: 5,
}
