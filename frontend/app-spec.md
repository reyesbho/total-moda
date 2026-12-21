# App Specification — TotalModa Frontend

**Stack:** React 19 · TypeScript 5 · Vite 7 · React Router 7 (hash) · Zustand · TanStack Query · React Hook Form · Tailwind CSS v4 · shadcn/Radix UI

---

## 1. Dominios y rutas

```
/#/                    → ShopLayout
/#/auth                → AuthLayout          (lazy, bloqueado si autenticado)
/#/admin               → AdminLayout         (lazy, requiere auth + rol ADMIN/CAJERO)
*                      → redirect /#/
```

---

## 2. Dominio: Shop (público)

### 2.1 Páginas

| Ruta | Componente | Descripción |
|------|-----------|-------------|
| `/#/` | `HomePage` | Hero + grilla de productos destacados (sin filtros) |
| `/#/products` | `ProductsPage` | Catálogo completo con filtros y paginación |
| `/#/products/:id` | `ProductDetailPage` | Detalle de producto con variantes e imágenes |

### 2.2 ShopLayout

```
ShopLayout
  ├── Header          (sticky, h-16)
  │     ├── Logo (font-montserrat)
  │     ├── Nav: Inicio · Catálogo
  │     ├── SearchBar (w-64, icono Search, abre /products?search=...)
  │     ├── Button "Ingresar"   → /#/auth/login   (si no autenticado)
  │     ├── Button "Admin"      → /#/admin         (si rol ADMIN/CAJERO)
  │     └── Button "Salir"                          (si autenticado)
  ├── <Outlet />
  └── Footer
        ├── col 1: Logo + descripción breve
        ├── col 2: Navegación (Inicio, Catálogo)
        ├── col 3: Información (Acerca de, Contacto)
        └── col 4: Legal (Privacidad, Términos)
```

### 2.3 HomePage

```
HomePage
  ├── Jumbotron/Hero
  │     ├── h1: "Descubre tu estilo"  (text-4xl lg:text-5xl font-montserrat)
  │     ├── p:  subtítulo             (text-xl text-muted-foreground)
  │     └── Button "Ver catálogo" → /products  (variant="default" size="lg")
  └── Sección "Últimos productos"
        ├── h2: "Nuevos ingresos"  (text-3xl font-light)
        └── ProductsGrid (primeros 8, sin filtros, sin paginación)
```

**API:** `GET /api/v1/public/products?size=8`

### 2.4 ProductsPage

```
ProductsPage
  ├── Jumbotron pequeño (py-2, título "Catálogo")
  └── ProductsGrid
        ├── Toolbar
        │     ├── "X productos encontrados"  (text-sm text-muted-foreground)
        │     ├── Toggle grid/list
        │     └── Button "Filtros" (mobile only)
        ├── FilterSidebar (w-64, hidden lg:block)
        │     ├── Sección "Categoría"   (RadioGroup de categorías)
        │     ├── Sección "Subcategoría" (RadioGroup, filtrada por categoría)
        │     ├── Sección "Marca"       (RadioGroup de marcas)
        │     └── Button "Limpiar filtros"
        └── Grid (grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6)
              └── ProductCard × N
              └── Pagination (next/prev + páginas)
```

**API:**
- `GET /api/v1/public/products?page=0&size=20&categoryId=&subcategoryId=&brandId=&search=`
- `GET /api/v1/public/categories` (público, sin auth — para el FilterSidebar)
- `GET /api/v1/public/brands` (público, sin auth — para el FilterSidebar)

**Estado URL:** `?page=&categoryId=&subcategoryId=&brandId=&search=` sincronizados con `useSearchParams`.

### 2.5 ProductDetailPage

```
ProductDetailPage
  ├── Breadcrumb: Inicio > Catálogo > {nombre}
  ├── Grid 2 columnas (lg)
  │     ├── col-1: Galería de imágenes
  │     │     ├── Imagen principal (aspect-square, object-cover, rounded-xl)
  │     │     └── Thumbnails (fila horizontal, click cambia principal)
  │     └── col-2: Información
  │           ├── Categoría/Subcategoría (text-xs uppercase text-muted-foreground)
  │           ├── h1: nombre producto (text-3xl font-light)
  │           ├── Marca (si existe)
  │           ├── Precio (font-semibold text-2xl)
  │           ├── Descripción (text-sm text-muted-foreground)
  │           ├── Selector de variante
  │           │     ├── "Talla" label + grid tallas (Button outline/default)
  │           │     └── "Color" label + grid colores (swatches o buttons)
  │           └── Nota: "Disponible solo en tienda física"
  └── Sección "Más productos" (4 cards, misma subcategoría)
```

