import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, open, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import type { MultipartFile } from '@fastify/multipart'
import { db, parseJson } from '../db.js'
import { env } from '../env.js'
import { UPLOAD_DIR } from '../routes/admin.js'

// Instalador (APK) de la app del cotizador. Se sube y se descarga solo desde el panel: no hay ningún enlace fijo ni público.
const KEY = 'appRelease'
const DIR = join(UPLOAD_DIR, 'app')
export const MAX_APK = 120 * 1024 * 1024

export interface Release { version: string; file: string; size: number; at: string }

export const getRelease = async () => parseJson<Release | null>((await db.setting.findUnique({ where: { key: KEY } }))?.value, null)

const sign = (r: Release, until: string) => createHmac('sha256', env.JWT_SECRET).update(`apk:${r.file}:${until}`).digest('hex').slice(0, 32)
/** Enlace que vence solo. Lo recibe quien ya entró al panel, y la app ya instalada para poder actualizarse */
export const downloadUrl = (r: Release, minutes: number) => {
  const until = (Date.now() + minutes * 60_000).toString(36)
  return `/api/app/descargar/${until}-${sign(r, until)}`
}
export const releasePath = (r: Release) => join(DIR, r.file)
export function canDownload(r: Release, token: string) {
  const [until = '', mac = ''] = token.split('-')
  const good = sign(r, until)
  return mac.length === good.length && timingSafeEqual(Buffer.from(mac), Buffer.from(good)) && parseInt(until, 36) > Date.now()
}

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
    const r: Release = { version, file: `Cotizador-NovaTech-${version}-${id}.apk`, size, at: new Date().toISOString() }
    await rename(temp, join(DIR, r.file))
    await db.setting.upsert({ where: { key: KEY }, create: { key: KEY, value: JSON.stringify(r) }, update: { value: JSON.stringify(r) } })
    if (before) await rm(join(DIR, before.file), { force: true })
    return r
  } catch (e) {
    await rm(temp, { force: true })
    throw e
  }
}
