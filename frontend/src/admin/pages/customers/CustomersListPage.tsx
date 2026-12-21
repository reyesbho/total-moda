import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Ban, Pencil, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import {
  useCreateCustomer,
  useUpdateCustomer,
  useDeactivateCustomer,
} from '@/admin/hooks/useCustomerMutations'
import { useCustomers } from '@/admin/hooks/useCustomers'
import { useAuthStore } from '@/auth/store/auth.store'
import { currencyFormatter } from '@/lib/utils'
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

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-fullName">Nombre completo</Label>
            <Input
              id="c-fullName"
              {...register('fullName', { required: 'El nombre es requerido' })}
              aria-invalid={!!errors.fullName}
            />
            {errors.fullName && (
              <p className="text-xs text-destructive">{errors.fullName.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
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
              placeholder="Sin límite"
              {...register('creditLimit')}
            />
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

  return (
    <div>
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Clientes</h1>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Nuevo cliente
        </Button>
      </div>

      <div className="mt-4 flex gap-3">
        <div className="relative w-72">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Buscar por nombre o documento..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mt-6 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Teléfono</TableHead>
              <TableHead>Saldo actual</TableHead>
              <TableHead>Límite de crédito</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-20">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                </TableRow>
              ))}

            {!isLoading && data?.content.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-gray-400 py-12">
                  No se encontraron clientes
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
                  <TableCell className="font-medium text-gray-900">{customer.fullName}</TableCell>
                  <TableCell className="text-gray-500">{customer.documentId ?? '—'}</TableCell>
                  <TableCell className="text-gray-500">{customer.phone ?? '—'}</TableCell>
                  <TableCell className="tabular-nums">
                    {currencyFormatter(customer.currentBalance)}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {customer.creditLimit != null ? currencyFormatter(customer.creditLimit) : 'Sin límite'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={customer.active ? 'default' : 'secondary'}>
                      {customer.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(customer)}
                          aria-label={`Editar ${customer.fullName}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {customer.active && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeactivateTarget(customer)}
                            aria-label={`Desactivar ${customer.fullName}`}
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      {data && data.content.length > 0 && (
        <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
          <span>Página {data.number + 1} de {data.totalPages}</span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={data.number === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={data.number >= data.totalPages - 1}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
            </Button>
          </div>
        </div>
      )}

      {dialogState.open && <CustomerDialog state={dialogState} onClose={closeDialog} />}

      <ConfirmDialog
        open={!!deactivateTarget}
        title="¿Desactivar cliente?"
        description="El cliente ya no podrá usarse en nuevas ventas a crédito. El historial de movimientos se conserva."
        confirmLabel="Desactivar"
        onConfirm={handleConfirmDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </div>
  )
}