**API:** `GET /api/v1/public/products/:id`

---

## 3. Dominio: Auth

### 3.1 Páginas

| Ruta | Componente |
|------|-----------|
| `/#/auth/login` | `LoginPage` |

### 3.2 AuthLayout

```
flex min-h-svh items-center justify-center bg-muted p-6 md:p-10
  └── w-full max-w-sm md:max-w-3xl
        └── <Outlet />
```

### 3.3 LoginPage

```
Card overflow-hidden p-0
  └── CardContent grid p-0 md:grid-cols-2
        ├── form p-6 md:p-8
        │     ├── Logo + h1 "Ingresar"
        │     ├── Input "Email"     (type="email", validación RHF)
        │     ├── Input "Contraseña" (type="password")
        │     ├── Mensaje de error global (text-destructive)
        │     └── Button "Ingresar" w-full (loading state)
        └── div bg-muted hidden md:block  (imagen decorativa / ilustración)
```

**API:** `POST /api/v1/auth/login` → guarda `token` en Zustand + localStorage → redirige a `/#/admin`.

**Validación RHF:**
- `email`: requerido, formato email
- `password`: requerido

---

## 4. Dominio: Admin

### 4.1 Acceso y roles

| Rol | Páginas permitidas |
|-----|-------------------|
| `ADMIN` | Todas |
| `CAJERO` | Dashboard, Ventas (POS + historial), Inventario (consulta), Clientes (alta, abonos, consulta — no edición ni ajustes manuales) |

### 4.2 AdminLayout

```
bg-gray-50 flex h-screen overflow-hidden
  ├── AdminSidebar
  └── div flex-1 flex-col overflow-hidden
        ├── AdminHeader
        └── main overflow-y-auto p-6
              └── <Outlet />
```

### 4.3 AdminSidebar

```
AdminSidebar (bg-white border-r, toggle w-64 ↔ w-18, transition-all duration-300)
  ├── Logo / Nombre app (colapsable)
  ├── Nav items
  │     ADMIN + CAJERO:
  │       Dashboard           (LayoutDashboard)
  │       Nueva Venta (POS)   (ShoppingCart)
  │       Mis Ventas          (Receipt)
  │       Clientes            (Contact)
  │     Solo ADMIN:
  │       Todas las Ventas    (ClipboardList)
  │       Productos           (Package)
  │       Categorías          (Layers)
  │       Marcas              (Tag)
  │       Inventario          (Warehouse)
  │       Descuentos          (TicketPercent)
  │       Reportes            (BarChart3)
  │       Usuarios            (Users)
  └── Footer: avatar + nombre usuario + Button logout
```

Ítem activo: `bg-blue-50 text-blue-600 border-r-2 border-blue-600`
Ítem inactivo: `text-gray-600 hover:bg-gray-50`

### 4.4 AdminHeader

```
bg-white border-b border-gray-200 px-6 py-4 h-16
  ├── Button toggle sidebar (Menu icon)
  └── Acciones
        ├── Bell       (notificaciones — futuro)
        └── Avatar     (w-8 h-8 rounded-full, gradient blue→purple)
```

---

## 5. Páginas Admin — Detalle

### 5.1 Dashboard (`/#/admin`)

```
Dashboard
  ├── h1 "Panel de control"
  ├── StatCards (grid 4 columnas)
  │     ├── Ventas hoy        → todaySalesCount    (icono blue-500)
  │     ├── Ingresos hoy      → todayRevenue       (icono green-500)
  │     ├── Ventas totales    → totalCompletedSales (icono purple-500)
  │     └── Ingresos totales  → totalRevenue       (icono orange-500)
  ├── Tabla "Top productos" (top 5 de topProducts)
  │     columnas: Producto · SKU · Unidades vendidas · Ingresos
  └── Tabla "Últimas ventas" (5 registros)
        columnas: #ID · Cajero · Total · Estado · Fecha · Acciones
```

