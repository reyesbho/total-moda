import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Plus, Pencil, Trash2, Loader2, Tag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { useBrands } from '@/admin/hooks/useCatalogQueries'
import { formatDate } from '@/lib/utils'
import {
  useCreateBrand,
  useUpdateBrand,
  useDeleteBrand,
} from '@/admin/hooks/useCatalogMutations'
import type { Brand } from '@/interfaces'

interface BrandFormValues {
  name: string
}

interface DialogState {
  open: boolean
  editing: Brand | null
}

interface ConfirmState {
  open: boolean
  brandId: number | null
}

function BrandDialog({
  state,
  onClose,
}: {
  state: DialogState
  onClose: () => void
}) {
  const isEditing = state.editing !== null
  const createMutation = useCreateBrand()
  const updateMutation = useUpdateBrand()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BrandFormValues>({
    defaultValues: isEditing ? { name: state.editing!.name } : { name: '' },
  })

  const isPending = createMutation.isPending || updateMutation.isPending

  function onSubmit(values: BrandFormValues) {
    if (isEditing) {
      updateMutation.mutate(
        { id: state.editing!.id, name: values.name },
        {
          onSuccess: () => {
            reset()
            onClose()
          },
        }
      )
    } else {
      createMutation.mutate({ name: values.name }, {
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
          <DialogTitle>{isEditing ? 'Editar marca' : 'Nueva marca'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="brand-name">Nombre</Label>
            <Input
              id="brand-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p role="alert" className="text-[13px] text-destructive">{errors.name.message}</p>
            )}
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

export default function BrandsPage() {
  const { data: brands, isLoading } = useBrands()
  const deleteMutation = useDeleteBrand()

  const [dialogState, setDialogState] = useState<DialogState>({ open: false, editing: null })
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, brandId: null })

  function openCreate() {
    setDialogState({ open: true, editing: null })
  }

  function openEdit(brand: Brand) {
    setDialogState({ open: true, editing: brand })
  }

  function closeDialog() {
    setDialogState({ open: false, editing: null })
  }

  function openConfirm(brandId: number) {
    setConfirmState({ open: true, brandId })
  }

  function closeConfirm() {
    setConfirmState({ open: false, brandId: null })
  }

  function handleDelete() {
    if (confirmState.brandId === null) return
    deleteMutation.mutate(confirmState.brandId, { onSuccess: closeConfirm })
  }

  return (
    <div>
      <PageHeader
        title="Marcas"
        description="Las marcas se asignan a los productos y sirven como filtro en el catálogo."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            Nueva marca
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Creada</TableHead>
              <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                </TableRow>
              ))}

            {!isLoading && brands?.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="p-0">
                  <EmptyState
                    icon={Tag}
                    title="Aún no hay marcas"
                    description="Crea la primera para asignarla a tus productos."
                    action={
                      <Button size="sm" onClick={openCreate}>
                        <Plus />
                        Nueva marca
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              brands?.map((brand) => (
                <TableRow key={brand.id}>
                  <TableCell className="font-medium text-foreground">{brand.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(brand.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground"
                        onClick={() => openEdit(brand)}
                        aria-label={`Editar ${brand.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                        onClick={() => openConfirm(brand.id)}
                        aria-label={`Eliminar ${brand.name}`}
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
        <BrandDialog state={dialogState} onClose={closeDialog} />
      )}

      <ConfirmDialog
        open={confirmState.open}
        title="¿Eliminar marca?"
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
