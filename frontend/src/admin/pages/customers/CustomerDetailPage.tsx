import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { ArrowLeft, CreditCard, DollarSign, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  useCustomerBalance,
  useCustomerDetail,
  useCustomerMovements,
} from '@/admin/hooks/useCustomerDetail'
import { useRegisterAdjustment, useRegisterPayment } from '@/admin/hooks/useCustomerMutations'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn, currencyFormatter, formatDate } from '@/lib/utils'
import { CREDIT_MOVEMENT_COLORS, CREDIT_MOVEMENT_LABELS } from '@/constants/customer'

interface MovementFormValues {
  amount: string
  referenceNote: string
}

function PaymentDialog({ customerId, onClose }: { customerId: string; onClose: () => void }) {
  const mutation = useRegisterPayment()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MovementFormValues>({ defaultValues: { amount: '', referenceNote: '' } })

  function onSubmit(values: MovementFormValues) {
    mutation.mutate(
      {
        customerId,
        amount: Number(values.amount),
        referenceNote: values.referenceNote.trim() || undefined,
      },
      { onSuccess: onClose }
    )
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar abono</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pay-amount">Monto</Label>
            <Input
              id="pay-amount"
              type="number"
              min={0.01}
              step="0.01"
              {...register('amount', {
                required: 'El monto es requerido',
                min: { value: 0.01, message: 'El monto debe ser mayor a 0' },
              })}
              aria-invalid={!!errors.amount}
            />
            {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pay-note">Nota (opcional)</Label>
            <Textarea id="pay-note" placeholder="Ej. Abono en efectivo" {...register('referenceNote')} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Registrando...' : 'Registrar abono'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AdjustmentDialog({ customerId, onClose }: { customerId: string; onClose: () => void }) {
  const mutation = useRegisterAdjustment()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MovementFormValues>({ defaultValues: { amount: '', referenceNote: '' } })

  function onSubmit(values: MovementFormValues) {
    mutation.mutate(
      {
        customerId,
        amount: Number(values.amount),
        referenceNote: values.referenceNote.trim() || undefined,
      },
      { onSuccess: onClose }
    )
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajuste manual de saldo</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground -mt-1">
          Un monto positivo aumenta la deuda del cliente; uno negativo la reduce o condona.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="adj-amount">Monto (+ / -)</Label>
            <Input
              id="adj-amount"
              type="number"
              step="0.01"
              {...register('amount', {
                required: 'El monto es requerido',
                validate: (v) => Number(v) !== 0 || 'El monto no puede ser 0',
              })}
              aria-invalid={!!errors.amount}
            />
            {errors.amount && <p className="text-xs text-destructive">{errors.amount.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="adj-note">Motivo</Label>
            <Textarea
              id="adj-note"
              placeholder="Ej. Corrección de cobro duplicado"
              {...register('referenceNote', { required: 'El motivo es requerido' })}
            />
            {errors.referenceNote && (
              <p className="text-xs text-destructive">{errors.referenceNote.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Aplicando...' : 'Aplicar ajuste'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

const MOVEMENTS_PAGE_SIZE = 10

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'

  const [movementsPage, setMovementsPage] = useState(0)
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [showAdjustDialog, setShowAdjustDialog] = useState(false)

  const { data: customer, isLoading, isError } = useCustomerDetail(id ?? null)
  const { data: balance } = useCustomerBalance(id ?? null)
  const { data: movements, isLoading: movementsLoading } = useCustomerMovements(id ?? null, {
    page: movementsPage,
    size: MOVEMENTS_PAGE_SIZE,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid sm:grid-cols-3 gap-6">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (isError || !customer) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-muted-foreground">Cliente no encontrado</p>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Volver
        </Button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-gray-900">{customer.fullName}</h1>
            <Badge variant={customer.active ? 'default' : 'secondary'}>
              {customer.active ? 'Activo' : 'Inactivo'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {customer.documentId ? `Documento: ${customer.documentId}` : 'Sin documento registrado'}
            {customer.phone ? ` · ${customer.phone}` : ''}
            {customer.email ? ` · ${customer.email}` : ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-600">Saldo actual</p>
              <p className="text-3xl font-bold text-gray-900 mt-1 tabular-nums">
                {currencyFormatter(balance?.currentBalance ?? customer.currentBalance)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-red-500 text-white">
              <CreditCard size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-600">Límite de crédito</p>
              <p className="text-3xl font-bold text-gray-900 mt-1 tabular-nums">
                {customer.creditLimit != null ? currencyFormatter(customer.creditLimit) : 'Sin límite'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-blue-500 text-white">
              <Wallet size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-600">Crédito disponible</p>
              <p className="text-3xl font-bold text-gray-900 mt-1 tabular-nums">
                {balance?.availableCredit != null ? currencyFormatter(balance.availableCredit) : 'Sin límite'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-green-500 text-white">
              <DollarSign size={20} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Historial de movimientos</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Nota</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movementsLoading &&
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}

              {!movementsLoading && movements?.content.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-gray-400 py-12">
                    Sin movimientos registrados
                  </TableCell>
                </TableRow>
              )}

              {!movementsLoading &&
                movements?.content.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell>
                      <Badge className={cn('text-xs border-0', CREDIT_MOVEMENT_COLORS[movement.movementType])}>
                        {CREDIT_MOVEMENT_LABELS[movement.movementType]}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums font-medium">
                      {currencyFormatter(movement.amount)}
                    </TableCell>
                    <TableCell className="text-gray-500 text-sm">
                      {movement.referenceNote ?? '—'}
                    </TableCell>
                    <TableCell className="text-gray-500 text-sm">
                      {formatDate(movement.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>

          {movements && movements.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={movements.number === 0}
                onClick={() => setMovementsPage((p) => p - 1)}
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                Página {movements.number + 1} de {movements.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={movements.number >= movements.totalPages - 1}
                onClick={() => setMovementsPage((p) => p + 1)}
              >
                Siguiente
              </Button>
            </div>
          )}
        </div>

        <div>
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Acciones</h2>
            <div className="flex flex-col gap-2">
              <Button className="w-full" onClick={() => setShowPaymentDialog(true)}>
                Registrar abono
              </Button>
              {isAdmin && (
                <Button variant="outline" className="w-full" onClick={() => setShowAdjustDialog(true)}>
                  Ajuste manual
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showPaymentDialog && (
        <PaymentDialog customerId={customer.id} onClose={() => setShowPaymentDialog(false)} />
      )}
      {showAdjustDialog && (
        <AdjustmentDialog customerId={customer.id} onClose={() => setShowAdjustDialog(false)} />
      )}
    </div>
  )
}
