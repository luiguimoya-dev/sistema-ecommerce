/**
 * Cliente HTTP de la API.
 * - En desarrollo, Vite redirige /api y /uploads al servidor (ver vite.config.ts).
 * - En apps nativas (Capacitor/Tauri) define VITE_API_URL=https://api.tutienda.com al compilar.
 */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

let authToken: string | null = null
export const setAuthToken = (t: string | null) => { authToken = t }
let onUnauthorized: (() => void) | null = null
export const setOnUnauthorized = (fn: () => void) => { onUnauthorized = fn }

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.json !== undefined) headers.set('Content-Type', 'application/json')
  if (authToken) headers.set('Authorization', `Bearer ${authToken}`)
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body })
  } catch {
    throw new ApiError('No pudimos conectar con el servidor. Revisa tu conexión.', 0)
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && authToken) onUnauthorized?.()
    throw new ApiError(data?.error ?? `Error ${res.status}`, res.status)
  }
  return data as T
}

/** URL absoluta para imágenes subidas al servidor (/uploads/...) */
export const assetUrl = (u: string) => (u.startsWith('/') ? `${API_URL}${u}` : u)

export const toQueryString = (params: Record<string, string | number | string[] | undefined>) => {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === '') continue
    if (Array.isArray(v)) v.forEach((x) => sp.append(k, x))
    else sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ''
}
