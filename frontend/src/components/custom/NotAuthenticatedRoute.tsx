import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/auth/store/auth.store'
import { postLoginPath } from '@/auth/lib/redirect'

interface NotAuthenticatedRouteProps {
  children: React.ReactNode
}

export function NotAuthenticatedRoute({ children }: NotAuthenticatedRouteProps) {
  const authStatus = useAuthStore((s) => s.authStatus)
  const location = useLocation()

  if (authStatus === 'Authenticated') return <Navigate to={postLoginPath(location.state)} replace />

  return <>{children}</>
}
