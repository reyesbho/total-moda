/** Datos de la tienda física, configurables por variables de entorno (ver .env.example). */

const clean = (value: string | undefined): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export const STORE_INFO = {
  name: 'TotalModa',
  /** Solo dígitos, formato internacional (p. ej. 5215512345678) */
  whatsapp: clean(import.meta.env.VITE_STORE_WHATSAPP)?.replace(/\D/g, '') || null,
  address: clean(import.meta.env.VITE_STORE_ADDRESS),
  hours: clean(import.meta.env.VITE_STORE_HOURS),
  mapsUrl: clean(import.meta.env.VITE_STORE_MAPS_URL),
} as const

/** Enlace wa.me con el mensaje precargado, o null si no hay número configurado. */
export function whatsappLink(message: string): string | null {
  if (!STORE_INFO.whatsapp) return null
  return `https://wa.me/${STORE_INFO.whatsapp}?text=${encodeURIComponent(message)}`
}
