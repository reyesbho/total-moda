import { Link, Outlet } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/auth/store/auth.store'
import type { User } from '@/interfaces'

interface RequireRoleProps {
  roles: User['role'][]
  children?: React.ReactNode
}

/**
 * Restringe un grupo de rutas del panel por rol. El backend ya rechaza las acciones,
 * pero sin esto un cajero podía abrir la página escribiendo la URL y ver errores.
 * Se usa dentro de AdminRoute, así que el usuario ya está cargado.
 */
export function RequireRole({ roles, children }: RequireRoleProps) {
  const role = useAuthStore((s) => s.user?.role)

  if (!role || !roles.includes(role)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <ShieldAlert className="h-12 w-12 text-muted-foreground" strokeWidth={1.5} />
        <div>
          <h1 className="text-xl font-semibold">Acceso restringido</h1>
          <p className="mt-1 text-sm text-muted-foreground">Esta sección está disponible solo para administradores.</p>
        </div>
        <Button asChild variant="outline">
          <Link to="/admin">Volver al dashboard</Link>
        </Button>
      </div>
    )
  }

  return children ?? <Outlet />
}
