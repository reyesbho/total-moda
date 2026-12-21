import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Ban, Contact, Loader2, Pencil, Plus, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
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
import { ConfirmDialog } from '@/components/custom/ConfirmDialog'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { Pagination } from '@/components/custom/Pagination'
import { SearchInput } from '@/components/custom/SearchInput'
import {
  useCreateCustomer,
  useUpdateCustomer,
  useDeactivateCustomer,
} from '@/admin/hooks/useCustomerMutations'
import { useCustomers } from '@/admin/hooks/useCustomers'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn, currencyFormatter } from '@/lib/utils'
import type { Customer, CustomerPayload } from '@/interfaces'

interface CustomerFormValues {
  fullName: string
  documentId: string
  phone: string
  email: string
  creditLimit: string
}

interface DialogState {
  open: boolean
  editing: Customer | null
}

function toPayload(values: CustomerFormValues): CustomerPayload {
  return {
    fullName: values.fullName.trim(),
    documentId: values.documentId.trim() || undefined,
    phone: values.phone.trim() || undefined,
    email: values.email.trim() || undefined,
    creditLimit: values.creditLimit.trim() ? Number(values.creditLimit) : undefined,
  }
}

// Formulario de creación/edición de cliente. A diferencia de UserDialog, los campos son
// idénticos en ambos modos (no hay contraseña ni condición especial), por eso se usa un
// único useForm en lugar de duplicar registerCreate/registerEdit.
function CustomerDialog({ state, onClose }: { state: DialogState; onClose: () => void }) {
  const isEditing = state.editing !== null
  const createMutation = useCreateCustomer()
  const updateMutation = useUpdateCustomer()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    defaultValues: isEditing
      ? {
          fullName: state.editing!.fullName,
          documentId: state.editing!.documentId ?? '',
          phone: state.editing!.phone ?? '',
          email: state.editing!.email ?? '',
          creditLimit:
            state.editing!.creditLimit != null ? String(state.editing!.creditLimit) : '',
        }
      : { fullName: '', documentId: '', phone: '', email: '', creditLimit: '' },
  })

  const isPending = createMutation.isPending || updateMutation.isPending

  function onSubmit(values: CustomerFormValues) {
    const payload = toPayload(values)
    if (isEditing) {
      updateMutation.mutate({ id: state.editing!.id, ...payload }, { onSuccess: onClose })
    } else {
      createMutation.mutate(payload, { onSuccess: onClose })
    }
  }

  return (
    <Dialog open={state.open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar cliente' : 'Nuevo cliente'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-fullName">Nombre completo</Label>
            <Input
              id="c-fullName"
              {...register('fullName', { required: 'El nombre es requerido' })}
              aria-invalid={!!errors.fullName}
            />
            {errors.fullName && (
              <p role="alert" className="text-[13px] text-destructive">{errors.fullName.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="c-documentId">Documento</Label>
              <Input id="c-documentId" {...register('documentId')} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="c-phone">Teléfono</Label>
              <Input id="c-phone" {...register('phone')} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-email">Correo electrónico</Label>
            <Input id="c-email" type="email" {...register('email')} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-creditLimit">Límite de crédito</Label>
            <Input
              id="c-creditLimit"
              type="number"
              min={0}
              step="0.01"
              placeholder="Vacío = sin límite"
              {...register('creditLimit')}
            />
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

const PAGE_SIZE = 20

export default function CustomersListPage() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'ADMIN'

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(0)
  const [dialogState, setDialogState] = useState<DialogState>({ open: false, editing: null })
  const [deactivateTarget, setDeactivateTarget] = useState<Customer | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(0)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const { data, isLoading } = useCustomers({ search: debouncedSearch, page, size: PAGE_SIZE })
  const deactivateMutation = useDeactivateCustomer()

  function openCreate() {
    setDialogState({ open: true, editing: null })
  }

  function openEdit(customer: Customer) {
    setDialogState({ open: true, editing: customer })
  }

  function closeDialog() {
    setDialogState({ open: false, editing: null })
  }

  function handleConfirmDeactivate() {
    if (!deactivateTarget) return
    deactivateMutation.mutate(deactivateTarget.id)
    setDeactivateTarget(null)
  }

  const isSearching = debouncedSearch.trim().length > 0

  return (
    <div>
      <PageHeader
        title="Clientes"
        description="Clientes con cuenta de crédito: saldo, límite y movimientos."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            Nuevo cliente
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <SearchInput
            placeholder="Nombre o documento…"
            aria-label="Buscar clientes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            containerClassName="sm:max-w-xs"
          />
          {data && (
            <p className="ml-auto text-[13px] text-muted-foreground" aria-live="polite">
              {data.totalElements} {data.totalElements === 1 ? 'cliente' : 'clientes'}
            </p>
          )}
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead className="hidden md:table-cell">Documento</TableHead>
              <TableHead className="hidden lg:table-cell">Teléfono</TableHead>
              <TableHead className="text-right">Saldo actual</TableHead>
              <TableHead className="hidden text-right sm:table-cell">Límite de crédito</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={7}><Skeleton className="h-5 w-full" /></TableCell>
                </TableRow>
              ))}

            {!isLoading && data?.content.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="p-0">
                  {isSearching ? (
                    <EmptyState
                      icon={SearchX}
                      title={`Sin resultados para “${debouncedSearch.trim()}”`}
                      description="Busca por nombre completo o número de documento."
                      action={<Button variant="outline" size="sm" onClick={() => setSearch('')}>Limpiar búsqueda</Button>}
                    />
                  ) : (
                    <EmptyState
                      icon={Contact}
                      title="Aún no hay clientes"
                      description="Registra clientes para venderles a crédito y llevar su saldo."
                      action={
                        <Button size="sm" onClick={openCreate}>
                          <Plus />
                          Nuevo cliente
                        </Button>
                      }
                    />
                  )}
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              data?.content.map((customer) => (
                <TableRow
                  key={customer.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/admin/customers/${customer.id}`)}
                >
                  <TableCell>
                    <Link
                      to={`/admin/customers/${customer.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-sm font-medium text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {customer.fullName}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{customer.documentId ?? '—'}</TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">{customer.phone ?? '—'}</TableCell>
                  <TableCell className={cn('text-right font-medium', customer.currentBalance > 0 && 'text-destructive')}>
                    {currencyFormatter(customer.currentBalance)}
                  </TableCell>
                  <TableCell className="hidden text-right text-muted-foreground sm:table-cell">
                    {customer.creditLimit != null ? currencyFormatter(customer.creditLimit) : 'Sin límite'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={customer.active ? 'success' : 'secondary'} dot>
                      {customer.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {isAdmin && (
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground"
                          onClick={() => openEdit(customer)}
                          aria-label={`Editar ${customer.fullName}`}
                        >
                          <Pencil />
                        </Button>
                        {customer.active && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                            onClick={() => setDeactivateTarget(customer)}
                            aria-label={`Desactivar ${customer.fullName}`}
                          >
                            <Ban />
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>

        {data && (
          <Pagination
            page={data.number}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            itemLabel="clientes"
            onPageChange={setPage}
          />
        )}
      </Card>

      {dialogState.open && <CustomerDialog state={dialogState} onClose={closeDialog} />}

      <ConfirmDialog
        open={!!deactivateTarget}
        title="¿Desactivar cliente?"
        description="El cliente ya no podrá usarse en nuevas ventas a crédito. El historial de movimientos se conserva."
        confirmLabel="Desactivar cliente"
        onConfirm={handleConfirmDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  )
}
