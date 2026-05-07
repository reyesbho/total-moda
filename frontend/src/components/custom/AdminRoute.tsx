import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { useAuthStore } from '@/auth/store/auth.store'
import { checkAuthAction } from '@/auth/actions/checkAuth.action'

interface AdminRouteProps {
  children: React.ReactNode
}

export function AdminRoute({ children }: AdminRouteProps) {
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

  if (!token) return <Navigate to="/auth/login" replace />

  if (isError) return <Navigate to="/auth/login" replace />

  if (isLoading && !user) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return <>{children}</>
}
