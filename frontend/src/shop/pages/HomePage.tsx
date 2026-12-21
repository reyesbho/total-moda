import { Link } from 'react-router-dom'
import { ArrowRight, Clock, MapPin, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ProductsGrid from '@/shop/components/ProductsGrid'
import { useProducts } from '@/shop/hooks/useProducts'
import PageMeta from '@/shop/components/PageMeta'
import { STORE_INFO, whatsappLink } from '@/config/store'

const HomePage: React.FC = () => {
  const { data, isLoading, error } = useProducts({ size: 8, page: 0 })
  const whatsappHref = whatsappLink('Hola, tengo una pregunta sobre la tienda.')
  const hasVisitInfo = Boolean(STORE_INFO.address || STORE_INFO.hours)

  return (
    <>
      <PageMeta description="Descubre las últimas tendencias en moda en TotalModa. Consulta precios, tallas y disponibilidad en tienda." />

      {/* Hero */}
      <section className="border-b bg-canvas">
        <div className="shop-container grid gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-end lg:py-24">
          <div>
            <h1 className="max-w-2xl text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[3.5rem]">
              Encuentra tu talla antes de venir a la tienda.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Revisa el catálogo y mira qué tallas y colores hay disponibles antes de visitarnos.
              {whatsappHref && ' Si tienes dudas, pregúntanos por WhatsApp.'}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link to="/products">
                  Ver catálogo
                  <ArrowRight />
                </Link>
              </Button>
              {whatsappHref && (
                <Button size="lg" variant="outline" asChild>
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle />
                    Escríbenos
                  </a>
                </Button>
              )}
            </div>
          </div>

          {hasVisitInfo && (
            <div className="rounded-xl border bg-card p-6 shadow-xs lg:justify-self-end lg:w-full lg:max-w-sm">
              <p className="text-sm font-medium">Visítanos en {STORE_INFO.name}</p>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {STORE_INFO.address && (
                  <li className="flex gap-2.5">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                    {STORE_INFO.mapsUrl ? (
                      <a href={STORE_INFO.mapsUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground">
                        {STORE_INFO.address}
                      </a>
                    ) : (
                      <span>{STORE_INFO.address}</span>
                    )}
                  </li>
                )}
                {STORE_INFO.hours && (
                  <li className="flex gap-2.5">
                    <Clock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>{STORE_INFO.hours}</span>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Nuevos ingresos */}
      <section className="shop-container py-14 sm:py-16" aria-labelledby="new-arrivals">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 id="new-arrivals" className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
            Nuevos ingresos
          </h2>
          {(data?.totalElements ?? 0) > 0 && (
            <Link
              to="/products"
              className="inline-flex items-center gap-1 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Ver todo
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>
        <ProductsGrid
          products={data?.content ?? []}
          totalElements={data?.totalElements ?? 0}
          currentPage={0}
          totalPages={1}
          isLoading={isLoading}
          error={error}
          showPagination={false}
          columns="wide"
          emptyTitle="Pronto verás aquí lo nuevo"
          emptyDescription="Estamos preparando el catálogo. Mientras tanto, visítanos en la tienda."
        />
      </section>
    </>
  )
}

export default HomePage
