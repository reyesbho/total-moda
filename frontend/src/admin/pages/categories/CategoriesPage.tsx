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
import { useCategories } from '@/admin/hooks/useCatalogQueries'
import { formatDate } from '@/lib/utils'
import {
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
} from '@/admin/hooks/useCatalogMutations'
import type { Category } from '@/interfaces'

interface CategoryFormValues {
  name: string
  description: string
  active: boolean
}

interface DialogState {
  open: boolean
  editing: Category | null
}

interface ConfirmState {
  open: boolean
  categoryId: number | null
}

function CategoryDialog({
  state,
  onClose,
}: {
  state: DialogState
  onClose: () => void
}) {
  const isEditing = state.editing !== null
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    defaultValues: isEditing
      ? {
          name: state.editing!.name,
          description: state.editing!.description ?? '',
          active: state.editing!.active,
        }
      : { name: '', description: '', active: true },
  })

  const activeValue = watch('active')
  const isPending = createMutation.isPending || updateMutation.isPending

  function onSubmit(values: CategoryFormValues) {
    const payload = {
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
          <DialogTitle>{isEditing ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cat-name">Nombre</Label>
            <Input
              id="cat-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p role="alert" className="text-[13px] text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cat-description">Descripción</Label>
            <Textarea
              id="cat-description"
              rows={3}
              {...register('description', { maxLength: 500 })}
            />
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="cat-active"
              checked={activeValue}
              onCheckedChange={(v) => setValue('active', v)}
            />
            <Label htmlFor="cat-active">Categoría activa</Label>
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

export default function CategoriesPage() {
  const { data: categories, isLoading } = useCategories()
  const deleteMutation = useDeleteCategory()

  const [dialogState, setDialogState] = useState<DialogState>({ open: false, editing: null })
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, categoryId: null })

  function openCreate() {
    setDialogState({ open: true, editing: null })
  }

  function openEdit(category: Category) {
    setDialogState({ open: true, editing: category })
  }

  function closeDialog() {
    setDialogState({ open: false, editing: null })
  }

  function openConfirm(categoryId: number) {
    setConfirmState({ open: true, categoryId })
  }

  function closeConfirm() {
    setConfirmState({ open: false, categoryId: null })
  }

  function handleDelete() {
    if (confirmState.categoryId === null) return
    deleteMutation.mutate(confirmState.categoryId, { onSuccess: closeConfirm })
  }

  return (
    <div>
      <PageHeader
        title="Categorías"
        description="Agrupan los productos del catálogo; cada una contiene subcategorías."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            Nueva categoría
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Creada</TableHead>
              <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                </TableRow>
              ))}

            {!isLoading && categories?.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="p-0">
                  <EmptyState
                    icon={Layers}
                    title="Aún no hay categorías"
                    description="Crea la primera para empezar a organizar el catálogo."
                    action={
                      <Button size="sm" onClick={openCreate}>
                        <Plus />
                        Nueva categoría
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              categories?.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="font-medium text-foreground">{category.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {category.description
                      ? category.description.length > 60
                        ? `${category.description.slice(0, 60)}…`
                        : category.description
                      : '—'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={category.active ? 'success' : 'secondary'} dot>
                      {category.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(category.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground"
                        onClick={() => openEdit(category)}
                        aria-label={`Editar ${category.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                        onClick={() => openConfirm(category.id)}
                        aria-label={`Eliminar ${category.name}`}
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
        <CategoryDialog state={dialogState} onClose={closeDialog} />
      )}

      <ConfirmDialog
        open={confirmState.open}
        title="¿Eliminar categoría?"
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
