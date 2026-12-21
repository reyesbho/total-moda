import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import axios from 'axios'
import { ArrowLeft, Plus, Pencil, Trash2, Barcode, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectItem } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfirmDialog } from '@/components/custom/ConfirmDialog'
import { PrintLabelsDialog } from '@/admin/components/labels/PrintLabelsDialog'
import { ImageDropzone } from '@/admin/components/ImageDropzone'
import type { PendingFileImage } from '@/admin/components/ImageDropzone'
import { useAdminProductDetail } from '@/admin/hooks/useAdminProductDetail'
import { useAdminCatalogMeta } from '@/admin/hooks/useAdminCatalogMeta'
import {
  useCreateProduct,
  useUpdateProduct,
  useCreateVariant,
  useUpdateVariant,
  useDeleteVariant,
  useDeleteImage,
  useUploadAndRegisterImage,
  useGenerateBarcode,
} from '@/admin/hooks/useProductMutations'
import {
  useCreateCategory,
  useCreateSubcategory,
  useCreateBrand,
} from '@/admin/hooks/useCatalogMutations'
import { currencyFormatter } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/api-error'
import type { Category, ProductVariant } from '@/interfaces'
import { createVariantAction } from '@/admin/actions/products/variantActions.action'
import type { VariantBody } from '@/admin/actions/products/variantActions.action'
import type { CreateProductBody } from '@/admin/actions/products/createProduct.action'
import {
  uploadImageAction,
  addImageAction,
} from '@/admin/actions/products/imageActions.action'
import { searchVariantByBarcodeAction } from '@/admin/actions/sales/searchVariants.action'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProductFormValues {
  name: string
  description: string
  basePrice: number
  categoryId: string
  subcategoryId: string
  brandId: string
  active: boolean
}

interface PendingVariant extends VariantBody {
  _tempId: string
}

type PendingImage = PendingFileImage

// ---------------------------------------------------------------------------
// VariantDialog
// ---------------------------------------------------------------------------

interface VariantDialogProps {
  open: boolean
  onClose: () => void
  onSave: (body: VariantBody) => void
  initial?: ProductVariant | null
  isSaving: boolean
  defaultBarcode?: string
}