**API:**
- `GET /api/v1/reports/dashboard` → StatCards + topProducts (ADMIN)
- `GET /api/v1/sales?size=5&sort=createdAt,desc` → últimas ventas (ADMIN)
- `GET /api/v1/sales/my?size=5` → últimas ventas propias (CAJERO, sin stats)

### 5.2 Nueva Venta — POS (`/#/admin/sales/new`)

Pantalla única — sin pasos secuenciales. Método de pago, escaneo/búsqueda de productos,
tabla de ítems y resumen con total conviven en la misma vista.

```
POSPage
  ├── Panel "Método de pago" + notas (visible desde el inicio)
  │     RadioGroup: CASH · CARD · TRANSFER · MIXED  +  Input notas (opcional)
  │     Se bloquea (disabled) en cuanto existe una venta DRAFT — el backend no permite
  │     modificar paymentMethod después de creada la venta, así que en cuanto hay saleId
  │     el selector queda fijo, con nota "No se puede cambiar una vez iniciada la venta"
  │     y enlace "Cancelar venta para elegir otro" (dispara cancelSale)
  │
  ├── Card "Cliente (opcional)"
  │     Buscar cliente por nombre/documento (GET /api/v1/customers?search=) y
  │     seleccionarlo — mismo patrón visual que "Buscar por nombre". Se fija junto con
  │     el método de pago al crear el draft (`customerId` solo viaja en POST /sales, no
  │     hay endpoint para asociarlo después) y por eso también se bloquea en cuanto
  │     existe saleId. Al reanudar una venta (`?saleId=`) resuelve el nombre del cliente
  │     con GET /api/v1/customers/:id si el estado local se perdió tras recargar.
  │
  ├── Card "Escanear código de barras"
  │     Input con autofoco permanente (se re-enfoca tras cada escaneo, éxito o error)
  │     Enter o botón "Agregar" → GET /api/v1/variants/barcode/:code
  │       → agrega automáticamente el ítem a la venta (toast de confirmación);
  │         si el código no existe, muestra el error y mantiene el foco para reintentar
  │
  ├── Card "Buscar por nombre"
  │     SearchBar de variantes por nombre de producto
  │       → GET /api/v1/products/variants/search?productName=
  │     Resultados con nombre, talla, color, precio — click "Agregar"
  │
  ├── Card "Ítems de la venta"
  │     Tabla: Producto · Talla · Color · SKU · Precio unit. · Subtotal · [X]
  │     [X] → DELETE /api/v1/sales/:saleId/items/:itemId
  │
  └── Panel "Resumen de venta" (sidebar sticky)
        Total (text-3xl font-bold text-gray-900) + cantidad de artículos
        Badge de método de pago (mismo patrón pastel que el status de venta)
        Button "Completar venta" → POST /api/v1/sales/:id/complete
        Button "Cancelar venta"  → POST /api/v1/sales/:id/cancel
              (variant="destructive", pide confirmación en dialog)
```

**Completar venta con cliente asociado:** si la venta tiene `customerId`, "Completar
venta" abre `CompleteSaleDialog` en vez del `ConfirmDialog` genérico — agrega un campo
opcional "Monto a crédito" (validado en frontend entre `0` y `sale.totalAmount` antes de
enviar, para evitar el 409 documentado por backend) y muestra el crédito disponible del
cliente (`GET /api/v1/customers/:id/balance`) solo como referencia informativa, sin
bloquear duro contra ese valor — el backend es la fuente de verdad. Sin cliente
asociado, el comportamiento es idéntico al de siempre (`ConfirmDialog` simple).

**Creación perezosa de la venta:** no hay paso previo de "Crear venta". El draft
(`POST /api/v1/sales`, con el `paymentMethod` seleccionado hasta ese momento) se crea
automáticamente al agregar el primer producto, ya sea por escaneo o por búsqueda. Mientras
`saleId` no exista, el ítem elegido queda en espera y se agrega en cuanto el draft se crea.

**Reanudar venta:** el query param `?saleId=` (usado desde "Continuar venta" en
`SalesListPage` / `SaleDetailPage`) carga un DRAFT existente — su `paymentMethod` ya
viene fijo desde el backend y el selector se muestra bloqueado desde el inicio.

### 5.3 Historial de Ventas

| Ruta | Rol | Descripción |
|------|-----|-------------|
| `/#/admin/sales` | ADMIN | Todas las ventas (con filtro por status) |
| `/#/admin/sales/my` | CAJERO | Solo las propias |

