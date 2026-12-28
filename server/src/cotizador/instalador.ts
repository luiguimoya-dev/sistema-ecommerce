import { randomBytes } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, open, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import type { MultipartFile } from '@fastify/multipart'
import { db, parseJson } from '../db.js'
import { UPLOAD_DIR } from '../routes/admin.js'

// Instalador (APK) de la app del cotizador. Lo sube el administrador en el panel y los vendedores lo bajan con un enlace.
const KEY = 'appRelease'
const DIR = join(UPLOAD_DIR, 'app')
export const MAX_APK = 120 * 1024 * 1024

export interface Release { version: string; file: string; token: string; size: number; at: string }

export const getRelease = async () => parseJson<Release | null>((await db.setting.findUnique({ where: { key: KEY } }))?.value, null)

const tooBig = Object.assign(new Error('El archivo es demasiado grande (máximo 120 MB)'), { statusCode: 413 })
const notApk = Object.assign(new Error('Ese archivo no es un instalador de Android (.apk)'), { statusCode: 400 })

export async function saveRelease(upload: MultipartFile, version: string): Promise<Release> {
  await mkdir(DIR, { recursive: true })
  const id = randomBytes(9).toString('hex')
  const temp = join(DIR, `${id}.tmp`)
  try {
    await pipeline(upload.file, createWriteStream(temp))
    if (upload.file.truncated) throw tooBig
    const h = await open(temp)
    const { buffer } = await h.read(Buffer.alloc(4), 0, 4, 0)
    const { size } = await h.stat()
    await h.close()
    // Todo APK es un ZIP: empieza con PK
    if (buffer.toString('latin1') !== 'PK\x03\x04' || !/\.apk$/i.test(upload.filename)) throw notApk
    const before = await getRelease()
    const r: Release = { version, file: `Cotizador-NovaTech-${version}-${id}.apk`, token: before?.token ?? randomBytes(12).toString('hex'), size, at: new Date().toISOString() }
    await rename(temp, join(DIR, r.file))
    await db.setting.upsert({ where: { key: KEY }, create: { key: KEY, value: JSON.stringify(r) }, update: { value: JSON.stringify(r) } })
    if (before) await rm(join(DIR, before.file), { force: true })
    return r
  } catch (e) {
    await rm(temp, { force: true })
    throw e
  }
}
