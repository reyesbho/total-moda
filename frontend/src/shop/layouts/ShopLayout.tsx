import { useCallback, useRef } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuthStore } from '@/auth/store/auth.store'

// ─── Header ────────────────────────────────────────────────────────────────

const Header: React.FC = () => {
  const navigate = useNavigate()
  const searchRef = useRef<HTMLInputElement>(null)
  const { user, authStatus, logout } = useAuthStore()

  const isAuthenticated = authStatus === 'Authenticated'
  const canAccessAdmin = isAuthenticated && (user?.role === 'ADMIN' || user?.role === 'CAJERO')

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const value = searchRef.current?.value.trim()
      if (value) {
        navigate(`/products?search=${encodeURIComponent(value)}`)
      } else {
        navigate('/products')
      }
    },
    [navigate]
  )

  return (
    <header className="sticky top-0 z-50 w-full border-b backdrop-blur bg-slate-50/95">
      <div className="h-16 container mx-auto px-4 lg:px-8 flex items-center justify-between">
        <Link
          to="/"
          className="font-montserrat text-xl font-bold tracking-tight hover:opacity-80 transition-opacity"
        >
          TotalModa
        </Link>

        <nav className="hidden md:flex space-x-8" aria-label="Navegación principal">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `text-sm font-medium transition-colors hover:text-foreground/80 ${
                isActive ? 'underline underline-offset-4' : 'text-foreground/60'
              }`
            }
          >
            Inicio
          </NavLink>
          <NavLink
            to="/products"
            className={({ isActive }) =>
              `text-sm font-medium transition-colors hover:text-foreground/80 ${
                isActive ? 'underline underline-offset-4' : 'text-foreground/60'
              }`
            }
          >
            Catálogo
          </NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <form onSubmit={handleSearch} className="relative hidden sm:block">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              ref={searchRef}
              type="search"
              placeholder="Buscar..."
              className="w-64 h-9 pl-9"
              aria-label="Buscar productos"
            />
          </form>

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
      </div>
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
