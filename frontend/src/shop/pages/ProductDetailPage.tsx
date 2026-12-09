import { useState, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MessageCircle, Package, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import ProductsGrid from '@/shop/components/ProductsGrid'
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
    <div className="container mx-auto px-4 lg:px-8 py-8">
      <Skeleton className="h-4 w-48 mb-8" />
      <div className="grid lg:grid-cols-2 gap-12">
        <Skeleton className="aspect-square rounded-xl" />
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
      <div className="aspect-square rounded-xl bg-muted flex items-center justify-center">
        <Package className="h-24 w-24 text-muted-foreground" strokeWidth={1} />
      </div>
    )
  }

  return (
    <div>
      <div className="aspect-square rounded-xl overflow-hidden bg-muted">
        <img
          src={selected.imageUrl}
          alt={productName}
          className="object-cover w-full h-full"
        />
      </div>
      {sorted.length > 1 && (
        <div className="flex gap-2 mt-3 flex-wrap">
          {sorted.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setSelectedIndex(i)}
              className={cn(
                'w-16 h-16 rounded-md overflow-hidden border-2 transition-all flex-shrink-0',
                i === selectedIndex ? 'ring-2 ring-primary border-primary' : 'border-transparent hover:border-muted-foreground'
              )}
              aria-label={`Ver imagen ${i + 1}`}
              aria-pressed={i === selectedIndex}
            >
              <img src={img.imageUrl} alt="" className="object-cover w-full h-full" />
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

const soldOutClass = 'line-through text-muted-foreground decoration-1'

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
    <div className="mt-6 space-y-4">
      <div>
        <p className="text-sm font-medium mb-2">Talla</p>
        <div className="flex flex-wrap gap-2">
          {sizes.map((v) => {
            const soldOut = isSizeSoldOut(v.size)
            const selected = selectedVariant?.size === v.size
            return (
              <Button
                key={v.size}
                variant={selected ? 'default' : 'outline'}
                size="sm"
                className={cn(soldOut && !selected && soldOutClass)}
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
          <p className="text-sm font-medium mb-2">Color</p>
          <div className="flex flex-wrap gap-2">
            {colorsForSize.map((v) => {
              const soldOut = isSoldOut(v, availability)
              const selected = selectedVariant?.color === v.color
              return (
                <Button
                  key={v.color}
                  variant={selected ? 'default' : 'outline'}
                  size="sm"
                  className={cn(soldOut && !selected && soldOutClass)}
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
    return <p className="text-sm text-muted-foreground italic">Disponible solo en tienda física</p>
  }
  if (!info.available) {
    return <p className="text-sm font-medium text-muted-foreground">Agotado en esta talla y color</p>
  }
  return (
    <p className={cn('flex items-center gap-2 text-sm font-medium', info.lowStock ? 'text-amber-600' : 'text-green-700')}>
      <span className={cn('h-2 w-2 rounded-full', info.lowStock ? 'bg-amber-500' : 'bg-green-600')} aria-hidden="true" />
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
      <div className="container mx-auto px-4 lg:px-8 py-16 text-center text-muted-foreground">
        Producto no encontrado.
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

      <div className="container mx-auto px-4 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-muted-foreground mb-8" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-foreground transition-colors">Inicio</Link>
          <span className="mx-2">&rsaquo;</span>
          <Link to="/products" className="hover:text-foreground transition-colors">Catálogo</Link>
          <span className="mx-2">&rsaquo;</span>
          <span className="text-foreground">{product.name}</span>
        </nav>

        {/* Grid detalle */}
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Columna galería */}
          <Gallery images={product.images} productName={product.name} />

          {/* Columna info */}
          <div>
            <p className="text-xs uppercase text-muted-foreground tracking-wider">
              {product.categoryName} / {product.subcategoryName}
            </p>

            <h1 className="text-3xl font-light mt-2">{product.name}</h1>

            {product.brandName && (
              <p className="text-sm text-muted-foreground mt-1">{product.brandName}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <PriceTag price={displayPrice} finalPrice={displayFinalPrice} size="lg" />
              {product.discount && <DiscountBadge discount={product.discount} />}
            </div>
            {product.discount && (
              <p className="text-sm text-red-600 mt-1">{product.discount.name}</p>
            )}

            <Separator className="mt-4" />

            {product.description && (
              <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
                {product.description}
              </p>
            )}

            <VariantSelector
              variants={product.variants}
              selectedVariant={resolvedVariant}
              availability={availability}
              onSelect={setSelectedVariant}
            />

            <div className="mt-6 space-y-4">
              <AvailabilityStatus info={resolvedVariant ? availability.get(resolvedVariant.id) : undefined} />

              <div className="flex flex-col gap-2 sm:flex-row">
                {whatsappHref && (
                  <Button asChild size="lg" className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white">
                    <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-5 w-5" />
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
                  <Share2 className="h-5 w-5" />
                  Compartir
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                Venta solo en tienda física.
                {whatsappHref && ' Escríbenos para confirmar disponibilidad antes de tu visita.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Más productos */}
      {relatedProducts.length > 0 && (
        <section className="container mx-auto px-4 lg:px-8 py-16 border-t mt-8">
          <h2 className="text-2xl font-light mb-8">Más productos</h2>
          <ProductsGrid
            products={relatedProducts}
            totalElements={relatedProducts.length}
            currentPage={0}
            totalPages={1}
            showPagination={false}
          />
        </section>
      )}
    </>
  )
}

export default ProductDetailPage