```
SalesListPage
  ├── Toolbar: título + filtro Status (Select) + paginación
  └── Tabla
        columnas: ID · Cajero · Método · Total · Status · Fecha · Ver
        Status badge:
          DRAFT      → bg-yellow-100  text-yellow-800
          COMPLETED  → bg-green-100   text-green-800
          CANCELLED  → bg-gray-100    text-gray-600
          RETURNED   → bg-red-100     text-red-800
```

**API:** `GET /api/v1/sales?status=&page=&size=`

### 5.4 Detalle de Venta (`/#/admin/sales/:id`)

```
SaleDetailPage
  ├── Header: ID venta · Status badge · fecha
  ├── Info: cajero · método de pago · notas
  │     + si customerId existe: Cliente (nombre, vía GET /api/v1/customers/:id),
  │       Monto a crédito (creditAmount) y Monto reembolsado (refundAmount) —
  │       estos dos últimos solo se muestran si no son null
  ├── Tabla de ítems (igual que POS, read-only)
  ├── Total
  └── Acciones (según status y rol)
        DRAFT + CAJERO → Button "Ver en POS" (redirect)
        COMPLETED + ADMIN → Button "Registrar devolución" → POST /api/v1/sales/:id/return
              (si la venta era a crédito, revierte el cargo en customer-service —
              ver 5.5 Clientes — y refleja refundAmount en la respuesta)
```

### 5.5 Clientes

| Ruta | Componente | Rol |
|------|-----------|-----|
| `/#/admin/customers` | `CustomersListPage` | ADMIN + CAJERO |
| `/#/admin/customers/:id` | `CustomerDetailPage` | ADMIN + CAJERO |

No hay guard de rol a nivel de ruta (patrón ya usado en el resto del admin): ambas
páginas son visibles para los dos roles y las acciones restringidas a `ADMIN` (editar
cliente, desactivar, ajuste manual de saldo) se ocultan/deshabilitan inline según
`useAuthStore().user.role`, igual que el botón "Registrar devolución" en `SaleDetailPage`.

```
CustomersListPage
  ├── Toolbar: título + Button "+ Nuevo cliente"
  ├── SearchBar (debounced 400ms, por nombre o documento) → resetea a página 0
  └── Tabla
        columnas: Nombre · Documento · Teléfono · Saldo actual · Límite de crédito ·
                  Estado · Acciones
        Fila clickeable → navega a CustomerDetailPage
        Acciones (Editar / Desactivar) → solo visibles para ADMIN
        Paginación inferior (prev/next)
  └── CustomerDialog (crear/editar, mismo formulario en ambos modos)
        Campos: Nombre completo (requerido) · Documento · Teléfono ·
                Correo electrónico · Límite de crédito (vacío = sin límite)
  └── ConfirmDialog "¿Desactivar cliente?" (soft-delete, conserva historial)
```

**API:** `GET /api/v1/customers?search=&page=&size=` · `POST /api/v1/customers` ·
`PUT /api/v1/customers/:id` (ADMIN) · `DELETE /api/v1/customers/:id` (ADMIN)

```
CustomerDetailPage
  ├── Header: nombre + badge Activo/Inactivo + documento/teléfono/email
  ├── StatCards (grid 3 columnas, mismo patrón que Dashboard)
  │     ├── Saldo actual       → currentBalance   (icono red-500)
  │     ├── Límite de crédito  → creditLimit ("Sin límite" si null) (icono blue-500)
  │     └── Crédito disponible → availableCredit  (icono green-500)
  ├── Tabla "Historial de movimientos" (paginada, más reciente primero)
  │     columnas: Tipo (badge CHARGE/PAYMENT/ADJUSTMENT/REVERSAL) · Monto · Nota · Fecha
  └── Panel "Acciones"
        Button "Registrar abono" (ADMIN + CAJERO) → PaymentDialog
        Button "Ajuste manual"   (solo ADMIN)      → AdjustmentDialog
              nota: "Un monto positivo aumenta la deuda; uno negativo la reduce o condona"
```

**API:**
- `GET /api/v1/customers/:id` · `GET /api/v1/customers/:id/balance` ·
  `GET /api/v1/customers/:id/movements?page=&size=`
