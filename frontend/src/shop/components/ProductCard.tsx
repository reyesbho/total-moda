import { useNavigate } from 'react-router-dom'
import { Package } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import PriceTag, { DiscountBadge } from '@/shop/components/PriceTag'
import type { ProductSummary } from '@/interfaces'

interface ProductCardProps {
  product: ProductSummary
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate()

  const handleNavigate = () => {
    navigate(`/products/${product.id}`)
  }

  return (
    <Card
      className="border-0 shadow-none group cursor-pointer"
      onClick={handleNavigate}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleNavigate()}
      aria-label={`Ver producto ${product.name}`}
    >
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted flex items-center justify-center">
        {product.discount && (
          <DiscountBadge discount={product.discount} className="absolute left-2 top-2 z-10" />
        )}
        {product.primaryImageUrl ? (
          <img
            src={product.primaryImageUrl}
            alt={product.name}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <Package className="h-12 w-12 text-muted-foreground group-hover:scale-105 transition-transform duration-300" strokeWidth={1} />
        )}
      </div>

      <div className="pt-3 px-1 pb-2 space-y-1">
        <h3 className="font-medium text-sm tracking-tight truncate">{product.name}</h3>
        <p className="text-xs uppercase text-muted-foreground">{product.subcategoryName}</p>
        <div className="flex justify-between items-center">
          <PriceTag price={product.basePrice} finalPrice={product.finalPrice} />
          <Button
            variant="outline"
            size="sm"
            className="h-8 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-primary hover:text-primary-foreground"
            tabIndex={-1}
            aria-hidden="true"
          >
            Ver
          </Button>
        </div>
      </div>
    </Card>
  )
}

ProductCard.displayName = 'ProductCard'

export default ProductCard
