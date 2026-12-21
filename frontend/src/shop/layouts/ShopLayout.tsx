import { useCallback, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Clock, MapPin, Menu, MessageCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet } from '@/components/ui/sheet'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn } from '@/lib/utils'
import { STORE_INFO, whatsappLink } from '@/config/store'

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
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        name="search"
        type="search"
        enterKeyHint="search"
        placeholder="Buscar prendas…"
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
    <header className="sticky top-0 z-50 w-full border-b bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="shop-container flex h-16 items-center justify-between gap-2">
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
          className="rounded-md font-montserrat text-xl font-bold tracking-tight transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          TotalModa
        </Link>

        <nav className="hidden h-full md:flex md:gap-8" aria-label="Navegación principal">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'relative flex h-full items-center text-sm font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:after:bg-ring',
                  'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full',
                  isActive ? 'text-foreground after:bg-brand' : 'text-muted-foreground hover:text-foreground'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <SearchForm className="hidden md:block" inputClassName="w-56 lg:w-72" />

          <div className="hidden items-center gap-2 md:flex">
            {!isAuthenticated && (
              <Button size="sm" variant="ghost" asChild>
                <Link to="/auth/login">Ingresar</Link>
              </Button>
            )}

            {canAccessAdmin && (
              <Button size="sm" variant="outline" asChild>
                <Link to="/admin">Ir al panel</Link>
              </Button>
            )}

            {isAuthenticated && (
              <Button size="sm" variant="ghost" onClick={logout}>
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
                    isActive ? 'bg-muted text-foreground' : 'text-muted-foreground'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex flex-col gap-2 border-t pt-6">
            {!isAuthenticated && (
              <Button variant="outline" asChild onClick={closeMenu}>
                <Link to="/auth/login">Ingresar</Link>
              </Button>
            )}
            {canAccessAdmin && (
              <Button variant="outline" asChild onClick={closeMenu}>
                <Link to="/admin">Ir al panel</Link>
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

const Footer: React.FC = () => {
  const whatsappHref = whatsappLink('Hola, tengo una pregunta sobre la tienda.')
  const hasStoreInfo = Boolean(STORE_INFO.address || STORE_INFO.hours || whatsappHref)

  const linkClass =
    'rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <footer className="mt-20 border-t bg-canvas">
      <div className="shop-container grid grid-cols-1 gap-10 py-12 sm:grid-cols-2 md:grid-cols-[1.5fr_1fr_1.5fr]">
        <div>
          <p className="font-montserrat text-base font-bold">{STORE_INFO.name}</p>
          <p className="mt-2 max-w-xs text-sm text-muted-foreground">
            Consulta el catálogo en línea y pruébate la ropa en la tienda.
          </p>
        </div>

        <nav aria-label="Enlaces del pie de página">
          <p className="mb-3 text-sm font-medium">Navegación</p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className={linkClass}>Inicio</Link>
            </li>
            <li>
              <Link to="/products" className={linkClass}>Catálogo</Link>
            </li>
          </ul>
        </nav>

        {hasStoreInfo && (
          <div>
            <p className="mb-3 text-sm font-medium">Visítanos</p>
            <ul className="space-y-3 text-sm text-muted-foreground">
              {STORE_INFO.address && (
                <li className="flex gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {STORE_INFO.mapsUrl ? (
                    <a href={STORE_INFO.mapsUrl} target="_blank" rel="noopener noreferrer" className={cn(linkClass, 'underline-offset-4 hover:underline')}>
                      {STORE_INFO.address}
                    </a>
                  ) : (
                    <span>{STORE_INFO.address}</span>
                  )}
                </li>
              )}
              {STORE_INFO.hours && (
                <li className="flex gap-2.5">
                  <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{STORE_INFO.hours}</span>
                </li>
              )}
              {whatsappHref && (
                <li className="flex gap-2.5">
                  <MessageCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={cn(linkClass, 'underline-offset-4 hover:underline')}>
                    Escríbenos por WhatsApp
                  </a>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="shop-container">
        <p className="border-t py-6 text-[13px] text-muted-foreground">
          © {new Date().getFullYear()} {STORE_INFO.name}. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  )
}

// ─── Layout ────────────────────────────────────────────────────────────────

const ShopLayout: React.FC = () => (
  <div className="flex min-h-svh flex-col bg-background">
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg focus:ring-2 focus:ring-ring"
    >
      Saltar al contenido
    </a>
    <Header />
    <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <Outlet />
    </main>
    <Footer />
  </div>
)

export default ShopLayout
