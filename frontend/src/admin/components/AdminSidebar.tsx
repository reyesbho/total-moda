import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Contact,
  ClipboardList,
  Package,
  Layers,
  Tag,
  Warehouse,
  TicketPercent,
  BarChart3,
  Users,
  LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/auth/store/auth.store'
import { BrandMark } from '@/components/custom/BrandMark'
import { ROLE_LABELS } from '@/constants/roles'

interface NavItem {
  label: string
  to: string
  icon: React.ElementType
  end?: boolean
}

// Mantener en sincronía con los RequireRole de src/router/index.tsx
const sharedNavItems: NavItem[] = [
  { label: 'Panel de control', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Nueva venta', to: '/admin/sales/new', icon: ShoppingCart },
  { label: 'Mis ventas', to: '/admin/sales/my', icon: Receipt },
  { label: 'Clientes', to: '/admin/customers', icon: Contact },
  // Cajero: solo consulta (el ajuste de stock se oculta en InventoryPage y el backend lo exige ADMIN)
  { label: 'Inventario', to: '/admin/inventory', icon: Warehouse },
]

const adminNavItems: NavItem[] = [
  { label: 'Todas las ventas', to: '/admin/sales', icon: ClipboardList, end: true },
  { label: 'Productos', to: '/admin/products', icon: Package },
  { label: 'Categorías', to: '/admin/categories', icon: Layers },
  { label: 'Marcas', to: '/admin/brands', icon: Tag },
  { label: 'Descuentos', to: '/admin/discounts', icon: TicketPercent },
  { label: 'Reportes', to: '/admin/reports', icon: BarChart3 },
  { label: 'Usuarios', to: '/admin/users', icon: Users },
]

function getInitials(fullName: string): string {
  return fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

interface AdminNavProps {
  collapsed?: boolean
  /** Se llama al elegir un destino (cierra el menú móvil). */
  onNavigate?: () => void
}

/** Navegación del panel: la misma lista en la barra lateral de escritorio y en el menú móvil. */
export function AdminNav({ collapsed = false, onNavigate }: AdminNavProps) {
  const isAdmin = useAuthStore((s) => s.user?.role === 'ADMIN')

  const renderItem = ({ label, to, icon: Icon, end }: NavItem) => (
    <li key={to}>
      <NavLink
        to={to}
        end={end}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        className={({ isActive }) =>
          cn(
            'group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-sm transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            collapsed && 'justify-center px-0',
            isActive
              ? 'bg-muted font-medium text-foreground before:absolute before:inset-y-2 before:-left-3 before:w-[3px] before:rounded-r-full before:bg-brand'
              : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
          )
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              className={cn('size-[18px] shrink-0', isActive ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground')}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{label}</span>}
          </>
        )}
      </NavLink>
    </li>
  )

  return (
    <nav aria-label="Panel de administración" className="space-y-6">
      <ul className="space-y-0.5">{sharedNavItems.map(renderItem)}</ul>

      {isAdmin && (
        <div>
          {collapsed ? (
            <div className="mx-2 mb-3 border-t" role="separator" />
          ) : (
            <p className="mb-1.5 px-2.5 text-xs font-medium text-muted-foreground" id="nav-admin-heading">
              Administración
            </p>
          )}
          <ul className="space-y-0.5" aria-labelledby={collapsed ? undefined : 'nav-admin-heading'}>
            {adminNavItems.map(renderItem)}
          </ul>
        </div>
      )}
    </nav>
  )
}

/** Usuario en sesión + salir. */
export function AdminUserCard({ collapsed = false }: { collapsed?: boolean }) {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  return (
    <div className={cn('flex items-center gap-3', collapsed && 'flex-col gap-2')}>
      <div
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-foreground"
        title={collapsed ? user?.fullName : undefined}
        aria-hidden="true"
      >
        {user ? getInitials(user.fullName) : '?'}
      </div>
      {!collapsed && (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{user?.fullName}</p>
          <p className="truncate text-xs text-muted-foreground">{user ? ROLE_LABELS[user.role] : ''}</p>
        </div>
      )}
      <button
        type="button"
        onClick={logout}
        className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  )
}

interface AdminSidebarProps {
  collapsed: boolean
}

/** Barra lateral de escritorio (≥ lg). En pantallas menores la navegación vive en un Sheet. */
export function AdminSidebar({ collapsed }: AdminSidebarProps) {
  return (
    <aside
      className={cn(
        'hidden shrink-0 flex-col border-r bg-card transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[68px]' : 'w-60'
      )}
    >
      <div className={cn('flex h-14 shrink-0 items-center border-b px-4', collapsed && 'justify-center px-0')}>
        <BrandMark withWordmark={!collapsed} />
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <AdminNav collapsed={collapsed} />
      </div>

      <div className={cn('border-t p-3', collapsed && 'px-2')}>
        <AdminUserCard collapsed={collapsed} />
      </div>
    </aside>
  )
}
