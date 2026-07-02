import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowLeft, Plus, Pencil, Trash2, Barcode, Loader2 } from 'lucide-react'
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
import { currencyFormatter } from '@/lib/utils'
import type { ProductVariant } from '@/interfaces'
import { createVariantAction } from '@/admin/actions/products/variantActions.action'
import type { VariantBody } from '@/admin/actions/products/variantActions.action'
import type { CreateProductBody } from '@/admin/actions/products/createProduct.action'
import {
  uploadImageAction,
  addImageAction,
} from '@/admin/actions/products/imageActions.action'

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
}

function VariantDialog({ open, onClose, onSave, initial, isSaving }: VariantDialogProps) {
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
      : { size: '', color: '', sku: '', barcode: '', active: true },
  })

  const generateBarcode = useGenerateBarcode()

  // Reset when dialog opens/closes
  useState(() => { reset() })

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

  // Variant dialog state
  const [variantDialogOpen, setVariantDialogOpen] = useState(false)
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null)
  const [deleteVariantId, setDeleteVariantId] = useState<string | null>(null)

  // Image delete state
  const [deleteImageId, setDeleteImageId] = useState<string | null>(null)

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
                    <Label htmlFor="categoryId">Categoría</Label>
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
                    <Label htmlFor="subcategoryId">Subcategoría</Label>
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
                  <Label htmlFor="brandId">Marca</Label>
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
      />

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
    </div>
  )
}
