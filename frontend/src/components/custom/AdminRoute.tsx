import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useAuthStore } from '@/auth/store/auth.store'
import { checkAuthAction } from '@/auth/actions/checkAuth.action'

interface AdminRouteProps {
  children: React.ReactNode
}

export function AdminRoute({ children }: AdminRouteProps) {
  const location = useLocation()
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const onCheckFailed = useAuthStore((s) => s.onCheckFailed)

  const { data, isLoading, isError } = useQuery({
    queryKey: ['auth', 'check'],
    queryFn: checkAuthAction,
    enabled: !!token,
    retry: false,
    refetchInterval: 90_000,
    refetchOnWindowFocus: true,
    staleTime: 1000 * 60 * 5,
  })

  useEffect(() => {
    if (data) setUser(data)
  }, [data, setUser])

  useEffect(() => {
    if (isError) onCheckFailed()
  }, [isError, onCheckFailed])

  // Recuerda la página actual para volver a ella después de iniciar sesión
  const loginRedirect = <Navigate to="/auth/login" replace state={{ from: location.pathname + location.search }} />

  if (!token) return loginRedirect

  if (isError) return loginRedirect

  if (isLoading && !user) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-canvas" role="status">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Verificando tu sesión…</p>
      </div>
    )
  }

  return <>{children}</>
}
