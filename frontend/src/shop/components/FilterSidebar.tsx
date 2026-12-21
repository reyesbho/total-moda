import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { countActiveFilters, type CatalogFilterValues } from '@/shop/lib/catalogFilters'
import type { Brand, CatalogFilters, Category } from '@/interfaces'

interface FilterSidebarProps {
  categories: Category[]
  brands: Brand[]
  /** Tallas, colores, rango de precio y subcategorías disponibles (puede no haber cargado aún) */
  options: CatalogFilters | undefined
  values: CatalogFilterValues
  onChange: (updates: Partial<CatalogFilterValues>) => void
  onClear: () => void
  className?: string
}

// ─── Building blocks ────────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b pb-6 last-of-type:border-0">
      <legend className="mb-3 text-sm font-medium">{title}</legend>
      {children}
    </fieldset>
  )
}

interface RadioListProps {
  name: string
  items: { id: number; name: string }[]
  selected: number | undefined
  onSelect: (id: number | undefined) => void
}

function RadioList({ name, items, selected, onSelect }: RadioListProps) {
  return (
    <RadioGroup
      value={selected != null ? String(selected) : 'all'}
      onValueChange={(value) => onSelect(value === 'all' ? undefined : Number(value))}
    >
      <div className="flex items-center gap-2.5">
        <RadioGroupItem value="all" id={`${name}-all`} />
        <Label htmlFor={`${name}-all`} className="cursor-pointer py-0.5 text-sm font-normal text-muted-foreground">
          Todas
        </Label>
      </div>
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-2.5">
          <RadioGroupItem value={String(item.id)} id={`${name}-${item.id}`} />
          <Label htmlFor={`${name}-${item.id}`} className="cursor-pointer py-0.5 text-sm font-normal">
            {item.name}
          </Label>
        </div>
      ))}
    </RadioGroup>
  )
}

interface ChipToggleListProps {
  label: string
  options: string[]
  selected: string[]
  onChange: (selected: string[]) => void
}

function ChipToggleList({ label, options, selected, onChange }: ChipToggleListProps) {
  const toggle = (value: string) =>
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value])

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((option) => {
        const active = selected.includes(option)
        return (
          <button
            key={option}
            type="button"
            onClick={() => toggle(option)}
            aria-pressed={active}
            className={cn(
              'h-9 min-w-10 rounded-md border px-3 text-sm transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
              active
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card hover:border-foreground/40'
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}

interface PriceRangeProps {
  min?: number
  max?: number
  placeholderMin: number | null
  placeholderMax: number | null
  onApply: (min: number | undefined, max: number | undefined) => void
}

function PriceRange({ min, max, placeholderMin, placeholderMax, onApply }: PriceRangeProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const parse = (key: string) => {
      const raw = String(data.get(key) ?? '').trim()
      const n = Number(raw)
      return raw === '' || Number.isNaN(n) || n < 0 ? undefined : n
    }
    let nextMin = parse('minPrice')
    let nextMax = parse('maxPrice')
    if (nextMin != null && nextMax != null && nextMin > nextMax) [nextMin, nextMax] = [nextMax, nextMin]
    onApply(nextMin, nextMax)
  }

  return (
    // key: re-monta los inputs cuando el filtro cambia desde fuera (p. ej. "Limpiar filtros")
    <form key={`${min ?? ''}-${max ?? ''}`} onSubmit={handleSubmit} className="space-y-2">
      <div className="flex items-center gap-2">
        <Input
          name="minPrice"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={min ?? ''}
          placeholder={placeholderMin != null ? `$${Math.floor(placeholderMin)}` : 'Mín.'}
          aria-label="Precio mínimo"
          className="h-9"
        />
        <span className="text-muted-foreground">–</span>
        <Input
          name="maxPrice"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={max ?? ''}
          placeholder={placeholderMax != null ? `$${Math.ceil(placeholderMax)}` : 'Máx.'}
          aria-label="Precio máximo"
          className="h-9"
        />
      </div>
      <Button type="submit" variant="outline" size="sm" className="w-full">
        Aplicar precio
      </Button>
    </form>
  )
}

// ─── Sidebar ────────────────────────────────────────────────────────────────

const FilterSidebar: React.FC<FilterSidebarProps> = ({
  categories,
  brands,
  options,
  values,
  onChange,
  onClear,
  className,
}) => {
  const subcategories =
    values.categoryId != null
      ? (options?.subcategories ?? []).filter((s) => s.categoryId === values.categoryId)
      : []

  return (
    <aside className={cn('w-64 space-y-6', className)} aria-label="Filtros de catálogo">
      <Section title="Categoría">
        <RadioList
          name="cat"
          items={categories}
          selected={values.categoryId}
          // Cambiar de categoría invalida la subcategoría elegida
          onSelect={(id) => onChange({ categoryId: id, subcategoryId: undefined })}
        />
      </Section>

      {subcategories.length > 0 && (
        <Section title="Tipo de prenda">
          <RadioList
            name="sub"
            items={subcategories}
            selected={values.subcategoryId}
            onSelect={(id) => onChange({ subcategoryId: id })}
          />
        </Section>
      )}

      {(options?.sizes.length ?? 0) > 0 && (
        <Section title="Talla">
          <ChipToggleList
            label="Tallas"
            options={options!.sizes}
            selected={values.sizes}
            onChange={(sizes) => onChange({ sizes })}
          />
        </Section>
      )}

      {(options?.colors.length ?? 0) > 0 && (
        <Section title="Color">
          <ChipToggleList
            label="Colores"
            options={options!.colors}
            selected={values.colors}
            onChange={(colors) => onChange({ colors })}
          />
        </Section>
      )}

      <Section title="Precio">
        <PriceRange
          min={values.minPrice}
          max={values.maxPrice}
          placeholderMin={options?.minPrice ?? null}
          placeholderMax={options?.maxPrice ?? null}
          onApply={(minPrice, maxPrice) => onChange({ minPrice, maxPrice })}
        />
      </Section>

      {brands.length > 0 && (
        <Section title="Marca">
          <RadioList name="brand" items={brands} selected={values.brandId} onSelect={(id) => onChange({ brandId: id })} />
        </Section>
      )}

      {countActiveFilters(values) > 0 && (
        <Button variant="ghost" size="sm" onClick={onClear} className="w-full text-muted-foreground">
          Limpiar filtros
        </Button>
      )}
    </aside>
  )
}

FilterSidebar.displayName = 'FilterSidebar'

export default FilterSidebar
