/**
 * Página a la que volver tras iniciar sesión (la guarda AdminRoute en location.state.from).
 * Solo se aceptan rutas internas del panel para no redirigir a sitios externos.
 */
export function postLoginPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && from.startsWith('/admin') ? from : '/admin'
}