function VariantDialog({ open, onClose, onSave, initial, isSaving, defaultBarcode }: VariantDialogProps) {
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<VariantBody>({
    defaultValues: initial
      ? {
          size: initial.size,
          color: initial.color,
          sku: initial.sku,
          barcode: initial.barcode ?? '',
          priceOverride: initial.priceOverride ?? undefined,
          active: initial.active,
        }
      : { size: '', color: '', sku: '', barcode: defaultBarcode ?? '', active: true },
  })

  const generateBarcode = useGenerateBarcode()

  // Reset every time the dialog opens, so it always starts from the current initial/defaultBarcode
  useEffect(() => {
    if (!open) return
    reset(
      initial
        ? {
            size: initial.size,
            color: initial.color,
            sku: initial.sku,
            barcode: initial.barcode ?? '',
            priceOverride: initial.priceOverride ?? undefined,
            active: initial.active,
          }
        : { size: '', color: '', sku: '', barcode: defaultBarcode ?? '', active: true }
    )
  }, [open, initial, defaultBarcode, reset])

  function onSubmit(values: VariantBody) {
    onSave({
      ...values,
      barcode: values.barcode?.trim() ? values.barcode.trim() : null,
      priceOverride: values.priceOverride ? Number(values.priceOverride) : undefined,
    })
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? 'Editar variante' : 'Agregar variante'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="v-size">Talla</Label>
              <Input
                id="v-size"
                {...register('size', { required: 'Requerido' })}
                placeholder="XS, S, M, L, XL..."
              />
              {errors.size && <p className="text-xs text-destructive">{errors.size.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="v-color">Color</Label>
              <Input
                id="v-color"
                {...register('color', { required: 'Requerido' })}
                placeholder="Rojo, Azul..."
              />
              {errors.color && <p className="text-xs text-destructive">{errors.color.message}</p>}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-sku">SKU</Label>
            <Input
              id="v-sku"
              {...register('sku', { required: 'Requerido' })}
              placeholder="SKU-001"
            />
            {errors.sku && <p className="text-xs text-destructive">{errors.sku.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-barcode">Código de barras (opcional)</Label>
            <div className="flex gap-2">
              <Input
                id="v-barcode"
                {...register('barcode')}
                placeholder="EAN-13, UPC-A..."
                className="font-mono"
              />
              <Button
                type="button"
                variant="outline"
                disabled={generateBarcode.isPending}
                onClick={() => {
                  generateBarcode.mutate(undefined, {
                    onSuccess: (barcode) => setValue('barcode', barcode),
                  })
                }}
              >
                {generateBarcode.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Barcode className="h-4 w-4" />
                )}
                Generar
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-price">Precio override (opcional)</Label>
            <Input
              id="v-price"
              type="number"
              min="0.01"
              step="0.01"
              {...register('priceOverride')}
              placeholder="Dejar vacío para usar precio base"
            />
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="v-active"
              checked={true}
              onCheckedChange={() => {}}
            />
            <Label htmlFor="v-active">Variante activa</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// QuickCategoryDialog / QuickSubcategoryDialog / QuickBrandDialog
// ---------------------------------------------------------------------------

interface QuickCategoryDialogProps {
  onClose: () => void
  onCreated: (id: number) => void
}

function QuickCategoryDialog({ onClose, onCreated }: QuickCategoryDialogProps) {
  const createCategory = useCreateCategory()
  const { register, handleSubmit, formState: { errors } } = useForm<{ name: string; description: string }>({
    defaultValues: { name: '', description: '' },
  })

  function onSubmit(values: { name: string; description: string }) {
    createCategory.mutate(
      { name: values.name, description: values.description || undefined, active: true },
      { onSuccess: (category) => { onCreated(category.id); onClose() } }
    )
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva categoría</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="qc-name">Nombre</Label>
            <Input
              id="qc-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qc-description">Descripción (opcional)</Label>
            <Textarea id="qc-description" rows={2} {...register('description', { maxLength: 500 })} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createCategory.isPending}>
              {createCategory.isPending ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface QuickSubcategoryDialogProps {
  categories: Category[]
  defaultCategoryId?: number
  onClose: () => void
  onCreated: (id: number, categoryId: number) => void
}

function QuickSubcategoryDialog({
  categories,
  defaultCategoryId,
  onClose,
  onCreated,
}: QuickSubcategoryDialogProps) {
  const createSubcategory = useCreateSubcategory()
  const { register, handleSubmit, formState: { errors } } = useForm<{
    categoryId: number
    name: string
    description: string
  }>({
    defaultValues: { categoryId: defaultCategoryId ?? 0, name: '', description: '' },
  })

  function onSubmit(values: { categoryId: number; name: string; description: string }) {
    const categoryId = Number(values.categoryId)
    createSubcategory.mutate(
      { categoryId, name: values.name, description: values.description || undefined, active: true },
      { onSuccess: (subcategory) => { onCreated(subcategory.id, categoryId); onClose() } }
    )
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva subcategoría</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="qs-category">Categoría padre</Label>
            <Select
              id="qs-category"
              {...register('categoryId', {
                required: 'La categoría es requerida',
                validate: (v) => Number(v) !== 0 || 'Selecciona una categoría',
              })}
            >
              <SelectItem value={0}>Selecciona una categoría</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </Select>
            {errors.categoryId && (
              <p className="text-xs text-destructive">{errors.categoryId.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qs-name">Nombre</Label>
            <Input
              id="qs-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="qs-description">Descripción (opcional)</Label>
            <Textarea id="qs-description" rows={2} {...register('description', { maxLength: 500 })} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createSubcategory.isPending}>
              {createSubcategory.isPending ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface QuickBrandDialogProps {
  onClose: () => void
  onCreated: (id: number) => void
}

function QuickBrandDialog({ onClose, onCreated }: QuickBrandDialogProps) {
  const createBrand = useCreateBrand()
  const { register, handleSubmit, formState: { errors } } = useForm<{ name: string }>({
    defaultValues: { name: '' },
  })

  function onSubmit(values: { name: string }) {
    createBrand.mutate(
      { name: values.name },
      { onSuccess: (brand) => { onCreated(brand.id); onClose() } }
    )
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nueva marca</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="qb-name">Nombre</Label>
            <Input
              id="qb-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createBrand.isPending}>
              {createBrand.isPending ? 'Guardando...' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function ProductFormPage() {
  const { id } = useParams<{ id?: string }>()
  const isEdit = !!id
  const navigate = useNavigate()

  const { data: product, isLoading: loadingProduct } = useAdminProductDetail(id)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    values: product
      ? {
          name: product.name,
          description: product.description ?? '',
          basePrice: product.basePrice,
          categoryId: String(product.categoryId),
          subcategoryId: String(product.subcategoryId),
          brandId: product.brandId ? String(product.brandId) : '',
          active: product.active,
        }
      : {
          name: '',
          description: '',
          basePrice: 0,
          categoryId: '',
          subcategoryId: '',
          brandId: '',
          active: true,
        },
  })

  const selectedCategoryId = watch('categoryId')
  const { categories, subcategories, brands } = useAdminCatalogMeta({
    categoryId: selectedCategoryId ? Number(selectedCategoryId) : undefined,
  })

  // Mutations
  const createProduct = useCreateProduct()
  const updateProduct = useUpdateProduct(id ?? '')
  const createVariant = useCreateVariant(id ?? '')
  const updateVariant = useUpdateVariant(id ?? '')
  const deleteVariant = useDeleteVariant(id ?? '')
  const deleteImage = useDeleteImage(id ?? '')
  const uploadAndRegisterImage = useUploadAndRegisterImage(id ?? '')

  // Pending state for create mode
  const [pendingVariants, setPendingVariants] = useState<PendingVariant[]>([])
  const [pendingImages, setPendingImages] = useState<PendingImage[]>([])

  // Barcode lookup (create mode only)
  const [barcodeSearch, setBarcodeSearch] = useState('')
  const [barcodeSearchLoading, setBarcodeSearchLoading] = useState(false)
  const [scannedBarcode, setScannedBarcode] = useState<string | null>(null)

  // Variant dialog state
  const [variantDialogOpen, setVariantDialogOpen] = useState(false)
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null)
  const [deleteVariantId, setDeleteVariantId] = useState<string | null>(null)

  // Image delete state
  const [deleteImageId, setDeleteImageId] = useState<string | null>(null)

  // Impresión de etiquetas — sólo en modo edición: las variantes pendientes todavía no
  // tienen id ni código asignado por el backend, así que no hay nada que imprimir.
  const [printLabelsOpen, setPrintLabelsOpen] = useState(false)
  const [printFocusVariantId, setPrintFocusVariantId] = useState<string | null>(null)

  function openPrintLabels(variantId: string | null) {
    setPrintFocusVariantId(variantId)
    setPrintLabelsOpen(true)
  }

  // Quick-create catalog dialogs
  const [quickDialog, setQuickDialog] = useState<'category' | 'subcategory' | 'brand' | null>(null)

  // ---------------------------------------------------------------------------
  // Barcode lookup (create mode only)
  // ---------------------------------------------------------------------------

  async function handleBarcodeSearch() {
    const code = barcodeSearch.trim()
    if (!code) return

    setBarcodeSearchLoading(true)
    try {
      const variant = await searchVariantByBarcodeAction(code)
      toast.success(`Este código ya está registrado en "${variant.productName}"`)
      navigate(`/admin/products/${variant.productId}/edit`)
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        setScannedBarcode(code)
        toast.success('Código disponible: se usará en la variante que agregues')
      } else {
        toast.error(extractErrorMessage(error))
      }
    } finally {
      setBarcodeSearchLoading(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Variants (edit mode)
  // ---------------------------------------------------------------------------

  function handleSaveVariant(body: VariantBody) {
    if (isEdit && id) {
      if (editingVariant) {
        updateVariant.mutate(
          { id: editingVariant.id, body },
          { onSuccess: () => { setVariantDialogOpen(false); setEditingVariant(null) } }
        )
      } else {
        createVariant.mutate(body, {
          onSuccess: () => { setVariantDialogOpen(false) },
        })
      }
    } else {
      if (editingVariant) {
        setPendingVariants((prev) =>
          prev.map((v) =>
            v._tempId === (editingVariant as unknown as PendingVariant)._tempId
              ? { ...body, _tempId: (editingVariant as unknown as PendingVariant)._tempId }
              : v
          )
        )
      } else {
        setPendingVariants((prev) => [...prev, { ...body, _tempId: crypto.randomUUID() }])
        if (scannedBarcode) setScannedBarcode(null)
      }
      setVariantDialogOpen(false)
      setEditingVariant(null)
    }
  }

  function handleDeleteVariantConfirm() {
    if (!deleteVariantId) return
    if (isEdit) {
      deleteVariant.mutate(deleteVariantId, { onSuccess: () => setDeleteVariantId(null) })
    } else {
      setPendingVariants((prev) => prev.filter((v) => v._tempId !== deleteVariantId))
      setDeleteVariantId(null)
    }
  }

  // ---------------------------------------------------------------------------
  // Images
  // ---------------------------------------------------------------------------

  function handleAddFiles(files: File[]) {
    setPendingImages((prev) => [
      ...prev,
      ...files.map((file, i) => ({
        _tempId: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        primary: prev.length === 0 && i === 0,
      })),
    ])
  }

  function handleDeleteImageConfirm() {
    if (!deleteImageId) return
    if (isEdit && id) {
      deleteImage.mutate(deleteImageId, { onSuccess: () => setDeleteImageId(null) })
    } else {
      setPendingImages((prev) => prev.filter((img) => img._tempId !== deleteImageId))
      setDeleteImageId(null)
    }
  }

  // ---------------------------------------------------------------------------
  // Form submit
  // ---------------------------------------------------------------------------

  async function onSubmit(values: ProductFormValues) {
    const body: CreateProductBody = {
      name: values.name,
      description: values.description || undefined,
      basePrice: Number(values.basePrice),
      subcategoryId: Number(values.subcategoryId),
      brandId: values.brandId ? Number(values.brandId) : undefined,
      active: values.active,
    }

    if (isEdit && id) {
      await updateProduct.mutateAsync(body)
      return
    }

    const newProduct = await createProduct.mutateAsync(body)

    await Promise.all(
      pendingVariants.map((v) => {
        const { _tempId: _, ...variantBody } = v
        return createVariantAction(newProduct.id, variantBody)
      })
    )

    for (const img of pendingImages) {
      const uploaded = await uploadImageAction({
        file: img.file,
        entityType: 'PRODUCT',
        entityId: newProduct.id,
      })
      await addImageAction(newProduct.id, { imageUrl: uploaded.url, primary: img.primary })
    }

    navigate('/admin/products')
  }

  // ---------------------------------------------------------------------------
  // Variants to display
  // ---------------------------------------------------------------------------

  const variantsToShow: (ProductVariant | PendingVariant)[] = isEdit
    ? (product?.variants ?? [])
    : pendingVariants

  if (isEdit && loadingProduct) {
    return (
      <div className="p-6 text-sm text-muted-foreground">Cargando producto...</div>
    )
  }

  const isSavingVariant = createVariant.isPending || updateVariant.isPending

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Volver">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-semibold text-gray-900">
          {isEdit ? 'Editar producto' : 'Nuevo producto'}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: cols 1-2 */}
          <div className="lg:col-span-2 space-y-6">
            {/* Barcode lookup (create mode only) */}
            {!isEdit && (
              <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 rounded-lg bg-blue-500 text-white">
                    <Barcode className="h-4 w-4" />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">Verificar código de barras</h2>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Barcode className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <Input
                      placeholder="Escanea o escribe el código de barras..."
                      className="h-12 pl-11 text-base font-mono tracking-wide"
                      value={barcodeSearch}
                      disabled={barcodeSearchLoading}
                      onChange={(e) => setBarcodeSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          void handleBarcodeSearch()
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 px-5"
                    onClick={() => void handleBarcodeSearch()}
                    disabled={barcodeSearchLoading}
                  >
                    {barcodeSearchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
                  </Button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {scannedBarcode
                    ? `Código ${scannedBarcode} disponible: se asignará a la próxima variante que agregues.`
                    : 'Si el código ya pertenece a un producto, te llevamos directo a su edición.'}
                </p>
              </div>
            )}

            {/* Basic info */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">Información básica</h2>
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Nombre</Label>
                  <Input
                    id="name"
                    {...register('name', { required: 'El nombre es requerido', maxLength: 200 })}
                    placeholder="Nombre del producto"
                  />
                  {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description">Descripción</Label>
                  <Textarea
                    id="description"
                    {...register('description')}
                    placeholder="Descripción opcional"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="basePrice">Precio base</Label>
                  <Input
                    id="basePrice"
                    type="number"
                    min="0.01"
                    step="0.01"
                    {...register('basePrice', {
                      required: 'El precio es requerido',
                      min: { value: 0.01, message: 'El precio debe ser mayor a 0' },
                    })}
                    placeholder="0.00"
                  />
                  {errors.basePrice && (
                    <p className="text-xs text-destructive">{errors.basePrice.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="categoryId">Categoría</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setQuickDialog('category')}
                        aria-label="Nueva categoría"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <Select
                      id="categoryId"
                      {...register('categoryId')}
                      onChange={(e) => {
                        setValue('categoryId', e.target.value)
                        setValue('subcategoryId', '')
                      }}
                    >
                      <SelectItem value="">Selecciona categoría</SelectItem>
                      {categories.data?.map((cat) => (
                        <SelectItem key={cat.id} value={String(cat.id)}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="subcategoryId">Subcategoría</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setQuickDialog('subcategory')}
                        aria-label="Nueva subcategoría"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <Select
                      id="subcategoryId"
                      {...register('subcategoryId', { required: 'La subcategoría es requerida' })}
                      disabled={!selectedCategoryId}
                    >
                      <SelectItem value="">
                        {selectedCategoryId ? 'Selecciona subcategoría' : 'Selecciona categoría primero'}
                      </SelectItem>
                      {subcategories.data?.map((sub) => (
                        <SelectItem key={sub.id} value={String(sub.id)}>
                          {sub.name}
                        </SelectItem>
                      ))}
                    </Select>
                    {errors.subcategoryId && (
                      <p className="text-xs text-destructive">{errors.subcategoryId.message}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="brandId">Marca</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => setQuickDialog('brand')}
                      aria-label="Nueva marca"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <Select id="brandId" {...register('brandId')}>
                    <SelectItem value="">Sin marca</SelectItem>
                    {brands.data?.map((brand) => (
                      <SelectItem key={brand.id} value={String(brand.id)}>
                        {brand.name}
                      </SelectItem>
                    ))}
                  </Select>
                </div>

                <div className="flex items-center gap-3">
                  <Switch
                    id="active"
                    checked={watch('active')}
                    onCheckedChange={(v) => setValue('active', v)}
                  />
                  <Label htmlFor="active">Producto activo</Label>
                </div>
              </div>
            </div>

            {/* Variants */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Variantes</h2>
                <div className="flex items-center gap-2">
                  {isEdit && (product?.variants?.length ?? 0) > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openPrintLabels(null)}
                    >
                      <Printer className="h-4 w-4" />
                      Imprimir etiquetas
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => { setEditingVariant(null); setVariantDialogOpen(true) }}
                  >
                    <Plus className="h-4 w-4" />
                    Agregar variante
                  </Button>
                </div>
              </div>

              {variantsToShow.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Sin variantes. Agrega al menos una.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Talla</TableHead>
                      <TableHead>Color</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Código de barras</TableHead>
                      <TableHead>Precio override</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="w-20">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {variantsToShow.map((v) => {
                      const isPending = '_tempId' in v
                      const rowId = isPending ? (v as PendingVariant)._tempId : (v as ProductVariant).id
                      const variantActive = isPending ? (v as PendingVariant).active : (v as ProductVariant).active
                      const priceOverride = isPending
                        ? (v as PendingVariant).priceOverride
                        : (v as ProductVariant).priceOverride
                      return (
                        <TableRow key={rowId}>
                          <TableCell>{v.size}</TableCell>
                          <TableCell>{v.color}</TableCell>
                          <TableCell>{v.sku}</TableCell>
                          <TableCell className="font-mono text-xs text-gray-500">
                            {v.barcode || '—'}
                          </TableCell>
                          <TableCell>
                            {priceOverride != null ? currencyFormatter(priceOverride) : '—'}
                          </TableCell>
                          <TableCell>
                            {variantActive
                              ? <Badge variant="default">Activo</Badge>
                              : <Badge variant="secondary">Inactivo</Badge>
                            }
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {!isPending && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openPrintLabels(rowId)}
                                  aria-label="Imprimir etiqueta de esta variante"
                                >
                                  <Printer className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  if (!isPending) {
                                    setEditingVariant(v as ProductVariant)
                                    setVariantDialogOpen(true)
                                  }
                                }}
                                aria-label="Editar variante"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeleteVariantId(rowId)}
                                aria-label="Eliminar variante"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>

          {/* Right: col 3 */}
          <div className="space-y-6">
            {/* Images */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">Imágenes</h2>
              {isEdit ? (
                <ImageDropzone
                  savedImages={product?.images ?? []}
                  onDeleteSaved={(imgId) => setDeleteImageId(imgId)}
                  isUploading={uploadAndRegisterImage.isPending}
                  onAddFiles={(files) => {
                    files.forEach((file) =>
                      uploadAndRegisterImage.mutate({
                        file,
                        primary: (product?.images?.length ?? 0) === 0,
                      })
                    )
                  }}
                />
              ) : (
                <ImageDropzone
                  pendingFiles={pendingImages}
                  onAddFiles={handleAddFiles}
                  onRemovePending={(tempId) => {
                    setPendingImages((prev) => prev.filter((img) => img._tempId !== tempId))
                  }}
                />
              )}
            </div>

            {/* Actions */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting || createProduct.isPending || updateProduct.isPending}
              >
                {isSubmitting || createProduct.isPending || updateProduct.isPending
                  ? 'Guardando...'
                  : 'Guardar producto'}
              </Button>
              {isEdit && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full mt-2"
                  onClick={() => navigate(-1)}
                >
                  Cancelar
                </Button>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Variant dialog */}
      <VariantDialog
        open={variantDialogOpen}
        onClose={() => { setVariantDialogOpen(false); setEditingVariant(null) }}
        onSave={handleSaveVariant}
        initial={editingVariant}
        isSaving={isSavingVariant}
        defaultBarcode={editingVariant ? undefined : (scannedBarcode ?? undefined)}
      />

      {/*
        Etiquetas — se alimenta de `product.variants` (lo guardado) y no de
        `variantsToShow`, para que el precio y el código impresos sean los que el
        backend tiene y no un borrador sin guardar.
      */}
      {isEdit && product && (
        <PrintLabelsDialog
          open={printLabelsOpen}
          onClose={() => { setPrintLabelsOpen(false); setPrintFocusVariantId(null) }}
          productName={product.name}
          variants={product.variants}
          focusVariantId={printFocusVariantId}
        />
      )}

      {/* Confirm delete variant */}
      <ConfirmDialog
        open={!!deleteVariantId}
        title="¿Eliminar variante?"
        description="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        onConfirm={handleDeleteVariantConfirm}
        onCancel={() => setDeleteVariantId(null)}
      />

      {/* Confirm delete image */}
      <ConfirmDialog
        open={!!deleteImageId}
        title="¿Eliminar imagen?"
        description="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        onConfirm={handleDeleteImageConfirm}
        onCancel={() => setDeleteImageId(null)}
      />

      {/* Quick-create catalog dialogs */}
      {quickDialog === 'category' && (
        <QuickCategoryDialog
          onClose={() => setQuickDialog(null)}
          onCreated={(id) => {
            setValue('categoryId', String(id))
            setValue('subcategoryId', '')
          }}
        />
      )}
      {quickDialog === 'subcategory' && (
        <QuickSubcategoryDialog
          categories={categories.data ?? []}
          defaultCategoryId={selectedCategoryId ? Number(selectedCategoryId) : undefined}
          onClose={() => setQuickDialog(null)}
          onCreated={(id, categoryId) => {
            setValue('categoryId', String(categoryId))
            setValue('subcategoryId', String(id))
          }}
        />
      )}
      {quickDialog === 'brand' && (
        <QuickBrandDialog
          onClose={() => setQuickDialog(null)}
          onCreated={(id) => setValue('brandId', String(id))}
        />
      )}
    </div>
  )
}
