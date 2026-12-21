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
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/auth/store/auth.store'

interface AdminSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

interface NavItem {
  label: string
  to: string
  icon: React.ElementType
}

const sharedNavItems: NavItem[] = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard },
  { label: 'Nueva Venta', to: '/admin/sales/new', icon: ShoppingCart },
  { label: 'Mis Ventas', to: '/admin/sales/my', icon: Receipt },
  { label: 'Clientes', to: '/admin/customers', icon: Contact },
  // Cajero: solo consulta (el ajuste de stock se oculta en InventoryPage y el backend lo exige ADMIN)
  { label: 'Inventario', to: '/admin/inventory', icon: Warehouse },
]

const adminNavItems: NavItem[] = [
  { label: 'Todas las Ventas', to: '/admin/sales', icon: ClipboardList },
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
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

export function AdminSidebar({ collapsed }: AdminSidebarProps) {
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const isAdmin = user?.role === 'ADMIN'

  const navLinkClasses = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 px-3 py-2 mx-2 rounded-lg text-sm font-medium transition-colors',
      collapsed && 'justify-center',
      isActive
        ? 'bg-blue-50 text-blue-600 border-r-2 border-blue-600'
        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
    )

  return (
    <aside
      className={cn(
        'bg-white border-r border-gray-200 flex flex-col transition-all duration-300 shrink-0',
        collapsed ? 'w-[72px]' : 'w-64'
      )}
    >
      {/* Header */}
      <div className="h-16 flex items-center border-b border-gray-100 px-3 gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
          TM
        </div>
        {!collapsed && (
          <span className="font-montserrat font-bold text-base text-gray-900 truncate">
            TotalModa
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1">
          {sharedNavItems.map(({ label, to, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/admin'}
                className={navLinkClasses}
                title={collapsed ? label : undefined}
              >
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span>{label}</span>}
              </NavLink>
            </li>
          ))}
        </ul>

        {isAdmin && (
          <>
            <div className="mt-4 mb-1">
              <Separator />
              {!collapsed && (
                <p className="text-xs text-gray-400 px-3 py-2 uppercase tracking-wide">
                  Administración
                </p>
              )}
            </div>
            <ul className="space-y-1">
              {adminNavItems.map(({ label, to, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={navLinkClasses}
                    title={collapsed ? label : undefined}
                  >
                    <Icon size={18} className="shrink-0" />
                    {!collapsed && <span>{label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t border-gray-100 p-3">
        <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {user ? getInitials(user.fullName) : '?'}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.fullName}</p>
              <p className="text-xs text-gray-500 truncate">{user?.email}</p>
            </div>
          )}
        </div>
        {!collapsed && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-2 text-gray-500 justify-start gap-2"
            onClick={logout}
          >
            <LogOut size={16} />
            Salir
          </Button>
        )}
      </div>
    </aside>
  )
}
