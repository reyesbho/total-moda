import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { RequireRole } from './RequireRole'
import { useAuthStore } from '@/auth/store/auth.store'
import type { User } from '@/interfaces'

function signInAs(role: User['role'] | null) {
  useAuthStore.setState({
    user: role
      ? { id: 'u1', email: 'x@test.com', fullName: 'X', role, active: true, createdAt: '', updatedAt: '' }
      : null,
  })
}

function renderAdminOnlyRoute() {
  render(
    <MemoryRouter initialEntries={['/admin/users']}>
      <Routes>
        <Route element={<RequireRole roles={['ADMIN']} />}>
          <Route path="/admin/users" element={<p>Gestión de usuarios</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireRole', () => {
  beforeEach(() => signInAs(null))

  it('muestra la página al rol permitido', () => {
    signInAs('ADMIN')
    renderAdminOnlyRoute()

    expect(screen.getByText('Gestión de usuarios')).toBeInTheDocument()
  })

  it('bloquea a un cajero que entra por URL', () => {
    signInAs('CAJERO')
    renderAdminOnlyRoute()

    expect(screen.queryByText('Gestión de usuarios')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Acceso restringido' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver al dashboard' })).toHaveAttribute('href', '/admin')
  })

  it('bloquea si todavía no hay usuario cargado', () => {
    renderAdminOnlyRoute()

    expect(screen.getByRole('heading', { name: 'Acceso restringido' })).toBeInTheDocument()
  })
})
