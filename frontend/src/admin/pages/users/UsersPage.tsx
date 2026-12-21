import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Plus, Pencil, Loader2, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { ROLE_LABELS } from '@/constants/roles'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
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
import { useUsers, useCreateUser, useUpdateUser, useToggleUserActive } from '@/admin/hooks/useUsers'
import { formatDate } from '@/lib/utils'
import type { User } from '@/interfaces'

interface CreateFormValues {
  fullName: string
  email: string
  password: string
  role: 'ADMIN' | 'CAJERO'
}

interface EditFormValues {
  fullName: string
  email: string
  role: 'ADMIN' | 'CAJERO'
  newPassword: string
  confirmPassword: string
}

// Igual que el backend (CreateUserRequest / UpdateUserRequest).
const PASSWORD_RULES = {
  minLength: { value: 8, message: 'Mínimo 8 caracteres' },
  maxLength: { value: 100, message: 'Máximo 100 caracteres' },
} as const

interface DialogState {
  open: boolean
  editing: User | null
}

function UserDialog({
  state,
  onClose,
}: {
  state: DialogState
  onClose: () => void
}) {
  const isEditing = state.editing !== null
  const createMutation = useCreateUser()
  const updateMutation = useUpdateUser()

  const {
    register: registerCreate,
    handleSubmit: handleSubmitCreate,
    setValue: setValueCreate,
    watch: watchCreate,
    reset: resetCreate,
    formState: { errors: errorsCreate },
  } = useForm<CreateFormValues>({
    defaultValues: { fullName: '', email: '', password: '', role: 'CAJERO' },
  })

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    setValue: setValueEdit,
    watch: watchEdit,
    reset: resetEdit,
    getValues: getValuesEdit,
    formState: { errors: errorsEdit },
  } = useForm<EditFormValues>({
    defaultValues: isEditing
      ? {
          fullName: state.editing!.fullName,
          email: state.editing!.email,
          role: state.editing!.role,
          newPassword: '',
          confirmPassword: '',
        }
      : { fullName: '', email: '', role: 'CAJERO', newPassword: '', confirmPassword: '' },
  })

  const isPending = createMutation.isPending || updateMutation.isPending

  function onSubmitCreate(values: CreateFormValues) {
    createMutation.mutate(values, {
      onSuccess: () => {
        resetCreate()
        onClose()
      },
    })
  }

  function onSubmitEdit({ newPassword, confirmPassword: _confirm, ...values }: EditFormValues) {
    updateMutation.mutate(
      // La contraseña solo se envía si se escribió una nueva: vacía = no cambiarla.
      { id: state.editing!.id, ...values, ...(newPassword ? { password: newPassword } : {}) },
      {
        onSuccess: () => {
          resetEdit()
          onClose()
        },
      }
    )
  }

  if (isEditing) {
    const roleValue = watchEdit('role')

    return (
      <Dialog open={state.open} onOpenChange={(v) => { if (!v) onClose() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar usuario</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmitEdit(onSubmitEdit)} className="mt-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-fullName">Nombre completo</Label>
              <Input
                id="edit-fullName"
                {...registerEdit('fullName', { required: 'El nombre es requerido' })}
                aria-invalid={!!errorsEdit.fullName}
              />
              {errorsEdit.fullName && (
                <p role="alert" className="text-[13px] text-destructive">{errorsEdit.fullName.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-email">Correo electrónico</Label>
              <Input
                id="edit-email"
                type="email"
                {...registerEdit('email', { required: 'El correo es requerido' })}
                aria-invalid={!!errorsEdit.email}
              />
              {errorsEdit.email && (
                <p role="alert" className="text-[13px] text-destructive">{errorsEdit.email.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-role">Rol</Label>
              <Select
                id="edit-role"
                value={roleValue}
                onChange={(e) => setValueEdit('role', e.target.value as 'ADMIN' | 'CAJERO')}
              >
                <SelectItem value="ADMIN">{ROLE_LABELS.ADMIN}</SelectItem>
                <SelectItem value="CAJERO">{ROLE_LABELS.CAJERO}</SelectItem>
              </Select>
            </div>

            <fieldset className="flex flex-col gap-4 border-t pt-4">
              <legend className="sr-only">Cambiar contraseña</legend>
              <div>
                <p className="text-sm font-medium text-foreground">Cambiar contraseña</p>
                <p className="text-[13px] text-muted-foreground">Opcional. Déjala vacía para conservar la actual.</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-newPassword">Nueva contraseña</Label>
                <Input
                  id="edit-newPassword"
                  type="password"
                  autoComplete="new-password"
                  {...registerEdit('newPassword', PASSWORD_RULES)}
                  aria-invalid={!!errorsEdit.newPassword}
                  aria-describedby="edit-password-hint"
                />
                {errorsEdit.newPassword && (
                  <p role="alert" className="text-[13px] text-destructive">{errorsEdit.newPassword.message}</p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-confirmPassword">Confirmar contraseña</Label>
                <Input
                  id="edit-confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  {...registerEdit('confirmPassword', {
                    validate: (value) =>
                      value === getValuesEdit('newPassword') || 'Las contraseñas no coinciden',
                  })}
                  aria-invalid={!!errorsEdit.confirmPassword}
                />
                {errorsEdit.confirmPassword && (
                  <p role="alert" className="text-[13px] text-destructive">{errorsEdit.confirmPassword.message}</p>
                )}
              </div>

              <p id="edit-password-hint" className="text-[13px] text-muted-foreground">
                Al cambiarla se cierran todas las sesiones de este usuario; si es tu cuenta, tendrás que volver a
                iniciar sesión.
              </p>
            </fieldset>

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

  const roleValue = watchCreate('role')

  return (
    <Dialog open={state.open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nuevo usuario</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmitCreate(onSubmitCreate)} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-fullName">Nombre completo</Label>
            <Input
              id="create-fullName"
              {...registerCreate('fullName', { required: 'El nombre es requerido' })}
              aria-invalid={!!errorsCreate.fullName}
            />
            {errorsCreate.fullName && (
              <p role="alert" className="text-[13px] text-destructive">{errorsCreate.fullName.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-email">Correo electrónico</Label>
            <Input
              id="create-email"
              type="email"
              {...registerCreate('email', { required: 'El correo es requerido' })}
              aria-invalid={!!errorsCreate.email}
            />
            {errorsCreate.email && (
              <p role="alert" className="text-[13px] text-destructive">{errorsCreate.email.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-password">Contraseña</Label>
            <Input
              id="create-password"
              type="password"
              autoComplete="new-password"
              {...registerCreate('password', { required: 'La contraseña es requerida', ...PASSWORD_RULES })}
              aria-invalid={!!errorsCreate.password}
            />
            {errorsCreate.password && (
              <p role="alert" className="text-[13px] text-destructive">{errorsCreate.password.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="create-role">Rol</Label>
            <Select
              id="create-role"
              value={roleValue}
              onChange={(e) => setValueCreate('role', e.target.value as 'ADMIN' | 'CAJERO')}
            >
              <SelectItem value="ADMIN">{ROLE_LABELS.ADMIN}</SelectItem>
              <SelectItem value="CAJERO">{ROLE_LABELS.CAJERO}</SelectItem>
            </Select>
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

export default function UsersPage() {
  const { data: users, isLoading } = useUsers()
  const toggleMutation = useToggleUserActive()

  const [dialogState, setDialogState] = useState<DialogState>({ open: false, editing: null })

  function openCreate() {
    setDialogState({ open: true, editing: null })
  }

  function openEdit(user: User) {
    setDialogState({ open: true, editing: user })
  }

  function closeDialog() {
    setDialogState({ open: false, editing: null })
  }

  function handleToggleActive(user: User) {
    toggleMutation.mutate({ id: user.id, active: !user.active })
  }

  return (
    <div>
      <PageHeader
        title="Usuarios"
        description="Cuentas con acceso al panel. Los cajeros solo ven ventas, clientes e inventario."
        actions={
          <Button onClick={openCreate}>
            <Plus />
            Nuevo usuario
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Creado</TableHead>
              <TableHead className="w-28 text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-44" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                </TableRow>
              ))}

            {!isLoading && users?.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={6} className="p-0">
                  <EmptyState icon={Users} title="No hay usuarios registrados" />
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              users?.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium text-foreground">{user.fullName}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{user.email}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === 'ADMIN' ? 'brand' : 'secondary'}>
                      {ROLE_LABELS[user.role]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.active ? 'success' : 'secondary'} dot>
                      {user.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground"
                        onClick={() => openEdit(user)}
                        aria-label={`Editar ${user.fullName}`}
                      >
                        <Pencil />
                      </Button>
                      <Switch
                        checked={user.active}
                        onCheckedChange={() => handleToggleActive(user)}
                        disabled={toggleMutation.isPending}
                        aria-label={user.active ? `Desactivar ${user.fullName}` : `Activar ${user.fullName}`}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>

      {dialogState.open && (
        <UserDialog state={dialogState} onClose={closeDialog} />
      )}
    </div>
  )
}