- `POST /api/v1/customers/:id/payments` (amount, referenceNote?)
- `POST /api/v1/customers/:id/adjustments` (amount +/-, referenceNote requerido — solo ADMIN)

> `credit-charges` y `credit-reversals` **no se exponen en el frontend**: son invocados
> internamente por `sales-service` al completar/devolver una venta a crédito (ver 5.2 y 5.4).

### 5.6 Productos (`/#/admin/products`)

```
ProductsListPage
  ├── Toolbar
  │     ├── h1 "Productos"
  │     ├── SearchBar (filtra por nombre)
  │     └── Button "+ Nuevo producto" → /#/admin/products/new
  └── Tabla
        columnas: Nombre · Subcategoría · Marca · Precio base · Estado · Acciones
        Acciones: Editar (Pencil) · Eliminar (Trash2, con confirm dialog)
        Paginación inferior
```

**API:** `GET /api/v1/products?page=&size=&search=`

### 5.7 Formulario de Producto (`/#/admin/products/new` y `/#/admin/products/:id/edit`)

```
ProductFormPage
  └── lg:grid-cols-3 gap-6
        ├── Columnas 1-2 (main)
        │     ├── Card "Información básica"
        │     │     ├── Input Nombre (requerido, máx 200)
        │     │     ├── Textarea Descripción
        │     │     ├── Input Precio base (requerido, numérico)
        │     │     ├── Select Categoría   → filtra subcategorías
        │     │     ├── Select Subcategoría (requerido)
        │     │     ├── Select Marca (opcional)
        │     │     └── Switch Activo
        │     └── Card "Variantes"
        │           ├── Tabla de variantes existentes
        │           │     columnas: Talla · Color · SKU · Código de barras · Precio override · Activo · [Editar] [Eliminar]
        │           └── Button "+ Agregar variante" (abre Dialog/Sheet inline)
        │                 Campos: Talla · Color · SKU · Código de barras (opcional) · Precio override · Activo
        │                   Botón "Generar" junto al campo código de barras → GET /api/v1/barcodes/generate
        │                   (autocompleta un EAN-13 aleatorio; no persiste hasta guardar la variante)
        └── Columna 3 (sidebar)
              ├── Card "Imágenes"
              │     ├── Lista de imágenes (thumbnail + URL + isPrimary + [X])
              │     └── Form agregar imagen (Input URL + checkbox Principal)
              └── Card "Estado e inventario"
                    ├── Badge stock dinámico (verde/amarillo/rojo)
                    └── (Inventario ajustable desde /#/admin/inventory)
```

**API (create):**
1. `POST /api/v1/products` → obtiene `productId`
2. `POST /api/v1/products/:id/variants` × N   (`barcode` opcional; único si se envía)
3. `POST /api/v1/products/:id/images` × N

**API (edit):**
- `GET /api/v1/products/:id` (prefill)
- `PUT /api/v1/products/:id`
- variantes/imágenes: CRUD individual — nota: `PUT /api/v1/variants/:id` reemplaza el
  recurso completo; si `barcode` se omite o se envía `null`, se elimina el código
  existente (por eso el formulario siempre envía el valor actual explícito)

### 5.8 Categorías (`/#/admin/categories`)

```
CategoriesPage
  ├── Toolbar: título + Button "+ Nueva categoría"
  └── Tabla
        columnas: ID · Nombre · Descripción · Estado · Acciones (Editar/Eliminar)
  └── Dialog/Sheet inline para crear y editar
        Campos: Nombre (requerido) · Descripción · Switch Activo
```

**API:** `GET/POST/PUT/DELETE /api/v1/categories`

### 5.9 Subcategorías (`/#/admin/subcategories`)

Igual que Categorías, añadiendo:
- Select "Categoría padre" en el formulario (requerido)
- Columna "Categoría" en la tabla

**API:** `GET/POST/PUT/DELETE /api/v1/subcategories`

### 5.10 Marcas (`/#/admin/brands`)

Igual que Categorías, pero con solo campo Nombre.

**API:** `GET/POST/PUT/DELETE /api/v1/brands`

### 5.11 Inventario (`/#/admin/inventory`)

