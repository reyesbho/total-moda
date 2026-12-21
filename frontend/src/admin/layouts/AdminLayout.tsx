import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AdminNav, AdminSidebar, AdminUserCard } from '@/admin/components/AdminSidebar'
import { AdminHeader } from '@/admin/components/AdminHeader'
import { Sheet } from '@/components/ui/sheet'

const COLLAPSED_KEY = 'tm.admin.sidebar-collapsed'

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === '1')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()

  // El scroll vive en <main>, no en la ventana: al cambiar de pantalla se vuelve arriba.
  useLayoutEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [pathname])

  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => {
      localStorage.setItem(COLLAPSED_KEY, c ? '0' : '1')
      return !c
    })
  }, [])

  const closeMobileNav = useCallback(() => setMobileNavOpen(false), [])

  return (
    <div className="flex h-svh overflow-hidden bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg focus:ring-2 focus:ring-ring"
      >
        Saltar al contenido
      </a>

      <AdminSidebar collapsed={collapsed} />

      <Sheet
        open={mobileNavOpen}
        onOpenChange={setMobileNavOpen}
        title="Menú"
        side="left"
        className="w-72"
        closeOnMediaQuery="(min-width: 1024px)"
      >
        <div className="flex h-full flex-col">
          <div className="flex-1 px-1">
            <AdminNav onNavigate={closeMobileNav} />
          </div>
          <div className="mt-6 border-t pt-4">
            <AdminUserCard />
          </div>
        </div>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          mobileNavOpen={mobileNavOpen}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />
        <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">
          <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
