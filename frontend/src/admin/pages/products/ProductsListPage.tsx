import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Package, Plus, Pencil, SearchX, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfirmDialog } from '@/components/custom/ConfirmDialog'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { Pagination } from '@/components/custom/Pagination'
import { SearchInput } from '@/components/custom/SearchInput'
import { useAdminProducts } from '@/admin/hooks/useAdminProducts'
import { useDeleteProduct } from '@/admin/hooks/useProductMutations'
import { currencyFormatter } from '@/lib/utils'

export default function ProductsListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(0)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(0)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const { data, isLoading } = useAdminProducts({ page, size: 20, search: debouncedSearch })
  const deleteProduct = useDeleteProduct()

  function handleConfirmDelete() {
    if (!deleteId) return
    deleteProduct.mutate(deleteId)
    setDeleteId(null)
  }

  const isSearching = debouncedSearch.trim().length > 0

  return (
    <div>
      <PageHeader
        title="Productos"
        description="Prendas del catálogo con sus variantes de talla y color."
        actions={
          <Button onClick={() => navigate('/admin/products/new')}>
            <Plus />
            Nuevo producto
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <SearchInput
            placeholder="Buscar por nombre…"
            aria-label="Buscar productos"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            containerClassName="sm:max-w-xs"
          />
          {data && (
            <p className="ml-auto text-[13px] text-muted-foreground" aria-live="polite">
              {data.totalElements} {data.totalElements === 1 ? 'producto' : 'productos'}
            </p>
          )}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead className="hidden md:table-cell">Subcategoría</TableHead>
              <TableHead className="hidden lg:table-cell">Marca</TableHead>
              <TableHead className="text-right">Precio base</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="ml-auto h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                    <TableCell><Skeleton className="ml-auto h-8 w-16" /></TableCell>
                  </TableRow>
                ))
              : !data?.content.length
                ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="p-0">
                      {isSearching ? (
                        <EmptyState
                          icon={SearchX}
                          title={`Sin resultados para “${debouncedSearch.trim()}”`}
                          description="Prueba con otra palabra o revisa la ortografía."
                          action={<Button variant="outline" size="sm" onClick={() => setSearch('')}>Limpiar búsqueda</Button>}
                        />
                      ) : (
                        <EmptyState
                          icon={Package}
                          title="Aún no hay productos"
                          description="Da de alta tu primer producto con sus tallas, colores e imágenes."
                          action={
                            <Button size="sm" onClick={() => navigate('/admin/products/new')}>
                              <Plus />
                              Nuevo producto
                            </Button>
                          }
                        />
                      )}
                    </TableCell>
                  </TableRow>
                )
                : data?.content.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <Link
                        to={`/admin/products/${product.id}/edit`}
                        className="rounded-sm font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-muted-foreground md:hidden">{product.subcategoryName}</p>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">{product.subcategoryName}</TableCell>
                    <TableCell className="hidden text-muted-foreground lg:table-cell">{product.brandName ?? '—'}</TableCell>
                    <TableCell className="text-right">{currencyFormatter(product.basePrice)}</TableCell>
                    <TableCell>
                      {product.active
                        ? <Badge variant="success" dot>Activo</Badge>
                        : <Badge variant="secondary" dot>Inactivo</Badge>
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground"
                          onClick={() => navigate(`/admin/products/${product.id}/edit`)}
                          aria-label={`Editar ${product.name}`}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                          onClick={() => setDeleteId(product.id)}
                          aria-label={`Eliminar ${product.name}`}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
            }
          </TableBody>
        </Table>

        {data && (
          <Pagination
            page={data.number}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            itemLabel="productos"
            onPageChange={setPage}
          />
        )}
      </Card>

      <ConfirmDialog
        open={!!deleteId}
        title="¿Eliminar producto?"
        description="Esta acción no se puede deshacer."
        confirmLabel="Eliminar producto"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  )
}