```
InventoryPage
  ├── Toolbar: título + SearchBar (por SKU o producto)
  └── Tabla
        columnas: SKU · Producto · Talla · Color · Stock actual · Última actualización · Ajustar
        "Ajustar" → abre Dialog
              Campos: Cantidad nueva (numérico, mín 0) · Notas
              Button "Aplicar ajuste" → PUT /api/v1/inventory/stocks/adjust
        Stock badge:
          > 5  → bg-green-100  text-green-800
          1-5  → bg-yellow-100 text-yellow-800
          0    → bg-red-100    text-red-800
```

**API:**
- `GET /api/v1/inventory/stocks?page=&size=` → lista paginada de stocks (solo ADMIN)
- `PUT /api/v1/inventory/stocks/adjust` → ajuste de cantidad

### 5.12 Descuentos (`/#/admin/discounts`)

```
DiscountsPage
  ├── Toolbar: título + Button "+ Nuevo descuento"
  └── Tabla
        columnas: Nombre · Tipo · Valor · Aplica a · Vigencia · Estado · Acciones
  └── Dialog/Sheet para crear y editar
        Campos:
          Nombre (requerido)
          Tipo: Select PERCENTAGE / FIXED_AMOUNT
          Valor (numérico)
          Aplica a: Radio "Producto" / "Subcategoría" / "Categoría"
            → Select dinámico según selección
          Fecha inicio / Fecha fin (date inputs, opcionales)
          Switch Activo
```

**API:** `GET/POST/PUT/DELETE /api/v1/discounts`

### 5.13 Reportes (`/#/admin/reports`)

```
ReportsPage
  └── Grid de Cards de reporte
        ├── Card "Reporte de ventas"
        │     descripción breve
        │     Button "Descargar Excel" (FileDown icon)
        │       → GET /api/v1/reports/sales  (blob download)
        └── Card "Productos más vendidos"
              descripción breve
              Button "Descargar Excel" (FileDown icon)
                → GET /api/v1/reports/top-products (blob download)
```

La descarga se maneja con `axios({ responseType: 'blob' })` + `URL.createObjectURL`.

### 5.14 Usuarios (`/#/admin/users`) — Solo ADMIN

```
UsersPage
  ├── Toolbar: título + Button "+ Nuevo usuario"
  └── Tabla
        columnas: Nombre · Email · Rol · Estado · Fecha alta · Acciones (Editar / Desactivar)
        "Desactivar" → PATCH /api/v1/auth/users/:id/deactivate (con confirm dialog)
  └── Dialog/Sheet para crear y editar
        Campos:
          Nombre completo (requerido)
          Email (requerido, único)
          Contraseña (requerido en creación, opcional en edición)
          Rol: Select ADMIN / CAJERO
```

**API:** `GET/POST/PUT /api/v1/auth/users` · `PATCH /api/v1/auth/users/:id/deactivate`

---

## 6. Componentes compartidos

### 6.1 UI (src/components/ui/)

Wrappers shadcn/Radix ya conocidos:
`Button` · `Card` · `Input` · `Textarea` · `Label` · `Separator` · `RadioGroup` · `Checkbox` · `Select` · `Switch` · `Dialog` · `Sheet` · `Badge` · `Skeleton` · `Table`

### 6.2 Custom (src/components/custom/)

| Componente | Descripción |
|-----------|-------------|
| `AdminRoute` | Guard — redirige a `/auth/login` si no autenticado |
| `NotAuthenticatedRoute` | Guard — redirige a `/admin` si ya autenticado |
| `ProductCard` | Card de producto para el catálogo público |
| `Pagination` | Controles prev/next + páginas con `useSearchParams` |
| `ConfirmDialog` | Dialog genérico de confirmación (destructive) |
| `DataTable` | Tabla reutilizable con columnas tipadas |
| `StatusBadge` | Badge coloreado según status de venta / stock |

---

## 7. Estado global (Zustand)

### auth.store.ts

```ts
{
  user: { id, email, fullName, role } | null
  token: string | null
  authStatus: 'checking' | 'Authenticated' | 'not-authenticated'
  login(email, password): Promise<void>
  logout(): Promise<void>
  checkAuth(): Promise<void>   // llama GET /api/v1/auth/me
}
```

Token persistido en `localStorage`. Interceptor Axios agrega `Authorization: Bearer` automáticamente.

---

## 8. Estructura de carpetas

