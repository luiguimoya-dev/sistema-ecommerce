/**
 * Convierte el enlace de video de un producto en una dirección para mostrarlo dentro de la ficha.
 * YouTube, Vimeo y TikTok se pueden incrustar; otras plataformas (Facebook, Instagram…) se abren en otra pestaña.
 */
export type VideoInfo = { platform: string; embed?: string; vertical?: boolean }

export function videoInfo(raw?: string | null): VideoInfo | null {
  if (!raw) return null
  let url: URL
  try { url = new URL(raw) } catch { return null }
  const host = url.hostname.replace(/^www\.|^m\./, '')

  if (host === 'youtu.be' || host.endsWith('youtube.com')) {
    const id =
      host === 'youtu.be' ? url.pathname.slice(1)
        : url.searchParams.get('v') ?? url.pathname.match(/\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
    const shorts = url.pathname.startsWith('/shorts/')
    return { platform: 'YouTube', vertical: shorts, embed: id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` : undefined }
  }
  if (host.endsWith('vimeo.com')) {
    const id = url.pathname.match(/(\d+)/)?.[1]
    return { platform: 'Vimeo', embed: id ? `https://player.vimeo.com/video/${id}` : undefined }
  }
  if (host.endsWith('tiktok.com')) {
    const id = url.pathname.match(/\/video\/(\d+)/)?.[1]
    return { platform: 'TikTok', vertical: true, embed: id ? `https://www.tiktok.com/embed/v2/${id}` : undefined }
  }
  if (host.endsWith('facebook.com') || host === 'fb.watch') return { platform: 'Facebook' }
  if (host.endsWith('instagram.com')) return { platform: 'Instagram' }
  return { platform: 'video' }
}
