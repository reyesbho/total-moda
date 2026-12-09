import { useEffect } from 'react'
import { STORE_INFO } from '@/config/store'

interface PageMetaProps {
  /** Título de la página; se le agrega " | TotalModa". Omitir para usar solo el nombre de la tienda. */
  title?: string
  description?: string
  /** true para páginas que no deben indexarse (p. ej. resultados de búsqueda) */
  noIndex?: boolean
}

/**
 * Título y meta description por página. Lo usan Google (que ejecuta JS) y las pestañas del navegador;
 * para vistas previas en WhatsApp/Facebook los productos usan el enlace /p/{id}, que genera el backend.
 *
 * - <title> y <meta robots>: React 19 los coloca en el <head> y los quita al desmontar.
 * - description: index.html ya trae una por defecto; se actualiza esa misma etiqueta (en vez de
 *   agregar otra) para no tener dos descripciones, y se restaura al salir de la página.
 */
const PageMeta: React.FC<PageMetaProps> = ({ title, description, noIndex }) => {
  useEffect(() => {
    if (!description) return
    const tag = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    if (!tag) return
    const previous = tag.content
    tag.content = description
    return () => {
      tag.content = previous
    }
  }, [description])

  return (
    <>
      <title>{title ? `${title} | ${STORE_INFO.name}` : STORE_INFO.name}</title>
      {noIndex && <meta name="robots" content="noindex" />}
    </>
  )
}

export default PageMeta