```
src/
├── api/
│   └── totalModa.api.ts          # instancia Axios con interceptor
├── interfaces/
│   └── index.ts                  # tipos globales: Product, Variant, Sale, User, Customer…
├── constants/
│   ├── sale-status.ts            # labels/colores de SaleStatus y PaymentMethod
│   └── customer.ts               # labels/colores de CreditMovementType
├── lib/
│   └── utils.ts                  # cn(), currencyFormatter()
├── router/
│   └── index.tsx                 # createHashRouter
├── components/
│   ├── ui/                       # shadcn wrappers
│   └── custom/                   # guards, DataTable, ProductCard, Pagination…
├── auth/
│   ├── actions/login.action.ts
│   ├── interfaces/
│   ├── layouts/AuthLayout.tsx
│   ├── pages/LoginPage.tsx
│   └── store/auth.store.ts
├── shop/
│   ├── actions/
│   │   ├── getProducts.action.ts
│   │   └── getProductDetail.action.ts
│   ├── hooks/
│   │   ├── useProducts.tsx
│   │   └── useProductDetail.tsx
│   ├── components/
│   │   ├── FilterSidebar.tsx
│   │   ├── ProductsGrid.tsx
│   │   └── ProductGallery.tsx
│   ├── layouts/ShopLayout.tsx
│   └── pages/
│       ├── HomePage.tsx
│       ├── ProductsPage.tsx
│       └── ProductDetailPage.tsx
└── admin/
    ├── actions/
    ├── hooks/
    ├── components/
    │   ├── AdminSidebar.tsx
    │   └── AdminHeader.tsx
    ├── layouts/AdminLayout.tsx
    └── pages/
        ├── DashboardPage.tsx
        ├── products/
        │   ├── ProductsListPage.tsx
        │   └── ProductFormPage.tsx
        ├── categories/CategoriesPage.tsx
        ├── subcategories/SubcategoriesPage.tsx
        ├── brands/BrandsPage.tsx
        ├── inventory/InventoryPage.tsx
        ├── sales/
        │   ├── POSPage.tsx
        │   ├── SalesListPage.tsx
        │   └── SaleDetailPage.tsx
        ├── customers/
        │   ├── CustomersListPage.tsx
        │   └── CustomerDetailPage.tsx
        ├── discounts/DiscountsPage.tsx
        ├── reports/ReportsPage.tsx
        └── users/UsersPage.tsx
```

`admin/actions/customers/` sigue el mismo patrón de dos capas que el resto del dominio:
`getCustomers`, `getCustomerDetail`, `getCustomerBalance`, `getCustomerMovements`,
`customerActions` (create/update/deactivate) y `creditMovementActions` (payments/adjustments).
Los hooks correspondientes viven en `admin/hooks/useCustomers.tsx`,
`useCustomerDetail.tsx` (detalle + balance + movimientos) y `useCustomerMutations.tsx`
(expone también `invalidateCustomerQueries`, reutilizado por `useSaleMutations` para
refrescar el saldo del cliente al completar/devolver una venta a crédito).

---

## 9. Orden de implementación sugerido

| Fase | Módulos | Prioridad |
|------|---------|-----------|
| 1 | Setup (Vite, TS, Tailwind, router, Axios, Zustand, QueryClient) | Bloqueante |
| 2 | Auth: LoginPage + store + guards + interceptor | Bloqueante |
| 3 | Shop: Layout + Header + Footer + ProductsPage + ProductCard | Alta |
| 4 | Shop: HomePage + ProductDetailPage | Alta |
| 5 | Admin: Layout + Sidebar + Header + Dashboard | Alta |
| 6 | Admin: Productos (lista + form) | Alta |
| 7 | Admin: POS (Nueva Venta) + Historial de Ventas | Alta |
| 8 | Admin: Categorías + Subcategorías + Marcas | Media |
| 9 | Admin: Inventario + Descuentos | Media |
| 10 | Admin: Reportes (descarga Excel) | Media |
| 11 | Admin: Usuarios | Baja |
| 12 | Admin: Clientes + ventas a crédito ("fiado") — agregado tras la fase inicial | Alta |

---

## 10. Decisiones de diseño

No hay decisiones pendientes.

**Resueltas:**

1. **Búsqueda global en AdminHeader — descartada (2026-12-21).** Cada página del panel ya tiene su propia búsqueda (productos, inventario por SKU/código de barras, clientes, ventas), así que el header no lleva SearchBar.
