/** Enlace para compartir un producto con vista previa (foto, nombre y precio). Ver PublicShareController. */
export function productShareUrl(productId: string): string {
  return `${window.location.origin}/p/${productId}`
}
