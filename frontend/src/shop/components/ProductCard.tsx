import { Link } from 'react-router-dom'
import { Shirt } from 'lucide-react'
import PriceTag, { DiscountBadge } from '@/shop/components/PriceTag'
import type { ProductSummary } from '@/interfaces'

interface ProductCardProps {
  product: ProductSummary
}

/** Tarjeta del catálogo: toda la tarjeta es un enlace al detalle (se puede abrir en otra pestaña). */
const ProductCard: React.FC<ProductCardProps> = ({ product }) => (
  <Link
    to={`/products/${product.id}`}
    className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
  >
    <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-xl bg-muted">
      {product.discount && (
        <DiscountBadge discount={product.discount} className="absolute left-2.5 top-2.5 z-10" />
      )}
      {product.primaryImageUrl ? (
        <img
          src={product.primaryImageUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <Shirt className="size-10 text-muted-foreground/60" strokeWidth={1} aria-hidden="true" />
      )}
    </div>

    <div className="space-y-1 px-0.5 pt-3">
      <p className="text-[13px] text-muted-foreground">{product.subcategoryName}</p>
      <h3 className="line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
        {product.name}
      </h3>
      <PriceTag price={product.basePrice} finalPrice={product.finalPrice} className="pt-0.5" />
    </div>
  </Link>
)

ProductCard.displayName = 'ProductCard'

export default ProductCard
