/**
 * Actualiza los productos de la base de ESTA computadora desde la hoja de Google (ver src/sheetImport.ts).
 * La tienda de internet se actualiza desde su panel: Productos → Actualizar desde la hoja.
 * Uso: npm run importar:laptops
 */
import { db } from '../src/db.js'
import { applySheet, previewSheet } from '../src/sheetImport.js'

// Si la hoja tiene dos columnas PRECIO OFICIAL: npm run importar:laptops -- <letra de la columna>
const letter = process.argv[2]?.toUpperCase()
const column = letter ? letter.charCodeAt(0) - 65 : undefined
const p = await previewSheet({ column })
if (p.choose) {
  console.log('La hoja tiene varias columnas PRECIO OFICIAL. Elige una: npm run importar:laptops -- <letra>')
  for (const c of p.columns) console.log('  ', c.letter, '·', c.sample)
  process.exit(1)
}
for (const r of p.rows) {
  console.log(r.isNew ? '+' : '~', r.label)
  for (const c of r.changes) console.log('   ', c.field + ':', c.before || '(vacío)', '→', c.after || '(vacío)')
}
for (const w of p.warnings) console.log('OJO:', w)
if (p.missing.length) console.log('En la tienda pero no en la hoja:', p.missing.join(', '))
const done = p.rows.length ? await applySheet({ column, token: p.token, slugs: p.rows.map((r) => r.slug) }) : { created: 0, updated: 0 }
console.log(`Productos en la hoja: ${p.total} · Creadas: ${done.created} · Actualizadas: ${done.updated}`)
await db.$disconnect()
