import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Select, SelectItem } from '@/components/ui/select'
import { ConfirmDialog } from '@/components/custom/ConfirmDialog'
import {
  useDiscounts,
  useCreateDiscount,
  useUpdateDiscount,
  useDeleteDiscount,
} from '@/admin/hooks/useDiscounts'
import { currencyFormatter, formatDate } from '@/lib/utils'
import type { Discount, DiscountType } from '@/interfaces'

interface DiscountFormValues {
  name: string
  discountType: DiscountType
  value: number
  startsAt: string
  endsAt: string
  active: boolean
}

interface DialogState {
  open: boolean
  editing: Discount | null
}

interface ConfirmState {
  open: boolean
  discountId: number | null
}

function DiscountDialog({
  state,
  onClose,
}: {
  state: DialogState
  onClose: () => void
}) {
  const isEditing = state.editing !== null
  const createMutation = useCreateDiscount()
  const updateMutation = useUpdateDiscount()

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    control,
    formState: { errors },
  } = useForm<DiscountFormValues>({
    defaultValues: isEditing
      ? {
          name: state.editing!.name,
          discountType: state.editing!.discountType,
          value: state.editing!.value,
          startsAt: state.editing!.startsAt?.slice(0, 10) ?? '',
          endsAt: state.editing!.endsAt?.slice(0, 10) ?? '',
          active: state.editing!.active,
        }
      : {
          name: '',
          discountType: 'PERCENTAGE',
          value: 0,
          startsAt: '',
          endsAt: '',
          active: true,
        },
  })

  const activeValue = watch('active')
  const discountType = watch('discountType')
  const isPending = createMutation.isPending || updateMutation.isPending

  function onSubmit(values: DiscountFormValues) {
    const payload = {
      name: values.name,
      discountType: values.discountType,
      value: Number(values.value),
      startsAt: values.startsAt || null,
      endsAt: values.endsAt || null,
      active: values.active,
    }

    if (isEditing) {
      updateMutation.mutate(
        { id: state.editing!.id, ...payload },
        { onSuccess: onClose }
      )
    } else {
      createMutation.mutate(payload, { onSuccess: onClose })
    }
  }

  return (
    <Dialog open={state.open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar descuento' : 'Nuevo descuento'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="discount-name">Nombre</Label>
            <Input
              id="discount-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="discount-type">Tipo</Label>
              <Controller
                name="discountType"
                control={control}
                render={({ field }) => (
                  <Select
                    id="discount-type"
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                  >
                    <SelectItem value="PERCENTAGE">Porcentaje (%)</SelectItem>
                    <SelectItem value="FIXED_AMOUNT">Monto fijo ($)</SelectItem>
                  </Select>
                )}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="discount-value">
                Valor {discountType === 'PERCENTAGE' ? '(%)' : '($)'}
              </Label>
              <Input
                id="discount-value"
                type="number"
                step={discountType === 'PERCENTAGE' ? '0.01' : '1'}
                min="0"
                max={discountType === 'PERCENTAGE' ? '100' : undefined}
                {...register('value', {
                  required: 'El valor es requerido',
                  min: { value: 0, message: 'Debe ser mayor a 0' },
                })}
                aria-invalid={!!errors.value}
              />
              {errors.value && (
                <p className="text-xs text-destructive">{errors.value.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="discount-starts">Inicio (opcional)</Label>
              <Input id="discount-starts" type="date" {...register('startsAt')} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="discount-ends">Fin (opcional)</Label>
              <Input id="discount-ends" type="date" {...register('endsAt')} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch
              id="discount-active"
              checked={activeValue}
              onCheckedChange={(v) => setValue('active', v)}
            />
            <Label htmlFor="discount-active">Descuento activo</Label>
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

export default function DiscountsPage() {
  const { data: discounts, isLoading } = useDiscounts()
  const deleteMutation = useDeleteDiscount()

  const [dialogState, setDialogState] = useState<DialogState>({ open: false, editing: null })
  const [confirmState, setConfirmState] = useState<ConfirmState>({ open: false, discountId: null })

  function openCreate() {
    setDialogState({ open: true, editing: null })
  }

  function openEdit(discount: Discount) {
    setDialogState({ open: true, editing: discount })
  }

  function closeDialog() {
    setDialogState({ open: false, editing: null })
  }

  function openConfirm(discountId: number) {
    setConfirmState({ open: true, discountId })
  }

  function closeConfirm() {
    setConfirmState({ open: false, discountId: null })
  }

  function handleDelete() {
    if (confirmState.discountId === null) return
    deleteMutation.mutate(confirmState.discountId, { onSuccess: closeConfirm })
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Descuentos</h1>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Nuevo descuento
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mt-6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Vigencia</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-24">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}

            {!isLoading && discounts?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-muted-foreground">
                  No hay descuentos registrados.
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              discounts?.map((discount) => {
                const formattedValue =
                  discount.discountType === 'PERCENTAGE'
                    ? `${discount.value}%`
                    : currencyFormatter(discount.value)

                const startLabel = formatDate(discount.startsAt)
                const endLabel = formatDate(discount.endsAt)
                const vigencia =
                  discount.startsAt ?? discount.endsAt
                    ? `${startLabel} → ${endLabel}`
                    : 'Sin límite'

                return (
                  <TableRow key={discount.id}>
                    <TableCell className="font-medium">{discount.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {discount.discountType === 'PERCENTAGE' ? 'Porcentaje' : 'Monto fijo'}
                    </TableCell>
                    <TableCell>{formattedValue}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{vigencia}</TableCell>
                    <TableCell>
                      <Badge variant={discount.active ? 'default' : 'secondary'}>
                        {discount.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(discount)}
                          aria-label={`Editar ${discount.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => openConfirm(discount.id)}
                          aria-label={`Eliminar ${discount.name}`}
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
      </div>

      {dialogState.open && (
        <DiscountDialog state={dialogState} onClose={closeDialog} />
      )}

      <ConfirmDialog
        open={confirmState.open}
        title="¿Eliminar descuento?"
        description="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        variant="destructive"
        onConfirm={handleDelete}
        onCancel={closeConfirm}
      />
    </div>
  )
}
