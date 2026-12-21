import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import ProductsGrid from '@/shop/components/ProductsGrid'
import { useProducts } from '@/shop/hooks/useProducts'
import PageMeta from '@/shop/components/PageMeta'

const HomePage: React.FC = () => {
  const { data, isLoading } = useProducts({ size: 8, page: 0 })

  return (
    <>
      <PageMeta description="Descubre las últimas tendencias en moda en TotalModa. Consulta precios, tallas y disponibilidad en tienda." />

      {/* Hero */}
      <section className="py-20 bg-gradient-to-br from-slate-50 to-slate-100 text-center px-4">
        <h1 className="font-montserrat text-4xl lg:text-5xl font-bold tracking-tight">
          Descubre tu estilo
        </h1>
        <p className="text-xl text-muted-foreground mt-4 max-w-xl mx-auto">
          Encuentra las últimas tendencias en moda
        </p>
        <Button size="lg" className="mt-8" asChild>
          <Link to="/products">Ver catálogo</Link>
        </Button>
      </section>

      {/* Nuevos ingresos */}
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <h2 className="text-3xl font-light mb-8">Nuevos ingresos</h2>
        <ProductsGrid
          products={data?.content ?? []}
          totalElements={data?.totalElements ?? 0}
          currentPage={0}
          totalPages={1}
          isLoading={isLoading}
          showPagination={false}
        />
      </section>
    </>
  )
}

export default HomePage
