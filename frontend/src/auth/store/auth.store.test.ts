import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { totalModaApi } from '@/api/totalModa.api'
import { useAuthStore } from './auth.store'
import { loginAction } from '@/auth/actions/login.action'
import { checkAuthAction } from '@/auth/actions/checkAuth.action'
import { toast } from 'sonner'
import type { User } from '@/interfaces'

vi.mock('@/auth/actions/login.action', () => ({ loginAction: vi.fn() }))
vi.mock('@/auth/actions/checkAuth.action', () => ({ checkAuthAction: vi.fn() }))
vi.mock('sonner', () => ({ toast: { warning: vi.fn(), success: vi.fn(), error: vi.fn() } }))

const admin: User = {
  id: 'u1',
  email: 'admin@test.com',
  fullName: 'Admin',
  role: 'ADMIN',
  active: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

/** Adaptador falso: responde con el status indicado y deja ver la petición enviada. */
function respondWith(status: number) {
  const seen: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = async (config) => {
    seen.push(config)
    const response = { data: {}, status, statusText: '', headers: {}, config }
    if (status >= 400) {
      throw new AxiosError('fallo', 'ERR_BAD_REQUEST', config, null, response)
    }
    return response
  }
  totalModaApi.defaults.adapter = adapter
  return seen
}

function signedIn() {
  localStorage.setItem('token', 'jwt-valido')
  useAuthStore.setState({ token: 'jwt-valido', user: admin, authStatus: 'Authenticated' })
}

beforeEach(() => {
  useAuthStore.setState({ token: null, user: null, authStatus: 'not-authenticated' })
})

describe('login / logout', () => {
  it('guarda el token y carga el usuario', async () => {
    vi.mocked(loginAction).mockResolvedValue({ token: 'nuevo-jwt' } as Awaited<ReturnType<typeof loginAction>>)
    vi.mocked(checkAuthAction).mockResolvedValue(admin)

    await useAuthStore.getState().login('admin@test.com', 'secreta-123')

    expect(loginAction).toHaveBeenCalledWith({ email: 'admin@test.com', password: 'secreta-123' })
    expect(localStorage.getItem('token')).toBe('nuevo-jwt')
    expect(useAuthStore.getState()).toMatchObject({ token: 'nuevo-jwt', user: admin, authStatus: 'Authenticated' })
  })

  it('con credenciales inválidas no deja sesión a medias', async () => {
    vi.mocked(loginAction).mockRejectedValue(new Error('401'))

    await expect(useAuthStore.getState().login('admin@test.com', 'mala')).rejects.toThrow()

    expect(localStorage.getItem('token')).toBeNull()
    expect(useAuthStore.getState().authStatus).toBe('not-authenticated')
  })

  it('logout borra el token y el usuario', () => {
    signedIn()

    useAuthStore.getState().logout()

    expect(localStorage.getItem('token')).toBeNull()
    expect(useAuthStore.getState()).toMatchObject({ token: null, user: null, authStatus: 'not-authenticated' })
  })
})

describe('cliente HTTP y sesión expirada', () => {
  it('envía el token como Bearer', async () => {
    signedIn()
    const seen = respondWith(200)

    await totalModaApi.get('/api/v1/auth/me')

    expect(seen[0].headers.Authorization).toBe('Bearer jwt-valido')
  })

  it('un 401 con token cierra la sesión y avisa una sola vez', async () => {
    signedIn()
    respondWith(401)

    await Promise.allSettled([totalModaApi.get('/api/v1/sales'), totalModaApi.get('/api/v1/products')])

    expect(useAuthStore.getState()).toMatchObject({ token: null, user: null, authStatus: 'not-authenticated' })
    expect(localStorage.getItem('token')).toBeNull()
    expect(toast.warning).toHaveBeenCalledTimes(1)
  })

  it('un 401 sin token (login fallido) no se trata como sesión expirada', async () => {
    respondWith(401)

    await expect(totalModaApi.post('/api/v1/auth/login', {})).rejects.toBeInstanceOf(AxiosError)

    expect(toast.warning).not.toHaveBeenCalled()
  })

  it('otros errores no cierran la sesión', async () => {
    signedIn()
    respondWith(403)

    await expect(totalModaApi.get('/api/v1/users')).rejects.toBeInstanceOf(AxiosError)

    expect(useAuthStore.getState().authStatus).toBe('Authenticated')
  })
})
