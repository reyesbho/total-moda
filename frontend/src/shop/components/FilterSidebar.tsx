import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Brand, Category } from '@/interfaces'

interface FilterSidebarProps {
  categories: Category[]
  brands: Brand[]
  selectedCategoryId: number | undefined
  selectedBrandId: number | undefined
  onCategoryChange: (categoryId: number | undefined) => void
  onBrandChange: (brandId: number | undefined) => void
  onClear: () => void
  className?: string
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({
  categories,
  brands,
  selectedCategoryId,
  selectedBrandId,
  onCategoryChange,
  onBrandChange,
  onClear,
  className,
}) => {
  const hasActiveFilter = selectedCategoryId != null || selectedBrandId != null

  const handleCategoryChange = (value: string) => {
    onCategoryChange(value === 'all' ? undefined : Number(value))
  }

  const handleBrandChange = (value: string) => {
    onBrandChange(value === 'all' ? undefined : Number(value))
  }

  return (
    <aside className={cn('w-64 space-y-6', className)} aria-label="Filtros de catálogo">
      <div className="space-y-3">
        <p className="text-sm font-medium">Categoría</p>
        <RadioGroup
          value={selectedCategoryId != null ? String(selectedCategoryId) : 'all'}
          onValueChange={handleCategoryChange}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="all" id="cat-all" />
            <Label htmlFor="cat-all" className="font-normal cursor-pointer">
              Todas
            </Label>
          </div>
          {categories.map((category) => (
            <div key={category.id} className="flex items-center space-x-2">
              <RadioGroupItem value={String(category.id)} id={`cat-${category.id}`} />
              <Label htmlFor={`cat-${category.id}`} className="font-normal cursor-pointer">
                {category.name}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium">Marca</p>
        <RadioGroup
          value={selectedBrandId != null ? String(selectedBrandId) : 'all'}
          onValueChange={handleBrandChange}
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="all" id="brand-all" />
            <Label htmlFor="brand-all" className="font-normal cursor-pointer">
              Todas
            </Label>
          </div>
          {brands.map((brand) => (
            <div key={brand.id} className="flex items-center space-x-2">
              <RadioGroupItem value={String(brand.id)} id={`brand-${brand.id}`} />
              <Label htmlFor={`brand-${brand.id}`} className="font-normal cursor-pointer">
                {brand.name}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {hasActiveFilter && (
        <Button variant="outline" size="sm" onClick={onClear} className="w-full">
          Limpiar filtros
        </Button>
      )}
    </aside>
  )
}

FilterSidebar.displayName = 'FilterSidebar'

export default FilterSidebar
