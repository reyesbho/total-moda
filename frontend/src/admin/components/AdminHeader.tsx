import { Link, useLocation } from 'react-router-dom'
import { ExternalLink, Menu, PanelLeft, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/custom/BrandMark'

interface AdminHeaderProps {
  collapsed: boolean
  onToggleCollapsed: () => void
  mobileNavOpen: boolean
  onOpenMobileNav: () => void
}

export function AdminHeader({ collapsed, onToggleCollapsed, mobileNavOpen, onOpenMobileNav }: AdminHeaderProps) {
  const { pathname } = useLocation()
  const onPos = pathname.startsWith('/admin/sales/new')

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-card px-3 sm:px-4">
      {/* Móvil / tablet: abre el menú lateral */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMobileNav}
        aria-label="Abrir menú"
        aria-expanded={mobileNavOpen}
      >
        <Menu className="size-5" />
      </Button>
      <Link to="/admin" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden">
        <BrandMark withWordmark />
      </Link>

      {/* Escritorio: contrae o expande la barra lateral */}
      <Button
        variant="ghost"
        size="icon-sm"
        className="hidden text-muted-foreground lg:inline-flex"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
        aria-expanded={!collapsed}
        title={collapsed ? 'Expandir menú' : 'Contraer menú'}
      >
        <PanelLeft />
      </Button>

      <div className="flex-1" />

      <Button variant="ghost" size="sm" className="hidden text-muted-foreground sm:inline-flex" asChild>
        <Link to="/" target="_blank" rel="noopener">
          Ver tienda
          <ExternalLink className="size-3.5" aria-hidden="true" />
          <span className="sr-only">(se abre en una pestaña nueva)</span>
        </Link>
      </Button>

      {/* Acceso directo a la tarea más frecuente del cajero */}
      {!onPos && (
        <Button size="sm" asChild>
          <Link to="/admin/sales/new">
            <Plus />
            Nueva venta
          </Link>
        </Button>
      )}
    </header>
  )
}
