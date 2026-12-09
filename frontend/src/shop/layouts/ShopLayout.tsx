import { useCallback, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Menu, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet } from '@/components/ui/sheet'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn } from '@/lib/utils'

const NAV_LINKS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/products', label: 'Catálogo', end: false },
] as const

// ─── Search form ───────────────────────────────────────────────────────────

interface SearchFormProps {
  className?: string
  inputClassName?: string
  onSearch?: () => void
}

const SearchForm: React.FC<SearchFormProps> = ({ className, inputClassName, onSearch }) => {
  const navigate = useNavigate()

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const value = String(new FormData(e.currentTarget).get('search') ?? '').trim()
      navigate(value ? `/products?search=${encodeURIComponent(value)}` : '/products')
      onSearch?.()
    },
    [navigate, onSearch]
  )

  return (
    <form onSubmit={handleSubmit} className={cn('relative', className)} role="search">
      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
      <Input
        name="search"
        type="search"
        placeholder="Buscar..."
        className={cn('h-9 pl-9', inputClassName)}
        aria-label="Buscar productos"
      />
    </form>
  )
}

// ─── Header ────────────────────────────────────────────────────────────────

const Header: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const { user, authStatus, logout } = useAuthStore()

  const isAuthenticated = authStatus === 'Authenticated'
  const canAccessAdmin = isAuthenticated && (user?.role === 'ADMIN' || user?.role === 'CAJERO')

  return (
    <header className="sticky top-0 z-50 w-full border-b backdrop-blur bg-slate-50/95">
      <div className="h-16 container mx-auto px-4 lg:px-8 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden -ml-2"
          onClick={() => setMenuOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
        >
          <Menu className="h-5 w-5" />
        </Button>

        <Link
          to="/"
          className="font-montserrat text-xl font-bold tracking-tight hover:opacity-80 transition-opacity"
        >
          TotalModa
        </Link>

        <nav className="hidden md:flex space-x-8" aria-label="Navegación principal">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                `text-sm font-medium transition-colors hover:text-foreground/80 ${
                  isActive ? 'underline underline-offset-4' : 'text-foreground/60'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <SearchForm className="hidden md:block" inputClassName="w-56 lg:w-64" />

          <div className="hidden md:flex items-center gap-3">
            {!isAuthenticated && (
              <Button size="sm" asChild>
                <Link to="/auth/login">Ingresar</Link>
              </Button>
            )}

            {canAccessAdmin && (
              <Button size="sm" variant="destructive" asChild>
                <Link to="/admin">Admin</Link>
              </Button>
            )}

            {isAuthenticated && (
              <Button size="sm" variant="outline" onClick={logout}>
                Salir
              </Button>
            )}
          </div>

          {/* Mobile: acceso directo a la búsqueda (abre el menú con el buscador) */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden -mr-2"
            onClick={() => setMenuOpen(true)}
            aria-label="Buscar productos"
          >
            <Search className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Menú móvil */}
      <Sheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title="Menú"
        side="left"
        closeOnMediaQuery="(min-width: 768px)"
      >
        <div className="space-y-6">
          <SearchForm inputClassName="w-full h-10" onSearch={closeMenu} />

          <nav className="flex flex-col" aria-label="Navegación móvil">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={closeMenu}
                className={({ isActive }) =>
                  cn(
                    'rounded-md px-3 py-3 text-base font-medium transition-colors hover:bg-muted',
                    isActive ? 'bg-muted text-foreground' : 'text-foreground/70'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex flex-col gap-2 border-t pt-6">
            {!isAuthenticated && (
              <Button asChild onClick={closeMenu}>
                <Link to="/auth/login">Ingresar</Link>
              </Button>
            )}
            {canAccessAdmin && (
              <Button variant="destructive" asChild onClick={closeMenu}>
                <Link to="/admin">Admin</Link>
              </Button>
            )}
            {isAuthenticated && (
              <Button
                variant="outline"
                onClick={() => {
                  logout()
                  closeMenu()
                }}
              >
                Salir
              </Button>
            )}
          </div>
        </div>
      </Sheet>
    </header>
  )
}

// ─── Footer ────────────────────────────────────────────────────────────────

const Footer: React.FC = () => (
  <footer className="border-t py-12 px-4 mt-16">
    <div className="container mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
      <div>
        <p className="font-montserrat font-bold text-base">TotalModa</p>
        <p className="text-sm text-muted-foreground mt-2">Tu tienda de moda favorita</p>
      </div>

      <div>
        <p className="text-sm font-medium mb-3">Navegación</p>
        <ul className="space-y-2">
          <li>
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Inicio
            </Link>
          </li>
          <li>
            <Link to="/products" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Catálogo
            </Link>
          </li>
        </ul>
      </div>

      <div>
        <p className="text-sm font-medium mb-3">Información</p>
        <ul className="space-y-2">
          <li>
            <span className="text-sm text-muted-foreground">Acerca de</span>
          </li>
          <li>
            <span className="text-sm text-muted-foreground">Contacto</span>
          </li>
        </ul>
      </div>

      <div>
        <p className="text-sm font-medium mb-3">Legal</p>
        <ul className="space-y-2">
          <li>
            <span className="text-sm text-muted-foreground">Privacidad</span>
          </li>
          <li>
            <span className="text-sm text-muted-foreground">Términos</span>
          </li>
        </ul>
      </div>
    </div>

    <div className="container mx-auto border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
      © 2026 TotalModa. Todos los derechos reservados.
    </div>
  </footer>
)

// ─── Layout ────────────────────────────────────────────────────────────────

const ShopLayout: React.FC = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main>
      <Outlet />
    </main>
    <Footer />
  </div>
)

export default ShopLayout
