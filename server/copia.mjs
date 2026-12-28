// Copia segura de la base (sirve aunque esté en uso): node copia.mjs origen destino
import { DatabaseSync } from 'node:sqlite'
const [origen, destino] = process.argv.slice(2)
const base = new DatabaseSync(origen)
base.prepare('VACUUM INTO ?').run(destino)
base.close()
const copia = new DatabaseSync(destino, { readOnly: true })
const { integrity_check: estado } = copia.prepare('PRAGMA integrity_check').get()
if (estado !== 'ok') throw new Error('La copia de la base salió dañada')
console.log('Copia de la base guardada en', destino, 'con', copia.prepare('SELECT count(*) n FROM Product').get().n, 'productos')
