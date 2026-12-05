import { buildApp } from './app.js'
import { env } from './env.js'
import { db } from './db.js'
import { startPricingJob } from './pricing.js'

const app = await buildApp()
await app.listen({ port: env.PORT, host: '0.0.0.0' })
console.log(`API lista en http://localhost:${env.PORT}`)
const pricing = startPricingJob((m) => app.log.info(m))

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    clearInterval(pricing)
    await app.close()
    await db.$disconnect()
    process.exit(0)
  })
}
