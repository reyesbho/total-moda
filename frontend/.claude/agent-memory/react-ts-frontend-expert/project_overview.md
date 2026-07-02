---
name: TotalModa Frontend — Project Overview
description: Stack, dominios, estado del proyecto, decisiones arquitectónicas y patrones establecidos
type: project
---

**TotalModa Frontend** — sistema de gestión para tienda de ropa con catálogo público online.

## Stack
- React 19, TypeScript 5 strict, Vite 6
- React Router 7 (createHashRouter — hash-based, rutas con `/#/`)
- Zustand 5 (auth store), TanStack Query 5 (data fetching)
- React Hook Form 7, Tailwind CSS v4 (via `@tailwindcss/vite`, sin config file)
- shadcn/Radix UI, Axios, Sonner (toasts), lucide-react
- Path alias: `@/` → `src/`

## Dominios
- `src/auth/` — store Zustand, actions login/checkAuth, LoginPage, AuthLayout
- `src/shop/` — catálogo público (Fase 3 implementada)
- `src/admin/` — panel de gestión (Fase 5 en curso: AdminLayout + Dashboard implementados)
- `src/components/ui/` — componentes shadcn: button, card, input, label, separator, radio-group, skeleton, badge, table, textarea, select, switch, dialog, checkbox

## Patrones establecidos
- **Data fetching:** action (async pura) + hook (useQuery/useMutation). Actions en `dominio/actions/`, hooks en `dominio/hooks/`
- **Lazy loading:** todas las páginas y layouts son `lazy()` + `<Suspense fallback={null}>`
- **Rutas protegidas:** AdminRoute (valida token + rol via checkAuth), NotAuthenticatedRoute (redirige a /admin si ya autenticado)
- **Estilos:** acromático en shop (primary = negro), colores saturados solo en admin; `font-montserrat` para logo y hero H1
- **Moneda:** `currencyFormatter()` de `@/lib/utils` para precios MXN
- **Componentes UI:** patrón shadcn — CVA + forwardRef + cn()

## API pública (sin auth)
```
GET /api/v1/public/products?page=0&size=20&categoryId=&brandId=&search=  → Page<ProductSummary>
GET /api/v1/public/products/:id  → ProductDetail
GET /api/v1/public/categories    → Category[]
GET /api/v1/public/brands        → Brand[]
```
Errores: RFC 9457 ProblemDetail `{ type, title, status, detail, instance }`

## Estado Fase 3 (shop) — completado
- ShopLayout con Header sticky + Footer
- ProductCard, FilterSidebar (categoría + marca), ProductsGrid (paginación con ellipsis)
- HomePage (hero + nuevos ingresos), ProductsPage (filtros en URL params), ProductDetailPage (galería, variantes, related)
- Router actualizado con todas las rutas shop + NotAuthenticatedRoute en /auth

## Estado Fase 5 (admin layout + dashboard) — completado
- `src/components/ui/table.tsx` — Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableCaption
- `src/admin/components/AdminSidebar.tsx` — sidebar colapsable (w-64 / w-[72px]), nav por rol (ADMIN/CAJERO), NavLink activo con border-r-2 border-blue-600
- `src/admin/components/AdminHeader.tsx` — toggle sidebar, avatar con iniciales, Badge de rol
- `src/admin/layouts/AdminLayout.tsx` — estado collapsed en layout, Outlet en main
- `src/admin/actions/getDashboardStats.action.ts` — GET /api/v1/reports/dashboard
- `src/admin/actions/getRecentSales.action.ts` — getRecentSalesAction (ADMIN) + getMyRecentSalesAction (CAJERO)
- `src/admin/hooks/useDashboard.tsx` — staleTime: 60_000
- `src/admin/hooks/useRecentSales.tsx` — key: ['sales', 'recent', role]
- `src/admin/pages/DashboardPage.tsx` — StatCards (4 para ADMIN, 2 para CAJERO), Top productos (solo ADMIN), Últimas ventas
- Router actualizado: DashboardPage como index child de /admin

## Estado Fase 7 (admin ventas) — completado
- `src/admin/actions/sales/`: createSale, getSale, getSales (getSalesAction/getMySalesAction), saleItemActions (addSaleItemAction/removeSaleItemAction), saleLifecycle (completeSaleAction/cancelSaleAction/returnSaleAction), searchVariants (searchVariantBySkuAction/searchProductsAction)
- `src/admin/hooks/useSale.tsx` — queryKey: ['sale', id]
- `src/admin/hooks/useSales.tsx` — queryKey: ['sales', role, { status, page, size }]; ADMIN→getSalesAction, CAJERO→getMySalesAction
- `src/admin/hooks/useSaleMutations.tsx` — useCreateSale(onCreated), useAddSaleItem, useRemoveSaleItem, useCompleteSale, useCancelSale, useReturnSale
- `src/admin/pages/sales/POSPage.tsx` — rediseñado (2026-07-02) a interfaz única: método de pago + notas siempre visibles arriba, escaneo/búsqueda + tabla de ítems + panel resumen en una sola vista, sin step 'setup'/'items'. Normalizado visualmente (2026-07-02, mismo día) — ver [[feedback_admin_visual_consistency]]
- `src/admin/pages/sales/SalesListPage.tsx` — sirve /admin/sales (ADMIN) y /admin/sales/my (CAJERO), detecta ruta con useLocation().pathname
- `src/admin/pages/sales/SaleDetailPage.tsx` — info + ítems read-only + acciones según status/role (devolución solo ADMIN+COMPLETED)
- Router: sales/new, sales/my, sales, sales/:id (en ese orden para evitar conflictos con :id)

