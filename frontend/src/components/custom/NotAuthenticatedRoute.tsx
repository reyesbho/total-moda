import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/auth/store/auth.store'

interface NotAuthenticatedRouteProps {
  children: React.ReactNode
}

export function NotAuthenticatedRoute({ children }: NotAuthenticatedRouteProps) {
  const authStatus = useAuthStore((s) => s.authStatus)

  if (authStatus === 'Authenticated') return <Navigate to="/admin" replace />

  return <>{children}</>
}
