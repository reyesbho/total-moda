import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Plus, Pencil, Trash2, Loader2, Layers } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectItem } from '@/components/ui/select'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/custom/ConfirmDialog'
import { useCategories, useSubcategories } from '@/admin/hooks/useCatalogQueries'
import {
  useCreateSubcategory,
  useUpdateSubcategory,
  useDeleteSubcategory,
} from '@/admin/hooks/useCatalogMutations'
import type { Subcategory } from '@/interfaces'

interface SubcategoryFormValues {
  categoryId: number
  name: string
  description: string
  active: boolean
}

interface DialogState {
  open: boolean
  editing: Subcategory | null
}

interface ConfirmState {
  open: boolean
  subcategoryId: number | null
}

function SubcategoryDialog({
  state,
  onClose,
}: {
  state: DialogState
  onClose: () => void
}) {
  const isEditing = state.editing !== null
  const createMutation = useCreateSubcategory()
  const updateMutation = useUpdateSubcategory()
  const { data: categories } = useCategories()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SubcategoryFormValues>({
    defaultValues: isEditing
      ? {
          categoryId: state.editing!.categoryId,
          name: state.editing!.name,
          description: state.editing!.description ?? '',
          active: state.editing!.active,
        }
      : { categoryId: 0, name: '', description: '', active: true },
  })

  const activeValue = watch('active')
  const isPending = createMutation.isPending || updateMutation.isPending
  const activeCategories = categories?.filter((c) => c.active) ?? []

  function onSubmit(values: SubcategoryFormValues) {
    const payload = {
      categoryId: Number(values.categoryId),
      name: values.name,
      description: values.description || undefined,
      active: values.active,
    }

    if (isEditing) {
      updateMutation.mutate(
        { id: state.editing!.id, ...payload },
        {
          onSuccess: () => {
            reset()
            onClose()
          },
        }
      )
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          reset()
          onClose()
        },
      })
    }
  }

  return (
    <Dialog open={state.open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar subcategoría' : 'Nueva subcategoría'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subcat-category">Categoría padre</Label>
            <Select
              id="subcat-category"
              {...register('categoryId', {
                required: 'La categoría es requerida',
                validate: (v) => Number(v) !== 0 || 'Selecciona una categoría',
              })}
              aria-invalid={!!errors.categoryId}
            >
              <SelectItem value={0}>Selecciona una categoría</SelectItem>
              {activeCategories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </Select>
            {errors.categoryId && (
              <p role="alert" className="text-[13px] text-destructive">{errors.categoryId.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subcat-name">Nombre</Label>
            <Input
              id="subcat-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p role="alert" className="text-[13px] text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="subcat-description">Descripción</Label>
            <Textarea
              id="subcat-description"
              rows={3}
              {...register('description', { maxLength: 500 })}
            />
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="subcat-active"
              checked={activeValue}
              onCheckedChange={(v) => setValue('active', v)}
            />
            <Label htmlFor="subcat-active">Subcategoría activa</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" />}
              {isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function SubcategoriesPage() {
  const { data: subcategories, isLoading } = useSubcategories()
  const deleteMutation = useDeleteSubcategory()

  const [dialogState, setDialogState] = useState<DialogState>({ open: false, editing: null })
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, subcategoryId: null })

  function openCreate() {
    setDialogState({ open: true, editing: null })
  }

  function openEdit(subcategory: Subcategory) {
    setDialogState({ open: true, editing: subcategory })
  }

  function closeDialog() {
    setDialogState({ open: false, editing: null })
  }

  function openConfirm(subcategoryId: number) {
    setConfirmState({ open: true, subcategoryId })
  }

  function closeConfirm() {
    setConfirmState({ open: false, subcategoryId: null })
  }

  function handleDelete() {
    if (confirmState.subcategoryId === null) return
    deleteMutation.mutate(confirmState.subcategoryId, { onSuccess: closeConfirm })
  }

  return (
    <div>
      <PageHeader
        title="Subcategorías"
        description="El tipo de prenda dentro de cada categoría (p. ej. Blusas dentro de Mujer)."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            Nueva subcategoría
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                </TableRow>
              ))}

            {!isLoading && subcategories?.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="p-0">
                  <EmptyState
                    icon={Layers}
                    title="Aún no hay subcategorías"
                    description="Crea una para poder dar de alta productos."
                    action={
                      <Button size="sm" onClick={openCreate}>
                        <Plus />
                        Nueva subcategoría
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              subcategories?.map((subcategory) => (
                <TableRow key={subcategory.id}>
                  <TableCell className="font-medium text-foreground">{subcategory.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {subcategory.categoryName}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {subcategory.description
                      ? subcategory.description.length > 60
                        ? `${subcategory.description.slice(0, 60)}…`
                        : subcategory.description
                      : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={subcategory.active ? 'success' : 'secondary'} dot>
                      {subcategory.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground"
                        onClick={() => openEdit(subcategory)}
                        aria-label={`Editar ${subcategory.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                        onClick={() => openConfirm(subcategory.id)}
                        aria-label={`Eliminar ${subcategory.name}`}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>

      {dialogState.open && (
        <SubcategoryDialog state={dialogState} onClose={closeDialog} />
      )}

      <ConfirmDialog
        open={confirmState.open}
        title="¿Eliminar subcategoría?"
        description="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        variant="destructive"
        onConfirm={handleDelete}
        isPending={deleteMutation.isPending}
        onCancel={closeConfirm}
      />
    </div>
  )
}