**Decisiones clave Fase 7:**
- useCreateSale recibe callback `onCreated(saleId)` en lugar de useNavigate interno — el componente controla el step y el saleId local
- useCancelSale recibe `role` como parámetro para decidir destino de navegación (sales vs sales/my)
- SalesListPage detecta `/my` con `pathname.endsWith('/my')` y también lee `role` del store — ambas condiciones para mostrar columna Cajero
- POSPage mantiene saleId en estado local; useSale(saleId) refetch automático tras mutations via invalidateQueries

## Estado Fase 6 (admin productos) — completado
- `src/components/ui/`: textarea, select (nativo + SelectItem), switch (CSS puro, no forwardRef), dialog (HTML nativo + Context), checkbox (Radix)
- `src/components/custom/ConfirmDialog.tsx` — componente compartido reutilizable
- `src/admin/actions/products/`: getAdminProducts, getAdminProductDetail, createProduct, updateProduct, deleteProduct, variantActions, imageActions
- `src/admin/actions/catalog/`: getCategories, getSubcategories (param categoryId?), getBrands
- `src/admin/hooks/`: useAdminProducts, useAdminProductDetail, useAdminCatalogMeta (staleTime: Infinity), useProductMutations
- `src/admin/pages/products/ProductsListPage.tsx` — tabla paginada con debounce search, ConfirmDialog para eliminar
- `src/admin/pages/products/ProductFormPage.tsx` — create/edit mode, VariantDialog inline, pending state para create mode
- Router actualizado: products, products/new, products/:id/edit como children de /admin

**Decisiones clave Fase 6:**
- Switch: componente controlado sin forwardRef (es stateful por naturaleza)
- Dialog: HTML nativo sin Radix (simplicidad), Context para comunicar open/close entre compound components
- Select: nativo sin Radix (simplicidad), SelectItem como alias de `<option>` con forwardRef
- ProductFormPage: en modo creación, variantes e imágenes van a estado local (pendingVariants/pendingImages) y se crean en serie tras POST /products
- useAdminCatalogMeta: subcategories cambia su queryKey según categoryId para re-fetch automático al cambiar categoría
- VariantDialog: usa `useForm` con `defaultValues` del initial prop; switch de "activo" requiere watch para reflejar estado real (pendiente mejora si el usuario reporta issue)

**Decisión clave POSPage (2026-07-02) — creación perezosa de la venta:**
El backend (`POST /api/v1/sales`) exige `paymentMethod` al crear y no tiene endpoint para actualizarlo después (tampoco `notes`) — ver `api-spec.md` sección "Módulo: Ventas". Para lograr una sola pantalla sin un paso previo de "crear venta": el draft se crea automáticamente (`useCreateSale`) en el primer intento de agregar un producto (escaneo o búsqueda), usando el `paymentMethod`/`notes` elegidos hasta ese momento. Patrón `queueOrAdd(variantId, label)`: si `saleId` ya existe, llama `addItem.mutate` directo; si no, guarda el ítem en estado `pendingAdd` y dispara `createSale.mutate` — un `useEffect` con deps `[saleId, pendingAdd]` agrega el ítem en cuanto `saleId` se popula (el hook `useAddSaleItem(saleId)` se recrea cada render ya enlazado al nuevo id, por eso no hace falta más sincronización). Una vez que `saleId` existe, el selector de método de pago y las notas se deshabilitan visualmente (con nota de por qué) — la única forma de cambiarlos es cancelar la venta (`useCancelSale`) y empezar de nuevo. No se modificaron `useSaleMutations.tsx` ni `useSale.tsx`.

**Dirección visual POSPage (histórico, revertido el mismo día):** se probó una dirección audaz de "herramienta operativa" — borde grueso `border-2 border-gray-900` + ring ámbar en el input de escaneo, panel de resumen tipo "till display" oscuro (`bg-gray-950`) con total en verde esmeralda glow (`text-shadow`), chips de pago con fondo sólido por color (CASH=emerald, CARD=blue, CHECK=violet), botón "Completar venta" en `bg-emerald-600` custom. El usuario pidió normalizarlo — ver [[feedback_admin_visual_consistency]] para el patrón que reemplazó esto y por qué.

**Why:** Contexto para retomar trabajo en futuras sesiones sin re-explorar la base de código.
**How to apply:** Al iniciar una nueva tarea, verificar si el dominio (shop/admin) ya existe y qué patrones usar.
