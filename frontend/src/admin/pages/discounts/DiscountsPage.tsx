import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { Plus, Pencil, Trash2, Loader2, TicketPercent } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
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

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="discount-name">Nombre</Label>
            <Input
              id="discount-name"
              {...register('name', { required: 'El nombre es requerido', maxLength: 100 })}
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p role="alert" className="text-[13px] text-destructive">{errors.name.message}</p>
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
                <p role="alert" className="text-[13px] text-destructive">{errors.value.message}</p>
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
              {isPending && <Loader2 className="animate-spin" />}
              {isPending ? 'Guardando…' : 'Guardar'}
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
    <div>
      <PageHeader
        title="Descuentos"
        description="Promociones por porcentaje o monto fijo, con vigencia opcional."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            Nuevo descuento
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Vigencia</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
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
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="p-0">
                  <EmptyState
                    icon={TicketPercent}
                    title="Aún no hay descuentos"
                    description="Crea una promoción para aplicarla a tus productos."
                    action={
                      <Button size="sm" onClick={openCreate}>
                        <Plus />
                        Nuevo descuento
                      </Button>
                    }
                  />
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
                    <TableCell className="font-medium text-foreground">{discount.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {discount.discountType === 'PERCENTAGE' ? 'Porcentaje' : 'Monto fijo'}
                    </TableCell>
                    <TableCell>{formattedValue}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{vigencia}</TableCell>
                    <TableCell>
                      <Badge variant={discount.active ? 'success' : 'secondary'} dot>
                        {discount.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground"
                          onClick={() => openEdit(discount)}
                          aria-label={`Editar ${discount.name}`}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                          onClick={() => openConfirm(discount.id)}
                          aria-label={`Eliminar ${discount.name}`}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
          </TableBody>
        </Table>
      </Card>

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
        isPending={deleteMutation.isPending}
        onCancel={closeConfirm}
      />
    </div>
  )
}
