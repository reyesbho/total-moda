import { useState, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, MessageCircle, Share2, Shirt } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import ProductsGrid from '@/shop/components/ProductsGrid'
import { EmptyState } from '@/components/custom/EmptyState'
import { useProductDetail } from '@/shop/hooks/useProductDetail'
import { useProducts } from '@/shop/hooks/useProducts'
import { useVariantAvailability } from '@/shop/hooks/useVariantAvailability'
import { whatsappLink } from '@/config/store'
import PageMeta from '@/shop/components/PageMeta'
import { productShareUrl } from '@/shop/lib/share'
import { cn } from '@/lib/utils'
import PriceTag, { DiscountBadge } from '@/shop/components/PriceTag'
import type { ProductImage, ProductVariant, VariantAvailability } from '@/interfaces'

// ─── Loading skeleton ───────────────────────────────────────────────────────

function DetailSkeleton() {
  return (
    <div className="shop-container py-8" role="status" aria-label="Cargando producto">
      <Skeleton className="mb-8 h-4 w-48" />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <Skeleton className="aspect-[4/5] rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-6 w-1/3 mt-4" />
          <Skeleton className="h-[1px] w-full mt-4" />
          <Skeleton className="h-16 w-full mt-4" />
        </div>
      </div>
    </div>
  )
}

// ─── Image gallery ──────────────────────────────────────────────────────────

interface GalleryProps {
  images: ProductImage[]
  productName: string
}

