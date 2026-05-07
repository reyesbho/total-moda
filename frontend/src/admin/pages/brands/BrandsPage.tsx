import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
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

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="brand-name">Nombre</Label>
            <Input
              id="brand-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Guardando...' : 'Guardar'}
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
    <div className="p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Marcas</h1>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Nueva marca
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mt-6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Creada</TableHead>
              <TableHead className="w-24">Acciones</TableHead>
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
              <TableRow>
                <TableCell colSpan={3} className="py-12 text-center text-muted-foreground">
                  No hay marcas registradas.
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              brands?.map((brand) => (
                <TableRow key={brand.id}>
                  <TableCell className="font-medium">{brand.name}</TableCell>
                  <TableCell>
                    {formatDate(brand.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(brand)}
                        aria-label={`Editar ${brand.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => openConfirm(brand.id)}
                        aria-label={`Eliminar ${brand.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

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
        onCancel={closeConfirm}
      />
    </div>
  )
}
