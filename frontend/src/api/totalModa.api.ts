import axios from 'axios'

export const totalModaApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

totalModaApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Sesión expirada / revocada ─────────────────────────────────────────────
// El store de auth registra aquí qué hacer ante un 401 (se evita importarlo directamente,
// porque el store depende de actions que a su vez usan este cliente: dependencia circular).

let unauthorizedHandler: (() => void) | null = null

export function onUnauthorized(handler: () => void) {
  unauthorizedHandler = handler
}

totalModaApi.interceptors.response.use(
  (response) => response,
  (error) => {
    // Solo peticiones que llevaban token: un 401 del login (credenciales inválidas) no es sesión expirada
    const sentToken = Boolean(error?.config?.headers?.Authorization)
    if (error?.response?.status === 401 && sentToken) {
      unauthorizedHandler?.()
    }
    return Promise.reject(error)
  }
)
