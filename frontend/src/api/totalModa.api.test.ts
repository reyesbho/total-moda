import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, type AxiosAdapter } from 'axios'
import { onUnauthorized, totalModaApi } from './totalModa.api'

// Contrato del interceptor por sí solo (sin el store de auth, que agrega su propia guarda).
function respondWith(status: number) {
  const adapter: AxiosAdapter = async (config) => {
    const response = { data: {}, status, statusText: '', headers: {}, config }
    if (status >= 400) throw new AxiosError('fallo', 'ERR_BAD_REQUEST', config, null, response)
    return response
  }
  totalModaApi.defaults.adapter = adapter
}

const handler = vi.fn()

beforeEach(() => {
  handler.mockReset()
  onUnauthorized(handler)
})

describe('interceptor de 401', () => {
  it('avisa cuando una petición autenticada recibe 401', async () => {
    localStorage.setItem('token', 'jwt-revocado')
    respondWith(401)

    await expect(totalModaApi.get('/api/v1/sales')).rejects.toBeInstanceOf(AxiosError)

    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('no avisa si la petición no llevaba token (p. ej. login con credenciales inválidas)', async () => {
    respondWith(401)

    await expect(totalModaApi.post('/api/v1/auth/login', {})).rejects.toBeInstanceOf(AxiosError)

    expect(handler).not.toHaveBeenCalled()
  })

  it('no avisa ante otros errores', async () => {
    localStorage.setItem('token', 'jwt')
    respondWith(403)

    await expect(totalModaApi.get('/api/v1/users')).rejects.toBeInstanceOf(AxiosError)

    expect(handler).not.toHaveBeenCalled()
  })
})
