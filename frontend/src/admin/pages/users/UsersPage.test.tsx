import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import UsersPage from './UsersPage'
import { useCreateUser, useToggleUserActive, useUpdateUser, useUsers } from '@/admin/hooks/useUsers'
import type { User } from '@/interfaces'

vi.mock('@/admin/hooks/useUsers', () => ({
  useUsers: vi.fn(),
  useCreateUser: vi.fn(),
  useUpdateUser: vi.fn(),
  useToggleUserActive: vi.fn(),
}))

const cajero: User = {
  id: 'u-cajero',
  email: 'ventas1@test.com',
  fullName: 'Ventas Uno',
  role: 'CAJERO',
  active: true,
  createdAt: '2026-10-21T00:00:00Z',
  updatedAt: '2026-10-21T00:00:00Z',
}

const updateMutate = vi.fn()
const createMutate = vi.fn()

beforeEach(() => {
  vi.mocked(useUsers).mockReturnValue({ data: [cajero], isLoading: false } as unknown as ReturnType<typeof useUsers>)
  vi.mocked(useUpdateUser).mockReturnValue({ mutate: updateMutate, isPending: false } as unknown as ReturnType<
    typeof useUpdateUser
  >)
  vi.mocked(useCreateUser).mockReturnValue({ mutate: createMutate, isPending: false } as unknown as ReturnType<
    typeof useCreateUser
  >)
  vi.mocked(useToggleUserActive).mockReturnValue({ mutate: vi.fn(), isPending: false } as unknown as ReturnType<
    typeof useToggleUserActive
  >)
})

async function openEditDialog() {
  const user = userEvent.setup()
  render(<UsersPage />)
  await user.click(screen.getByRole('button', { name: `Editar ${cajero.fullName}` }))
  return { user, dialog: screen.getByRole('dialog') }
}

describe('UsersPage — editar usuario', () => {
  it('sin nueva contraseña no la envía', async () => {
    const { user, dialog } = await openEditDialog()

    await user.clear(within(dialog).getByLabelText('Nombre completo'))
    await user.type(within(dialog).getByLabelText('Nombre completo'), 'Ventas Renombrado')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }))

    expect(updateMutate).toHaveBeenCalledTimes(1)
    const payload = updateMutate.mock.calls[0][0]
    expect(payload).toEqual({ id: cajero.id, fullName: 'Ventas Renombrado', email: cajero.email, role: 'CAJERO' })
    expect(payload).not.toHaveProperty('password')
  })

  it('envía la nueva contraseña cuando coincide con la confirmación', async () => {
    const { user, dialog } = await openEditDialog()

    await user.type(within(dialog).getByLabelText('Nueva contraseña'), 'contraseña-nueva-1')
    await user.type(within(dialog).getByLabelText('Confirmar contraseña'), 'contraseña-nueva-1')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }))

    expect(updateMutate).toHaveBeenCalledTimes(1)
    expect(updateMutate.mock.calls[0][0]).toMatchObject({ id: cajero.id, password: 'contraseña-nueva-1' })
    expect(updateMutate.mock.calls[0][0]).not.toHaveProperty('confirmPassword')
    expect(updateMutate.mock.calls[0][0]).not.toHaveProperty('newPassword')
  })

  it('no envía si la confirmación no coincide', async () => {
    const { user, dialog } = await openEditDialog()

    await user.type(within(dialog).getByLabelText('Nueva contraseña'), 'contraseña-nueva-1')
    await user.type(within(dialog).getByLabelText('Confirmar contraseña'), 'otra-distinta-22')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }))

    expect(await within(dialog).findByText('Las contraseñas no coinciden')).toBeInTheDocument()
    expect(updateMutate).not.toHaveBeenCalled()
  })

  it('exige al menos 8 caracteres, igual que el backend', async () => {
    const { user, dialog } = await openEditDialog()

    await user.type(within(dialog).getByLabelText('Nueva contraseña'), 'corta7x')
    await user.type(within(dialog).getByLabelText('Confirmar contraseña'), 'corta7x')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }))

    expect(await within(dialog).findByText('Mínimo 8 caracteres')).toBeInTheDocument()
    expect(updateMutate).not.toHaveBeenCalled()
  })
})

describe('UsersPage — nuevo usuario', () => {
  it('exige contraseña de al menos 8 caracteres', async () => {
    const user = userEvent.setup()
    render(<UsersPage />)
    await user.click(screen.getByRole('button', { name: /Nuevo usuario/ }))
    const dialog = screen.getByRole('dialog')

    await user.type(within(dialog).getByLabelText('Nombre completo'), 'Cajero Nuevo')
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'nuevo@test.com')
    await user.type(within(dialog).getByLabelText('Contraseña'), '1234567')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }))

    expect(await within(dialog).findByText('Mínimo 8 caracteres')).toBeInTheDocument()
    expect(createMutate).not.toHaveBeenCalled()
  })
})
