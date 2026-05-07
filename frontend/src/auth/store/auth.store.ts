import { create } from 'zustand'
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
