import { create } from 'zustand'
import { toast } from 'sonner'
import { onUnauthorized } from '@/api/totalModa.api'
import type { User } from '@/interfaces'
import { loginAction } from '@/auth/actions/login.action'
import { checkAuthAction } from '@/auth/actions/checkAuth.action'

interface AuthStore {
  user: User | null
  token: string | null
  authStatus: 'checking' | 'Authenticated' | 'not-authenticated'
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  setUser: (user: User) => void
  onCheckFailed: () => void
}

export const useAuthStore = create<AuthStore>()((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  authStatus: localStorage.getItem('token') ? 'checking' : 'not-authenticated',
  login: async (email, password) => {
    const { token } = await loginAction({ email, password })
    localStorage.setItem('token', token)
    set({ token })
    const user = await checkAuthAction()
    set({ user, authStatus: 'Authenticated' })
  },
  logout: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null, authStatus: 'not-authenticated' })
  },
  setUser: (user) => set({ user, authStatus: 'Authenticated' }),
  onCheckFailed: () => {
    localStorage.removeItem('token')
    set({ user: null, token: null, authStatus: 'not-authenticated' })
  },
}))

// Un 401 en cualquier petición autenticada (token expirado o revocado) cierra la sesión local;
// AdminRoute redirige al login recordando la página actual. Varias peticiones pueden fallar a la
// vez: solo se avisa una vez, mientras todavía hay token.
onUnauthorized(() => {
  if (!useAuthStore.getState().token) return
  useAuthStore.getState().onCheckFailed()
  toast.warning('Tu sesión expiró. Vuelve a iniciar sesión.', { id: 'session-expired' })
})