function Gallery({ images, productName }: GalleryProps) {
  const sorted = useMemo(
    () => [...images].sort((a, b) => a.displayOrder - b.displayOrder),
    [images]
  )
  const [selectedIndex, setSelectedIndex] = useState(0)
  const selected = sorted[selectedIndex]

  if (sorted.length === 0) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center rounded-xl bg-muted">
        <Shirt className="size-16 text-muted-foreground/60" strokeWidth={1} aria-hidden="true" />
      </div>
    )
  }

  return (
    <div className="lg:sticky lg:top-24 lg:self-start">
      <div className="aspect-[4/5] overflow-hidden rounded-xl bg-muted">
        <img
          src={selected.imageUrl}
          alt={sorted.length > 1 ? `${productName}, imagen ${selectedIndex + 1} de ${sorted.length}` : productName}
          className="size-full object-cover"
        />
      </div>
      {sorted.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Imágenes del producto">
          {sorted.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(i)}
              className={cn(
                'size-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors sm:size-20',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                i === selectedIndex ? 'border-foreground' : 'border-transparent opacity-80 hover:opacity-100'
              )}
              aria-label={`Ver imagen ${i + 1}`}
              aria-pressed={i === selectedIndex}
            >
              <img src={img.imageUrl} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Variant selector ───────────────────────────────────────────────────────

type AvailabilityMap = Map<string, VariantAvailability>

/** Solo es "agotada" si el inventario lo confirma; sin datos no se marca nada. */
const isSoldOut = (variant: ProductVariant, availability: AvailabilityMap) =>
  availability.get(variant.id)?.available === false

interface VariantSelectorProps {
  variants: ProductVariant[]
  selectedVariant: ProductVariant | null
  availability: AvailabilityMap
  onSelect: (variant: ProductVariant) => void
}

const soldOutClass = 'line-through text-muted-foreground decoration-1 border-dashed'

function VariantSelector({ variants, selectedVariant, availability, onSelect }: VariantSelectorProps) {
  const activeVariants = useMemo(() => variants.filter((v) => v.active), [variants])

  // Tallas únicas preservando orden de aparición
  const sizes = useMemo(() => {
    const seen = new Set<string>()
    return activeVariants.filter((v) => {
      if (seen.has(v.size)) return false
      seen.add(v.size)
      return true
    })
  }, [activeVariants])

  const selectedSize = selectedVariant?.size ?? null

  // Colores disponibles para la talla seleccionada
  const colorsForSize = useMemo(() => {
    if (!selectedSize) return []
    const seen = new Set<string>()
    return activeVariants.filter((v) => {
      if (v.size !== selectedSize || seen.has(v.color)) return false
      seen.add(v.color)
      return true
    })
  }, [activeVariants, selectedSize])

  const isSizeSoldOut = (size: string) =>
    activeVariants.filter((v) => v.size === size).every((v) => isSoldOut(v, availability))

  const handleSizeSelect = (size: string) => {
    const ofSize = activeVariants.filter((v) => v.size === size)
    // Conserva el color actual si existe en la nueva talla; si no, la primera variante disponible
    const sameColor = ofSize.find((v) => v.color === selectedVariant?.color)
    const next = sameColor ?? ofSize.find((v) => !isSoldOut(v, availability)) ?? ofSize[0]
    if (next) onSelect(next)
  }

  const handleColorSelect = (color: string) => {
    const match = activeVariants.find(
      (v) => v.size === selectedSize && v.color === color
    )
    if (match) onSelect(match)
  }

  if (activeVariants.length === 0) return null

  return (
    <div className="mt-8 space-y-6">
      <div>
        <p className="mb-2.5 text-sm font-medium" id="size-label">
          Talla{selectedVariant && <span className="font-normal text-muted-foreground">: {selectedVariant.size}</span>}
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="size-label">
          {sizes.map((v) => {
            const soldOut = isSizeSoldOut(v.size)
            const selected = selectedVariant?.size === v.size
            return (
              <Button
                key={v.size}
                variant={selected ? 'default' : 'outline'}
                className={cn('min-w-12', soldOut && !selected && soldOutClass)}
                onClick={() => handleSizeSelect(v.size)}
                aria-pressed={selected}
                aria-label={soldOut ? `${v.size} (agotada)` : v.size}
              >
                {v.size}
              </Button>
            )
          })}
        </div>
      </div>

      {selectedSize && colorsForSize.length > 0 && (
        <div>
          <p className="mb-2.5 text-sm font-medium" id="color-label">
            Color{selectedVariant && <span className="font-normal text-muted-foreground">: {selectedVariant.color}</span>}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="color-label">
            {colorsForSize.map((v) => {
              const soldOut = isSoldOut(v, availability)
              const selected = selectedVariant?.color === v.color
              return (
                <Button
                  key={v.color}
                  variant={selected ? 'default' : 'outline'}
                  className={cn('min-w-12', soldOut && !selected && soldOutClass)}
                  onClick={() => handleColorSelect(v.color)}
                  aria-pressed={selected}
                  aria-label={soldOut ? `${v.color} (agotado)` : v.color}
                >
                  {v.color}
                </Button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Availability status ────────────────────────────────────────────────────

function AvailabilityStatus({ info }: { info: VariantAvailability | undefined }) {
  if (!info) {
    return <p className="text-sm text-muted-foreground">Disponible solo en tienda física</p>
  }
  if (!info.available) {
    return <p className="text-sm font-medium text-muted-foreground">Agotado en esta talla y color</p>
  }
  return (
    <p className={cn('flex items-center gap-2 text-sm font-medium', info.lowStock ? 'text-warning' : 'text-success')}>
      <span className="size-2 rounded-full bg-current" aria-hidden="true" />
      {info.lowStock ? '¡Últimas piezas en tienda!' : 'Disponible en tienda'}
    </p>
  )
}

// ─── Share ──────────────────────────────────────────────────────────────────

async function shareProduct(name: string, url: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title: name, url })
    } catch {
      // El usuario canceló el diálogo de compartir: no es un error
    }
    return
  }
  try {
    await navigator.clipboard.writeText(url)
    toast.success('Enlace copiado')
  } catch {
    toast.error('No se pudo copiar el enlace')
  }
}

// ─── Page ───────────────────────────────────────────────────────────────────

const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const { data: product, isLoading } = useProductDetail(id)

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null)

  const activeVariantIds = useMemo(
    () => (product?.variants ?? []).filter((v) => v.active).map((v) => v.id),
    [product]
  )
  const { byVariantId: availability } = useVariantAvailability(activeVariantIds)

  // Variante inicial: la primera activa con stock (o la primera activa si no hay datos de stock)
  const resolvedVariant = useMemo(() => {
    if (selectedVariant) return selectedVariant
    const active = product?.variants.filter((v) => v.active) ?? []
    return active.find((v) => !isSoldOut(v, availability)) ?? active[0] ?? null
  }, [product, selectedVariant, availability])

  // Productos relacionados (misma subcategoría, excluyendo el actual)
  const { data: relatedData } = useProducts(
    product
      ? { subcategoryId: product.subcategoryId, size: 5, page: 0 }
      : {}
  )
  const relatedProducts = useMemo(
    () => (relatedData?.content ?? []).filter((p) => p.id !== id).slice(0, 4),
    [relatedData, id]
  )

  if (isLoading) return <DetailSkeleton />

  if (!product) {
    return (
      <div className="shop-container py-16">
        <EmptyState
          icon={Shirt}
          title="Este producto ya no está disponible"
          description="Puede que se haya agotado o retirado del catálogo."
          action={
            <Button asChild>
              <Link to="/products">Ver el catálogo</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const displayPrice = resolvedVariant?.effectivePrice ?? product.basePrice
  const displayFinalPrice = resolvedVariant?.finalPrice ?? product.finalPrice

  const shareUrl = productShareUrl(product.id)
  const whatsappHref = whatsappLink(
    `Hola, me interesa "${product.name}"` +
      (resolvedVariant ? ` en talla ${resolvedVariant.size}, color ${resolvedVariant.color}` : '') +
      `. ¿Lo tienen disponible? ${shareUrl}`
  )

  return (
    <>
      <PageMeta
        title={product.name}
        description={
          product.description?.slice(0, 155) ??
          `${product.name} — ${product.subcategoryName} en TotalModa. Consulta tallas y disponibilidad en tienda.`
        }
      />

      <div className="shop-container py-6 sm:py-8">
        {/* Migas de pan */}
        <nav className="mb-6 text-[13px] text-muted-foreground sm:mb-8" aria-label="Ruta de navegación">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Inicio</Link></li>
            <li aria-hidden="true"><ChevronRight className="size-3.5" /></li>
            <li><Link to="/products" className="rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Catálogo</Link></li>
            <li aria-hidden="true"><ChevronRight className="size-3.5" /></li>
            <li className="max-w-[16rem] truncate text-foreground" aria-current="page">{product.name}</li>
          </ol>
        </nav>

        {/* Grid detalle */}
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          {/* Columna galería */}
          <Gallery images={product.images} productName={product.name} />

          {/* Columna info */}
          <div>
            <p className="text-sm text-muted-foreground">
              {[product.brandName, product.categoryName, product.subcategoryName].filter(Boolean).join(' · ')}
            </p>

            <h1 className="mt-1.5 text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-[2rem]">{product.name}</h1>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <PriceTag price={displayPrice} finalPrice={displayFinalPrice} size="lg" />
              {product.discount && <DiscountBadge discount={product.discount} />}
            </div>
            {product.discount && (
              <p className="mt-1.5 text-sm font-medium text-brand">{product.discount.name}</p>
            )}

            {product.description && (
              <p className="mt-6 max-w-prose text-[15px] leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            )}

            <VariantSelector
              variants={product.variants}
              selectedVariant={resolvedVariant}
              availability={availability}
              onSelect={setSelectedVariant}
            />

            <Separator className="mt-8" />

            <div className="mt-6 space-y-4">
              <AvailabilityStatus info={resolvedVariant ? availability.get(resolvedVariant.id) : undefined} />

              <div className="flex flex-col gap-2 sm:flex-row">
                {whatsappHref && (
                  <Button asChild size="lg" className="w-full bg-[#15803d] text-white hover:bg-[#166534] sm:w-auto">
                    <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="size-5" />
                      Preguntar por WhatsApp
                    </a>
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => shareProduct(product.name, shareUrl)}
                >
                  <Share2 className="size-5" />
                  Compartir
                </Button>
              </div>

              <p className="text-[13px] text-muted-foreground">
                Venta solo en tienda física.
                {whatsappHref && ' Escríbenos para confirmar disponibilidad antes de tu visita.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Más productos */}
      {relatedProducts.length > 0 && (
        <section className="shop-container mt-12 border-t py-14" aria-labelledby="related-heading">
          <h2 id="related-heading" className="mb-8 text-2xl font-semibold tracking-tight">También te puede gustar</h2>
          <ProductsGrid
            products={relatedProducts}
            totalElements={relatedProducts.length}
            currentPage={0}
            totalPages={1}
            showPagination={false}
            columns="wide"
          />
        </section>
      )}
    </>
  )
}

export default ProductDetailPage
