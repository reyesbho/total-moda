import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { CircleDollarSign, CreditCard, HandCoins, History, Loader2, UserX, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { StatCard } from '@/components/custom/StatCard'
import { EmptyState } from '@/components/custom/EmptyState'
import { Pagination } from '@/components/custom/Pagination'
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
  DialogDescription,
} from '@/components/ui/dialog'
import {
  useCustomerBalance,
  useCustomerDetail,
  useCustomerMovements,
} from '@/admin/hooks/useCustomerDetail'
import { useRegisterAdjustment, useRegisterPayment } from '@/admin/hooks/useCustomerMutations'
import { useAuthStore } from '@/auth/store/auth.store'
import { currencyFormatter, formatDate } from '@/lib/utils'
import { CREDIT_MOVEMENT_VARIANT, CREDIT_MOVEMENT_LABELS } from '@/constants/customer'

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
          <DialogDescription>El monto se descuenta del saldo que debe el cliente.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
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
            {errors.amount && <p role="alert" className="text-[13px] text-destructive">{errors.amount.message}</p>}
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
              {mutation.isPending && <Loader2 className="animate-spin" />}
              {mutation.isPending ? 'Registrando…' : 'Registrar abono'}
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
          <DialogDescription>
            Un monto positivo aumenta la deuda del cliente; uno negativo la reduce o condona.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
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
            {errors.amount && <p role="alert" className="text-[13px] text-destructive">{errors.amount.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="adj-note">Motivo</Label>
            <Textarea
              id="adj-note"
              placeholder="Ej. Corrección de cobro duplicado"
              {...register('referenceNote', { required: 'El motivo es requerido' })}
            />
            {errors.referenceNote && (
              <p role="alert" className="text-[13px] text-destructive">{errors.referenceNote.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="animate-spin" />}
              {mutation.isPending ? 'Aplicando…' : 'Aplicar ajuste'}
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
        <div className="grid sm:grid-cols-3 gap-4">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || !customer) {
    return (
      <EmptyState
        icon={UserX}
        title="No encontramos este cliente"
        description="Puede que el enlace sea incorrecto o que el cliente se haya eliminado."
        className="py-24"
        action={
          <Button variant="outline" onClick={() => navigate('/admin/customers')}>
            Ir a clientes
          </Button>
        }
      />
    )
  }

  const contactDetails = [customer.documentId && `Documento ${customer.documentId}`, customer.phone, customer.email].filter(Boolean)
  const currentBalance = balance?.currentBalance ?? customer.currentBalance

  return (
    <div>
      <PageHeader
        title={customer.fullName}
        badge={
          <Badge variant={customer.active ? 'success' : 'secondary'} dot>
            {customer.active ? 'Activo' : 'Inactivo'}
          </Badge>
        }
        description={contactDetails.length ? contactDetails.join(' · ') : 'Sin datos de contacto registrados'}
        backTo="/admin/customers"
        backLabel="Volver a clientes"
        actions={
          <>
            {isAdmin && (
              <Button variant="outline" onClick={() => setShowAdjustDialog(true)}>
                Ajuste manual
              </Button>
            )}
            <Button onClick={() => setShowPaymentDialog(true)}>
              <HandCoins />
              Registrar abono
            </Button>
          </>
        }
      />

      <section aria-label="Crédito" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Saldo actual"
          icon={CreditCard}
          value={currencyFormatter(currentBalance)}
          tone={currentBalance > 0 ? 'destructive' : 'default'}
          hint={currentBalance > 0 ? 'Monto que el cliente debe' : 'Sin adeudo'}
        />
        <StatCard
          label="Límite de crédito"
          icon={Wallet}
          value={customer.creditLimit != null ? currencyFormatter(customer.creditLimit) : 'Sin límite'}
        />
        <StatCard
          label="Crédito disponible"
          icon={CircleDollarSign}
          value={balance?.availableCredit != null ? currencyFormatter(balance.availableCredit) : 'Sin límite'}
          tone={balance?.availableCredit != null ? 'success' : 'default'}
        />
      </section>

      <Card className="mt-6 overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Movimientos</CardTitle>
            <CardDescription>Cargos por ventas a crédito, abonos y ajustes.</CardDescription>
          </div>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead className="hidden sm:table-cell">Nota</TableHead>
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
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="p-0">
                  <EmptyState
                    icon={History}
                    title="Sin movimientos"
                    description="Aquí aparecerán las compras a crédito y los abonos de este cliente."
                  />
                </TableCell>
              </TableRow>
            )}

            {!movementsLoading &&
              movements?.content.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell>
                    <Badge variant={CREDIT_MOVEMENT_VARIANT[movement.movementType]}>
                      {CREDIT_MOVEMENT_LABELS[movement.movementType]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">{currencyFormatter(movement.amount)}</TableCell>
                  <TableCell className="hidden max-w-xs truncate text-muted-foreground sm:table-cell">
                    {movement.referenceNote ?? '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(movement.createdAt)}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>

        {movements && (
          <Pagination
            page={movements.number}
            totalPages={movements.totalPages}
            totalElements={movements.totalElements}
            itemLabel="movimientos"
            onPageChange={setMovementsPage}
          />
        )}
      </Card>

      {showPaymentDialog && (
        <PaymentDialog customerId={customer.id} onClose={() => setShowPaymentDialog(false)} />
      )}
      {showAdjustDialog && (
        <AdjustmentDialog customerId={customer.id} onClose={() => setShowAdjustDialog(false)} />
      )}
    </div>
  )
}
