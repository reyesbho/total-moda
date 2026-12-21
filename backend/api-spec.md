# Total Moda — Especificación de API para Frontend

**Versión:** 1.0  
**Base URL:** `http://localhost:8080` (Gateway)  
**Formato:** JSON (Content-Type: `application/json`)

---

## Tabla de Contenidos

1. [Autenticación](#autenticación)
2. [Manejo de Errores](#manejo-de-errores)
3. [Módulo: Auth](#módulo-auth)
4. [Módulo: Catálogo público — Meta](#módulo-catálogo-público--meta-categorías-y-marcas)
5. [Módulo: Productos (Catálogo público)](#módulo-productos--catálogo-público)
6. [Módulo: Productos (Admin)](#módulo-productos--admin)
7. [Módulo: Categorías](#módulo-categorías)
8. [Módulo: Subcategorías](#módulo-subcategorías)
9. [Módulo: Marcas](#módulo-marcas)
10. [Módulo: Variantes](#módulo-variantes)
11. [Módulo: Imágenes de Producto](#módulo-imágenes-de-producto)
12. [Módulo: Descuentos](#módulo-descuentos)
13. [Módulo: Inventario](#módulo-inventario)
14. [Módulo: Ventas](#módulo-ventas)
15. [Módulo: Clientes](#módulo-clientes)
16. [Módulo: Reportes](#módulo-reportes)
17. [Módulo: Image Service](#módulo-image-service)
18. [Tipos y Enums](#tipos-y-enums)

---

## Autenticación

Todos los endpoints protegidos requieren un **JWT Bearer Token** en el header HTTP:

```
Authorization: Bearer <token>
```

### Flujo de autenticación

1. El cliente llama a `POST /api/v1/auth/login` con email y password.
2. El servidor devuelve un `token` JWT y su fecha de expiración.
3. El cliente incluye ese token en el header `Authorization` en cada request posterior.
4. Al cerrar sesión, llamar a `POST /api/v1/auth/logout` para revocar el token.

### Roles

| Rol | Descripción |
|-----|-------------|
| `ADMIN` | Acceso total: gestión de usuarios, productos, inventario, ventas, reportes |
| `CAJERO` | Acceso a ventas, consulta de inventario e historial propio |

### Endpoints públicos (sin token)

- `POST /api/v1/auth/login`
- `GET /api/v1/auth/validate`
- `GET /api/v1/public/products`
- `GET /api/v1/public/products/filters`
- `GET /api/v1/public/products/{id}`
- `GET /api/v1/public/availability` (inventory-service)
- `GET /api/v1/public/share/products/{id}` (HTML para vistas previas)
- `GET /api/v1/public/categories`
- `GET /api/v1/public/brands`
- `GET /api/v1/images`
- `GET /api/v1/images/{id}`

---

## Manejo de Errores

Todos los errores siguen el estándar **RFC 9457 (ProblemDetail)**:

```json
{
  "type": "about:blank",
  "title": "Descripción corta del error",
  "status": 422,
  "detail": "Descripción larga del error",
  "instance": "/api/v1/ruta/del/endpoint"
}
```

Errores de validación incluyen un campo adicional `errors`:

```json
{
  "status": 422,
  "title": "Datos inválidos",
  "detail": "Error de validación en la petición",
  "instance": "/api/v1/auth/login",
  "errors": [
    "email: Formato de email inválido",
    "password: Contraseña es requerida"
  ]
}
```

### Códigos HTTP comunes

| Código | Situación |
|--------|-----------|
| `200` | OK — operación exitosa |
| `201` | Creado — recurso creado correctamente |
| `204` | Sin contenido — operación exitosa sin body |
| `400` | Petición malformada |
| `401` | Token ausente, inválido o revocado |
| `403` | Rol insuficiente (requiere ADMIN) |
| `404` | Recurso no encontrado |
| `409` | Conflicto (email duplicado, transición de estado inválida) |
| `422` | Error de validación o lógica de negocio (stock insuficiente, etc.) |
| `502` | Servicio interno no disponible (error en microservicio downstream) |

---

## Módulo: Auth

Base path: `/api/v1/auth`

---

### POST /api/v1/auth/login

Autentica un usuario y devuelve un JWT.  
**Autenticación requerida:** No

**Request body:**

```json
{
  "email": "admin@totalmoda.com",
  "password": "<contraseña>"
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `email` | string | Sí | Email válido |
| `password` | string | Sí | — |

**Response `200 OK`:**

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "expiresAt": "2026-04-28T10:30:00Z",
  "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "role": "ADMIN"
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `token` | string | JWT para usar en Authorization header |
| `expiresAt` | string (ISO 8601) | Fecha de expiración del token |
| `userId` | string (UUID) | ID del usuario autenticado |
| `role` | string | `ADMIN` o `CAJERO` |

**Errores:**
- `401` — Credenciales inválidas

---

### POST /api/v1/auth/logout

Revoca el token actual.  
**Autenticación requerida:** Sí

**Response `204 No Content`**

---

### GET /api/v1/auth/me

Devuelve el perfil del usuario autenticado.  
**Autenticación requerida:** Sí

**Response `200 OK`:**

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "email": "admin@totalmoda.com",
  "fullName": "Administrador Principal",
  "role": "ADMIN",
  "active": true,
  "createdAt": "2026-01-15T09:00:00Z",
  "updatedAt": "2026-04-01T14:22:00Z"
}
```

---

### GET /api/v1/auth/users

Lista todos los usuarios del sistema (paginado).  
**Autenticación requerida:** Sí — solo `ADMIN`

**Query params:**

| Param | Tipo | Default | Descripción |
|-------|------|---------|-------------|
| `page` | integer | `0` | Número de página (base 0) |
| `size` | integer | `20` | Cantidad por página |
| `sort` | string | `createdAt` | Campo de ordenamiento |

**Response `200 OK`:**

```json
{
  "content": [ /* array de UserResponse */ ],
  "totalElements": 5,
  "totalPages": 1,
  "size": 20,
  "number": 0
}
```

---

### GET /api/v1/auth/users/{id}

Obtiene un usuario por ID.  
**Autenticación requerida:** Sí — solo `ADMIN`

**Path params:** `id` (UUID)

**Response `200 OK`:** `UserResponse`

---

### POST /api/v1/auth/users

Crea un nuevo usuario.  
**Autenticación requerida:** Sí — solo `ADMIN`

**Request body:**

```json
{
  "email": "cajero@totalmoda.com",
  "password": "<contraseña-nueva-min-8>",
  "fullName": "Juan Cajero",
  "role": "CAJERO"
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `email` | string | Sí | Email válido, máx 150 chars |
| `password` | string | Sí | 8–100 chars |
| `fullName` | string | Sí | Máx 150 chars |
| `role` | string | Sí | `ADMIN` o `CAJERO` |

**Response `201 Created`:** `UserResponse`

**Errores:**
- `409` — Email ya registrado

---

### PUT /api/v1/auth/users/{id}

Actualiza un usuario existente.  
**Autenticación requerida:** Sí — solo `ADMIN`

**Path params:** `id` (UUID)

**Request body:** (todos los campos son opcionales)

```json
{
  "fullName": "Juan Cajero Actualizado",
  "password": "<contraseña-nueva-min-8>",
  "role": "ADMIN"
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `fullName` | string | No | 1–150 chars |
| `password` | string | No | 8–100 chars |
| `role` | string | No | `ADMIN` o `CAJERO` |

**Response `200 OK`:** `UserResponse`

---

### PATCH /api/v1/auth/users/{id}/deactivate

Desactiva un usuario (no lo elimina).  
**Autenticación requerida:** Sí — solo `ADMIN`

**Path params:** `id` (UUID)

**Response `204 No Content`**

---

## Módulo: Catálogo público — Meta (categorías y marcas)

Base path: `/api/v1/public`  
**Autenticación requerida:** No

---

### GET /api/v1/public/categories

Lista todas las categorías activas. Usada para filtros del catálogo.

**Response `200 OK`:**

```json
[
  {
    "id": 1,
    "name": "Ropa",
    "description": "Prendas de vestir",
    "active": true,
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

---

### GET /api/v1/public/brands

Lista todas las marcas. Usada para filtros del catálogo.

**Response `200 OK`:**

```json
[
  {
    "id": 1,
    "name": "Nike",
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

---

## Módulo: Productos — Catálogo público

Base path: `/api/v1/public/products`  
**Autenticación requerida:** No (todos son públicos)

---

### GET /api/v1/public/products

Busca y lista productos del catálogo con filtros opcionales.

**Query params:**

| Param | Tipo | Descripción |
|-------|------|-------------|
| `subcategoryId` | integer | Filtrar por subcategoría |
| `categoryId` | integer | Filtrar por categoría |
| `brandId` | integer | Filtrar por marca |
| `search` | string | Búsqueda en nombre, marca y subcategoría (`%` y `_` se tratan como texto) |
| `sizes` | string | Tallas separadas por coma (`S,M`) |
| `colors` | string | Colores separados por coma (`Rojo,Azul`). Con `sizes`, deben coincidir en la **misma variante activa** |
| `minPrice` / `maxPrice` | number | Rango sobre el precio base (sin descuento) |
| `page` | integer | Número de página (base 0) |
| `size` | integer | Cantidad por página (default 20, máx. 60) |
| `sort` | string | `createdAt`, `basePrice` o `name` + `,asc`/`,desc`. Otros campos se ignoran. Default `createdAt,desc` |

**Response `200 OK`:**

```json
{
  "content": [
    {
      "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      "name": "Camiseta Básica",
      "basePrice": 25000.00,
      "finalPrice": 20000.00,
      "discount": { "name": "Temporada", "type": "PERCENTAGE", "value": 20 },
      "subcategoryId": 3,
      "subcategoryName": "Camisetas",
      "brandId": 1,
      "brandName": "Nike",
      "active": true,
      "createdAt": "2026-01-10T08:00:00Z",
      "primaryImageUrl": "https://cdn.totalmoda.com/img/cam-bas.jpg",
      "images": [
        {
          "id": "img-uuid-...",
          "imageUrl": "https://cdn.totalmoda.com/img/cam-bas.jpg",
          "displayOrder": 0,
          "primary": true
        }
      ]
    }
  ],
  "totalElements": 120,
  "totalPages": 6,
  "size": 20,
  "number": 0
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `primaryImageUrl` | string \| null | URL de la imagen marcada como principal; si ninguna es principal, la primera por `displayOrder`; `null` si el producto no tiene imágenes |
| `images` | array | Lista completa de imágenes ordenadas por `displayOrder` |
| `finalPrice` | number | `basePrice` con el descuento vigente aplicado; igual a `basePrice` si no hay descuento |
| `discount` | object \| null | Descuento vigente de mayor prioridad (producto > subcategoría > categoría > global): `name`, `type` (`PERCENTAGE`/`FIXED`), `value` |

> En `GET /api/v1/products` (admin) estos campos siempre vienen sin descuento (`finalPrice = basePrice`, `discount = null`).

---

### GET /api/v1/public/products/filters

Opciones para armar los filtros del catálogo; solo considera productos y variantes activos. Cacheado (se invalida al modificar productos).

```json
{
  "sizes": ["XS", "S", "M", "L", "XL", "28", "30"],
  "colors": ["Azul", "Negro", "Rojo"],
  "minPrice": 149.90,
  "maxPrice": 1299.00,
  "subcategories": [{ "id": 1, "name": "Blusas", "categoryId": 1 }]
}
```

Tallas en orden natural (letras XXS→4XL, luego numéricas, luego el resto). `subcategories` solo incluye las activas con al menos un producto activo.

---

### GET /api/v1/public/products/{id}

Obtiene el detalle completo de un producto.

**Path params:** `id` (UUID)

**Response `200 OK`:**

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "name": "Camiseta Básica",
  "description": "Camiseta de algodón 100%",
  "basePrice": 25000.00,
  "finalPrice": 20000.00,
  "subcategoryId": 3,
  "subcategoryName": "Camisetas",
  "categoryId": 1,
  "categoryName": "Ropa",
  "brandId": 1,
  "brandName": "Nike",
  "active": true,
  "discount": { "name": "Temporada", "type": "PERCENTAGE", "value": 20 },
  "variants": [
    {
      "id": "a1b2c3d4-...",
      "size": "M",
      "color": "Blanco",
      "sku": "CAM-BAS-M-BLA",
      "barcode": null,
      "priceOverride": null,
      "effectivePrice": 25000.00,
      "finalPrice": 20000.00,
      "active": true
    }
  ],
  "images": [
    {
      "id": "img-uuid-...",
      "imageUrl": "https://cdn.totalmoda.com/img/cam-bas.jpg",
      "displayOrder": 0,
      "primary": true
    }
  ],
  "createdAt": "2026-01-10T08:00:00Z",
  "updatedAt": "2026-04-15T12:00:00Z"
}
```

`variants[].finalPrice` es `effectivePrice` (que ya considera `priceOverride`) con el descuento vigente aplicado.

---

## Módulo: Enlaces para compartir (product-service)

### GET /api/v1/public/share/products/{id}

Devuelve **HTML** (no JSON) con meta tags Open Graph/Twitter del producto (nombre, foto principal, precio con descuento) y una redirección inmediata a `{PUBLIC_SITE_URL}/products/{id}`. Sirve para que WhatsApp, Facebook, etc. muestren la vista previa del producto, ya que no ejecutan JavaScript.  
**Autenticación requerida:** No · `Cache-Control: public, max-age=300`

El frontend lo expone como **`/p/{id}`** (nginx en producción, proxy de Vite en desarrollo); es el enlace que usan los botones "Compartir" y "Preguntar por WhatsApp".

| Config (product-service) | Env | Default |
|---|---|---|
| `app.store-name` | `STORE_NAME` | `TotalModa` |
| `app.public-site-url` | `PUBLIC_SITE_URL` | vacío → redirección relativa y sin `og:url` |

**Errores:** producto inexistente o inactivo → `404` con HTML que redirige a `/products` (`noindex`).

---

## Módulo: Disponibilidad pública (inventory-service)

### GET /api/v1/public/availability

Indica si cada variante tiene stock, **sin exponer la cantidad exacta**. Lo usa el detalle de producto del catálogo para marcar tallas/colores agotados y "últimas piezas".  
**Autenticación requerida:** No

**Query params:**

| Param | Tipo | Descripción |
|-------|------|-------------|
| `variantIds` | UUID[] | Requerido. Lista separada por comas, máximo 100 |

**Response `200 OK`** (mismo orden que se pidió, sin duplicados):

```json
[
  { "variantId": "a1b2c3d4-...", "available": true,  "lowStock": true },
  { "variantId": "e5f6a7b8-...", "available": false, "lowStock": false }
]
```

| Campo | Descripción |
|-------|-------------|
| `available` | `true` si hay al menos 1 pieza. Una variante sin registro de stock se reporta como agotada |
| `lowStock` | `true` si hay stock pero `≤ app.inventory.low-stock-threshold` (default 2) |

**Errores:** `400` si `variantIds` falta, está vacío, tiene UUIDs inválidos o más de 100 elementos.

---

## Módulo: Productos — Admin

Base path: `/api/v1/products`  
**Autenticación requerida:** Sí (lectura: cualquier rol; escritura: solo `ADMIN`)

---

### GET /api/v1/products

Lista todos los productos (paginado), incluyendo activos e inactivos.  
**Rol:** Cualquiera autenticado

**Query params:** `page`, `size`, `sort`

**Response `200 OK`:** `Page<ProductSummaryResponse>` — misma estructura que `GET /api/v1/public/products`, incluyendo `primaryImageUrl` e `images`

---

### GET /api/v1/products/{id}

Obtiene el detalle de un producto.  
**Rol:** Cualquiera autenticado

**Response `200 OK`:** `ProductDetailResponse`

---

### POST /api/v1/products

Crea un nuevo producto.  
**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "subcategoryId": 3,
  "brandId": 1,
  "name": "Camiseta Básica",
  "description": "Camiseta de algodón 100%",
  "basePrice": 25000.00,
  "active": true
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `subcategoryId` | integer | Sí | Debe existir |
| `brandId` | integer | No | Debe existir si se envía |
| `name` | string | Sí | Máx 200 chars |
| `description` | string | No | — |
| `basePrice` | number | Sí | Mín 0.01, 2 decimales |
| `active` | boolean | No | Default `true` |

**Response `201 Created`:** `ProductDetailResponse`

---

### PUT /api/v1/products/{id}

Actualiza un producto.  
**Rol:** Solo `ADMIN`

**Request body:** igual a POST

**Response `200 OK`:** `ProductDetailResponse`

---

### DELETE /api/v1/products/{id}

Elimina un producto.  
**Rol:** Solo `ADMIN`

**Response `204 No Content`**

---

## Módulo: Categorías

Base path: `/api/v1/categories`

---

### GET /api/v1/categories

Lista todas las categorías.  
**Autenticación requerida:** Sí

**Response `200 OK`:**

```json
[
  {
    "id": 1,
    "name": "Ropa",
    "description": "Prendas de vestir",
    "active": true,
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

---

### GET /api/v1/categories/{id}

Obtiene una categoría por ID.  
**Autenticación requerida:** Sí

**Response `200 OK`:** `CategoryResponse`

---

### POST /api/v1/categories

Crea una categoría.  
**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "name": "Accesorios",
  "description": "Bolsos, cinturones, etc.",
  "active": true
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `name` | string | Sí | Máx 100 chars |
| `description` | string | No | Máx 500 chars |
| `active` | boolean | No | Default `true` |

**Response `201 Created`:** `CategoryResponse`

---

### PUT /api/v1/categories/{id}

Actualiza una categoría.  
**Rol:** Solo `ADMIN`

**Request body:** igual a POST

**Response `200 OK`:** `CategoryResponse`

---

### DELETE /api/v1/categories/{id}

Elimina una categoría.  
**Rol:** Solo `ADMIN`

**Response `204 No Content`**

---

## Módulo: Subcategorías

Base path: `/api/v1/subcategories`

---

### GET /api/v1/subcategories

Lista subcategorías, con filtro opcional por categoría.  
**Autenticación requerida:** Sí

**Query params:**

| Param | Tipo | Descripción |
|-------|------|-------------|
| `categoryId` | integer | Filtrar por categoría padre |

**Response `200 OK`:**

```json
[
  {
    "id": 3,
    "categoryId": 1,
    "categoryName": "Ropa",
    "name": "Camisetas",
    "description": "Camisetas y remeras",
    "active": true,
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

---

### GET /api/v1/subcategories/{id}

**Autenticación requerida:** Sí

**Response `200 OK`:** `SubcategoryResponse`

---

### POST /api/v1/subcategories

**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "categoryId": 1,
  "name": "Camisetas",
  "description": "Camisetas y remeras",
  "active": true
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `categoryId` | integer | Sí | Debe existir |
| `name` | string | Sí | Máx 100 chars |
| `description` | string | No | Máx 500 chars |
| `active` | boolean | No | Default `true` |

**Response `201 Created`:** `SubcategoryResponse`

---

### PUT /api/v1/subcategories/{id}

**Rol:** Solo `ADMIN`

**Response `200 OK`:** `SubcategoryResponse`

---

### DELETE /api/v1/subcategories/{id}

**Rol:** Solo `ADMIN`

**Response `204 No Content`**

---

## Módulo: Marcas

Base path: `/api/v1/brands`

---

### GET /api/v1/brands

Lista todas las marcas.  
**Autenticación requerida:** Sí

**Response `200 OK`:**

```json
[
  {
    "id": 1,
    "name": "Nike",
    "createdAt": "2026-01-01T00:00:00Z"
  }
]
```

---

### GET /api/v1/brands/{id}

**Autenticación requerida:** Sí

**Response `200 OK`:** `BrandResponse`

---

### POST /api/v1/brands

**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "name": "Adidas"
}
```

**Response `201 Created`:** `BrandResponse`

---

### PUT /api/v1/brands/{id}

**Rol:** Solo `ADMIN`

**Response `200 OK`:** `BrandResponse`

---

### DELETE /api/v1/brands/{id}

**Rol:** Solo `ADMIN`

**Response `204 No Content`**

---

## Módulo: Variantes

Las variantes representan combinaciones de talla/color de un producto.

---

### GET /api/v1/products/variants/search

Busca variantes por nombre de producto (coincidencia parcial, case-insensitive).  
**Autenticación requerida:** Sí — cualquier rol

**Query params:**

| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `productName` | string | Sí | Texto a buscar en el nombre del producto (mín 1 char, no puede ser solo espacios) |
| `page` | integer | No | Número de página (base 0, default `0`) |
| `size` | integer | No | Items por página (default `20`) |
| `sort` | string | No | Campo de ordenamiento (default `sku,asc`) |

**Response `200 OK`:**

```json
{
  "content": [
    {
      "id": "a1b2c3d4-...",
      "sku": "CAM-BAS-M-BLA",
      "size": "M",
      "color": "Blanco",
      "effectivePrice": 25000.00,
      "active": true,
      "productId": "3fa85f64-...",
      "productName": "Camiseta Básica",
      "basePrice": 25000.00
    }
  ],
  "totalElements": 3,
  "totalPages": 1,
  "size": 20,
  "number": 0,
  "first": true,
  "last": true,
  "empty": false
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | ID de la variante |
| `sku` | string | SKU único de la variante |
| `size` | string | Talla |
| `color` | string | Color |
| `effectivePrice` | number | Precio efectivo: `priceOverride` si existe, sino `basePrice` del producto |
| `active` | boolean | Solo se retornan variantes activas de productos activos |
| `productId` | UUID | ID del producto padre |
| `productName` | string | Nombre del producto (campo de búsqueda) |
| `basePrice` | number | Precio base del producto |

**Errores:**
- `400` — `productName` ausente, vacío o solo espacios en blanco

```json
{
  "status": 400,
  "detail": "Validation failed",
  "errors": {
    "productName": "must not be blank"
  }
}
```

---

### GET /api/v1/products/{productId}/variants

Lista variantes de un producto.  
**Autenticación requerida:** Sí

**Response `200 OK`:**

```json
[
  {
    "variantId": "a1b2c3d4-...",
    "productId": "3fa85f64-...",
    "productName": "Camiseta Básica",
    "size": "M",
    "color": "Blanco",
    "sku": "CAM-BAS-M-BLA",
    "barcode": null,
    "effectivePrice": 25000.00,
    "active": true
  }
]
```

---

### GET /api/v1/variants/search

Búsqueda para la consulta de inventario: nombre de producto o SKU (contiene, sin distinguir mayúsculas; `%` y `_` como texto) o código de barras **exacto**. Incluye variantes y productos inactivos (campo `active`). Orden: nombre de producto, SKU.  
**Rol:** Cualquiera autenticado

**Query params:** `q` (requerido), `page` (default 0), `size` (default 20, máx. 50)

**Response `200 OK`:** `Page<VariantSearchResponse>` (`id`, `sku`, `size`, `color`, `effectivePrice`, `active`, `productId`, `productName`, `basePrice`).

> Distinto de `GET /api/v1/products/variants/search` (POS), que solo busca por nombre y solo variantes activas.

---

### GET /api/v1/variants/{id}

Obtiene una variante por ID.  
**Autenticación requerida:** Sí

**Response `200 OK`:** `VariantDetailResponse`

---

### GET /api/v1/variants/sku/{sku}

Obtiene una variante por SKU.  
**Autenticación requerida:** Sí

**Response `200 OK`:** `VariantDetailResponse`

---

### GET /api/v1/variants/barcode/{code}

Busca una variante por su código de barras físico (EAN-13, UPC-A, Code128, etc.).  
**Caso de uso principal:** el cajero escanea un producto en el POS y el sistema resuelve la variante y su precio efectivo sin necesidad de conocer el SKU o el UUID.  
**Autenticación requerida:** Sí — cualquier rol (incluido `CAJERO`)

**Path params:** `code` (string) — el código de barras exacto

**Response `200 OK`:** `VariantDetailResponse`

**Errores:**
- `404` — Ninguna variante tiene ese código de barras asignado

---

### GET /api/v1/barcodes/generate

Genera un código de barras EAN-13 aleatorio bajo demanda. **No persiste nada** — es solo una utilidad para obtener un código antes de crear/editar una variante.  
**Autenticación requerida:** Sí — cualquier rol

**Response `200 OK`:**

```json
{
  "barcode": "2001234567895"
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `barcode` | string | Código EAN-13 de 13 dígitos: prefijo `200` (rango GS1 interno) + 9 dígitos aleatorios + dígito verificador |

---

### POST /api/v1/products/{productId}/variants

Crea una variante para un producto.  
**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "size": "L",
  "color": "Negro",
  "sku": "CAM-BAS-L-NEG",
  "barcode": "2001234567895",
  "priceOverride": 27000.00,
  "active": true
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `size` | string | Sí | Máx 20 chars |
| `color` | string | Sí | Máx 50 chars |
| `sku` | string | Sí | Único, máx 100 chars |
| `barcode` | string | No | Máx 50 chars, solo caracteres ASCII imprimibles sin espacios, único. `null`/ausente = sin código asignado. Usar `GET /api/v1/barcodes/generate` para obtener uno |
| `priceOverride` | number | No | Mín 0.01 — sobrescribe precio base |
| `active` | boolean | No | Default `true` |

**Response `201 Created`:** `VariantDetailResponse`

**Errores:**
- `409` — El `barcode` ya está asignado a otra variante

---

### PUT /api/v1/variants/{id}

Actualiza una variante.  
**Rol:** Solo `ADMIN`

**Request body:** igual a POST

> **Nota:** el PUT reemplaza el recurso completo. Si `barcode` se omite o se envía `null`, se **elimina** el código de barras existente. Para reasignar uno nuevo, incluirlo explícitamente en el body.

**Response `200 OK`:** `VariantDetailResponse`

**Errores:**
- `409` — El `barcode` ya está asignado a otra variante

---

### DELETE /api/v1/variants/{id}

Elimina una variante.  
**Rol:** Solo `ADMIN`

**Response `204 No Content`**

---

## Módulo: Imágenes de Producto

Base path: `/api/v1/products/{productId}/images`

> **Flujo de dos pasos:** Este módulo registra URLs de imágenes ya almacenadas en S3. Para subir un archivo real, primero usa `POST /api/v1/images/upload` (image-service) para obtener la URL pública, luego regístrala aquí con `displayOrder` e `isPrimary`.

---

### GET /api/v1/products/{productId}/images

Lista imágenes de un producto.  
**Autenticación requerida:** Sí

**Response `200 OK`:**

```json
[
  {
    "id": "img-uuid-...",
    "imageUrl": "https://cdn.totalmoda.com/img/cam-bas.jpg",
    "displayOrder": 0,
    "primary": true
  }
]
```

---

### POST /api/v1/products/{productId}/images

Agrega una imagen a un producto.  
**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "imageUrl": "https://cdn.totalmoda.com/img/cam-bas-2.jpg",
  "displayOrder": 1,
  "primary": false
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `imageUrl` | string | Sí | Máx 500 chars |
| `displayOrder` | integer | No | Default `0` |
| `primary` | boolean | No | Default `false` |

**Response `201 Created`:** `ImageResponse`

---

### DELETE /api/v1/products/{productId}/images/{imageId}

Elimina una imagen.  
**Rol:** Solo `ADMIN`

**Response `204 No Content`**

---

## Módulo: Descuentos

Base path: `/api/v1/discounts`  
**Autenticación requerida:** Sí — solo `ADMIN`

---

### GET /api/v1/discounts

Lista todos los descuentos.

**Response `200 OK`:**

```json
[
  {
    "id": 1,
    "name": "Descuento Verano",
    "discountType": "PERCENTAGE",
    "value": 15.00,
    "productId": null,
    "subcategoryId": 3,
    "categoryId": null,
    "startsAt": "2026-12-01T00:00:00Z",
    "endsAt": "2027-01-31T23:59:59Z",
    "active": true
  }
]
```

---

### GET /api/v1/discounts/{id}

**Response `200 OK`:** `DiscountResponse`

---

### POST /api/v1/discounts

Crea un descuento.

**Request body:**

```json
{
  "name": "Descuento Verano",
  "discountType": "PERCENTAGE",
  "value": 15.00,
  "subcategoryId": 3,
  "startsAt": "2026-12-01T00:00:00Z",
  "endsAt": "2027-01-31T23:59:59Z",
  "active": true
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `name` | string | Sí | Máx 200 chars |
| `discountType` | string | Sí | `PERCENTAGE` o `FIXED` |
| `value` | number | Sí | Mín 0.01, 2 decimales |
| `productId` | UUID | No | Aplica a producto específico |
| `subcategoryId` | integer | No | Aplica a subcategoría |
| `categoryId` | integer | No | Aplica a categoría |
| `startsAt` | string (ISO 8601) | No | Fecha de inicio |
| `endsAt` | string (ISO 8601) | No | Fecha de fin |
| `active` | boolean | No | Default `true` |

> **Prioridad de aplicación:** Producto > Subcategoría > Categoría

**Response `201 Created`:** `DiscountResponse`

---

### PUT /api/v1/discounts/{id}

**Request body:** igual a POST

**Response `200 OK`:** `DiscountResponse`

---

### DELETE /api/v1/discounts/{id}

**Response `204 No Content`**

---

## Módulo: Inventario

Base path: `/api/v1/inventory/stocks`  
**Autenticación requerida:** Sí

---

### GET /api/v1/inventory/stocks

Lista paginada de todos los stocks.  
**Rol:** `ADMIN` o `CAJERO` (el cajero solo consulta; ajustar e historial siguen siendo solo `ADMIN`)

**Query params:** `page`, `size`, `sort`

**Response `200 OK`:**

```json
{
  "content": [
    {
      "id": "stock-uuid-...",
      "variantId": "a1b2c3d4-...",
      "quantity": 42,
      "updatedAt": "2026-04-27T08:00:00Z"
    }
  ],
  "totalElements": 350,
  "totalPages": 18,
  "size": 20,
  "number": 0,
  "first": true,
  "last": false,
  "empty": false
}
```

---

### GET /api/v1/inventory/stocks/by-variants

Stock de varias variantes en una sola llamada (lo usa la búsqueda del inventario).  
**Rol:** `ADMIN` o `CAJERO`

**Query params:** `variantIds` — UUIDs separados por coma (1 a 100).

**Response `200 OK`:** `StockResponse[]` (mismo formato que el listado). Las variantes sin registro de stock no se incluyen; el frontend las muestra con cantidad 0.

**Errores:** `400` si la lista está vacía o tiene más de 100 elementos.

---

### GET /api/v1/inventory/stocks/{variantId}

Obtiene el stock actual de una variante.  
**Rol:** Cualquiera autenticado

**Path params:** `variantId` (UUID)

**Response `200 OK`:**

```json
{
  "id": "stock-uuid-...",
  "variantId": "a1b2c3d4-...",
  "quantity": 42,
  "updatedAt": "2026-04-27T08:00:00Z"
}
```

---

### PUT /api/v1/inventory/stocks/adjust

Ajusta el stock de una variante (p.ej. carga inicial o corrección manual).  
**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "variantId": "a1b2c3d4-...",
  "quantity": 100,
  "notes": "Carga inicial de temporada"
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `variantId` | UUID | Sí | Debe existir |
| `quantity` | integer | Sí | Mín 0 |
| `notes` | string | No | — |

**Response `200 OK`:** `StockResponse`

---

### GET /api/v1/inventory/stocks/{variantId}/history

Obtiene el historial de movimientos de stock.  
**Rol:** Solo `ADMIN`

**Query params:** `page`, `size`

**Response `200 OK`:**

```json
{
  "content": [
    {
      "id": "entry-uuid-...",
      "variantId": "a1b2c3d4-...",
      "movementType": "SALE_DECREMENT",
      "quantity": 2,
      "saleId": "venta-uuid-...",
      "notes": null,
      "createdBy": "user-uuid-...",
      "createdAt": "2026-04-27T10:15:00Z"
    }
  ],
  "totalElements": 55,
  "totalPages": 3,
  "size": 20,
  "number": 0
}
```

`movementType` puede ser: `SALE_DECREMENT`, `RETURN_INCREMENT`, `ADJUSTMENT`

---

## Módulo: Ventas

Base path: `/api/v1/sales`  
**Autenticación requerida:** Sí

### Ciclo de vida de una venta

```
DRAFT  →  [agregar/quitar items]  →  COMPLETED
  └─────────────────────────────→  CANCELLED

COMPLETED  →  RETURNED (solo ADMIN)
```

---

### POST /api/v1/sales

Crea una nueva venta en estado `DRAFT`.  
**Rol:** Cualquiera autenticado

**Request body:**

```json
{
  "paymentMethod": "CASH",
  "notes": "Cliente frecuente",
  "customerId": null
}
```

| Campo | Tipo | Requerido | Opciones |
|-------|------|-----------|----------|
| `paymentMethod` | string | Sí | `CASH`, `CARD`, `TRANSFER`, `MIXED` |
| `notes` | string | No | — |
| `customerId` | UUID | No | Requerido más adelante en `/complete` si la venta termina siendo (parcial o totalmente) a crédito — ver [Módulo: Clientes](#módulo-clientes) |

**Response `201 Created`:** `SaleResponse`

---

### GET /api/v1/sales/{id}

Obtiene el detalle de una venta.  
**Rol:** Cualquiera autenticado

**Response `200 OK`:**

```json
{
  "id": "sale-uuid-...",
  "cashierId": "user-uuid-...",
  "paymentMethod": "CASH",
  "status": "DRAFT",
  "totalAmount": 75000.00,
  "customerId": null,
  "creditAmount": null,
  "refundAmount": null,
  "notes": "Cliente frecuente",
  "items": [
    {
      "id": "item-uuid-...",
      "variantId": "a1b2c3d4-...",
      "productName": "Camiseta Básica",
      "sku": "CAM-BAS-M-BLA",
      "size": "M",
      "color": "Blanco",
      "unitPrice": 21250.00,
      "originalPrice": 25000.00,
      "discountName": "Descuento Verano",
      "quantity": 2,
      "subtotal": 42500.00
    }
  ],
  "completedAt": null,
  "createdAt": "2026-04-27T10:00:00Z"
}
```

> **Nota:** `unitPrice` es el precio final pagado (con descuento aplicado). `originalPrice` es el precio base sin descuento. Ambos son inmutables una vez completada la venta.

---

### GET /api/v1/sales/my

Lista las ventas del usuario autenticado (paginado).  
**Rol:** Cualquiera autenticado

**Query params:** `page`, `size`

**Response `200 OK`:** `Page<SaleResponse>`

---

### GET /api/v1/sales

Lista todas las ventas del sistema (paginado).  
**Rol:** Solo `ADMIN`

**Query params:**

| Param | Tipo | Descripción |
|-------|------|-------------|
| `status` | string | Filtrar por estado: `DRAFT`, `COMPLETED`, `CANCELLED`, `RETURNED` |
| `page` | integer | — |
| `size` | integer | — |

**Response `200 OK`:** `Page<SaleResponse>`

---

### POST /api/v1/sales/{id}/items

Agrega un ítem a una venta en estado `DRAFT`.  
**Rol:** Cualquiera autenticado

**Request body:**

```json
{
  "variantId": "a1b2c3d4-...",
  "quantity": 2
}
```

| Campo | Tipo | Requerido | Validación |
|-------|------|-----------|------------|
| `variantId` | UUID | Sí | Debe existir y estar activa |
| `quantity` | integer | Sí | Mín 1 |

**Response `200 OK`:** `SaleResponse` (venta actualizada con el ítem)

---

### DELETE /api/v1/sales/{saleId}/items/{itemId}

Elimina un ítem de una venta en estado `DRAFT`.  
**Rol:** Cualquiera autenticado

**Response `200 OK`:** `SaleResponse` (venta actualizada)

---

### POST /api/v1/sales/{id}/complete

Completa una venta: descuenta stock, fija precios en snapshot, emite ticket.  
**Rol:** Cualquiera autenticado

> La venta debe tener al menos un ítem y stock suficiente para completarse.

**Request body (opcional):**

```json
{
  "creditAmount": 20000.00
}
```

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `creditAmount` | decimal | No | Monto de esta venta que queda a crédito ("fiado"). Se decide aquí (no al crear el DRAFT) porque el total recién se conoce en este punto. Si es menor al total, el resto se asume pagado por `paymentMethod`. Requiere que la venta tenga `customerId` (fijado en `POST /api/v1/sales`). Si se omite o es `0`, la venta se completa sin crédito, igual que hoy. |

**Response `200 OK`:** `SaleResponse` (con `status: "COMPLETED"`, `creditAmount` reflejado si aplica)

**Errores:**
- `422` — Stock insuficiente en alguna variante, o crédito insuficiente en el cliente (`creditLimit` excedido en customer-service)
- `409` — La venta no está en estado `DRAFT`, o `creditAmount > 0` sin `customerId` en la venta, o `creditAmount` mayor al total

---

### POST /api/v1/sales/{id}/cancel

Cancela una venta en estado `DRAFT`.  
**Rol:** Cualquiera autenticado

**Response `200 OK`:** `SaleResponse` (con `status: "CANCELLED"`)

---

### POST /api/v1/sales/{id}/return

Devuelve una venta completada: devuelve el stock a inventario. Si la venta era (parcial o totalmente) a crédito, además revierte el cargo en customer-service.  
**Rol:** Solo `ADMIN`

**Response `200 OK`:** `SaleResponse` (con `status: "RETURNED"`, `refundAmount` reflejado si aplica)

> **Devolución de ventas a crédito — regla de negocio:** dado `sale.creditAmount` (lo que quedó fiado) y el saldo pendiente del cliente en ese momento (`customer.currentBalance`):
> - `montoAnulado = min(creditAmount, currentBalance)` — la porción que el cliente aún no había pagado; se anula del saldo (nunca queda negativo).
> - `montoReembolso = creditAmount - montoAnulado` — la porción que el cliente sí había pagado; la tienda se la reembolsa en efectivo (queda fuera del ledger de crédito, es una acción de caja) y se refleja en `SaleResponse.refundAmount`.
>
> Ejemplo: venta de $100 a crédito, el cliente ya abonó $60 (saldo pendiente $40). Al devolver: se anulan los $40 pendientes (saldo del cliente pasa a $0) y se reportan $60 a reembolsar en efectivo. Si no había pagado nada, `refundAmount` es $0 (todo se anula). Si ya había pagado todo, `refundAmount` es el monto completo (nada que anular en el ledger).

---

## Módulo: Clientes

Base path: `/api/v1/customers`  
**Autenticación requerida:** Sí

Directorio de clientes y ledger de crédito ("fiado"). El saldo (`currentBalance`) es un valor derivado del historial de movimientos — nunca se edita directamente, solo a través de cargos, pagos o ajustes.

---

### POST /api/v1/customers

Crea un cliente.  
**Rol:** `ADMIN`, `CAJERO`

**Request body:**

```json
{
  "fullName": "María Pérez",
  "documentId": "1234567890",
  "phone": "3001234567",
  "email": "maria@example.com",
  "creditLimit": 500000.00
}
```

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `fullName` | string | Sí | — |
| `documentId` | string | No | Único si se provee |
| `phone` | string | No | — |
| `email` | string | No | Formato válido |
| `creditLimit` | decimal | No | `null` = sin tope de crédito |

**Response `201 Created`:** `CustomerResponse`

---

### GET /api/v1/customers

Busca/lista clientes activos (paginado).  
**Rol:** `ADMIN`, `CAJERO`

**Query params:** `search` (nombre o documento), `page`, `size`

**Response `200 OK`:** `Page<CustomerResponse>`

---

### GET /api/v1/customers/{id}

Detalle de un cliente, incluye `currentBalance`.  
**Rol:** `ADMIN`, `CAJERO`

**Response `200 OK`:**

```json
{
  "id": "customer-uuid-...",
  "fullName": "María Pérez",
  "documentId": "1234567890",
  "phone": "3001234567",
  "email": "maria@example.com",
  "active": true,
  "creditLimit": 500000.00,
  "currentBalance": 120000.00,
  "createdAt": "2026-06-01T10:00:00Z",
  "updatedAt": "2026-07-01T15:30:00Z"
}
```

---

### PUT /api/v1/customers/{id}

Edita datos del cliente, incluido `creditLimit`.  
**Rol:** Solo `ADMIN`

**Request body:** igual que `POST /api/v1/customers`

**Response `200 OK`:** `CustomerResponse`

---

### DELETE /api/v1/customers/{id}

Desactiva el cliente (soft delete, `active = false`). El historial de movimientos se conserva.  
**Rol:** Solo `ADMIN`

**Response `204 No Content`**

---

### POST /api/v1/customers/{id}/credit-charges

Registra un cargo a crédito. **Solo interno:** lo invoca `sales-service` al completar una venta con `creditAmount > 0`. Desde el gateway responde `404`, y el servicio exige el header `X-Internal-Call: true` (que el gateway elimina de las peticiones externas), para que no se pueda generar deuda sin una venta. Para correcciones manuales usar `POST /adjustments` (solo `ADMIN`).  
**Rol:** `ADMIN`, `CAJERO` (propagado por `sales-service`)

**Request body:**

```json
{
  "saleId": "sale-uuid-...",
  "amount": 20000.00
}
```

**Response `201 Created`:** `CreditMovementResponse`

**Errores:**
- `422` — El cargo excede el `creditLimit` del cliente
- `409` — El cliente está inactivo

---

### POST /api/v1/customers/{id}/credit-reversals

Revierte (total o parcialmente) el cargo de una venta a crédito cuando se devuelve la venta. **Solo interno:** lo invoca `sales-service` al procesar `POST /api/v1/sales/{id}/return` sobre una venta con `creditAmount > 0`; mismas restricciones que `credit-charges`.  
**Rol:** `ADMIN`, `CAJERO` (propagado por `sales-service`)

**Request body:**

```json
{
  "saleId": "sale-uuid-...",
  "amount": 100000.00
}
```

`amount` es el `creditAmount` original de la venta (no el saldo pendiente — el cálculo de cuánto se anula vs. cuánto se reembolsa lo hace el servidor).

**Response `201 Created`:**

```json
{
  "customerId": "customer-uuid-...",
  "saleId": "sale-uuid-...",
  "reversedAmount": 40000.00,
  "refundAmount": 60000.00,
  "newBalance": 0.00,
  "movementId": "movement-uuid-..."
}
```

| Campo | Descripción |
|-------|-------------|
| `reversedAmount` | Porción del cargo que aún no se había pagado; se anuló del saldo del cliente (`min(amount, saldo antes de la reversa)`) |
| `refundAmount` | Porción que el cliente ya había pagado; la tienda debe reembolsarla en efectivo — no toca el ledger de crédito |
| `movementId` | `null` si `reversedAmount` es `0` (no queda nada que anular en el ledger, ej. cliente ya había pagado todo) |

> Este endpoint es idempotente por `customerId` + `saleId`: si `sales-service` reintenta la llamada (ej. timeout), no se duplica el movimiento en el ledger — se devuelve el resultado ya persistido de la primera ejecución.

---

### POST /api/v1/customers/{id}/payments

Registra un abono del cliente; reduce `currentBalance`.  
**Rol:** `ADMIN`, `CAJERO`

**Request body:**

```json
{
  "amount": 50000.00,
  "referenceNote": "Abono en efectivo"
}
```

**Response `201 Created`:** `CreditMovementResponse`

**Errores:**
- `409` — El monto del abono excede el saldo actual del cliente

---

### POST /api/v1/customers/{id}/adjustments

Ajuste manual del saldo (positivo aumenta la deuda, negativo la condona/reduce).  
**Rol:** Solo `ADMIN`

**Request body:**

```json
{
  "amount": -15000.00,
  "referenceNote": "Corrección de cobro duplicado"
}
```

**Response `201 Created`:** `CreditMovementResponse`

**Errores:**
- `409` — El ajuste resultaría en un saldo negativo

---

### GET /api/v1/customers/{id}/balance

Saldo actual y crédito disponible.  
**Rol:** `ADMIN`, `CAJERO`

**Response `200 OK`:**

```json
{
  "customerId": "customer-uuid-...",
  "currentBalance": 120000.00,
  "creditLimit": 500000.00,
  "availableCredit": 380000.00
}
```

---

### GET /api/v1/customers/{id}/movements

Ledger paginado de movimientos (estado de cuenta), más reciente primero.  
**Rol:** `ADMIN`, `CAJERO`

**Query params:** `page`, `size`

**Response `200 OK`:** `Page<CreditMovementResponse>`

```json
{
  "content": [
    {
      "id": "movement-uuid-...",
      "customerId": "customer-uuid-...",
      "movementType": "CHARGE",
      "amount": 20000.00,
      "saleId": "sale-uuid-...",
      "referenceNote": null,
      "createdBy": "user-uuid-...",
      "createdAt": "2026-07-01T15:30:00Z"
    }
  ]
}
```

---

## Módulo: Reportes

Base path: `/api/v1/reports`  
**Autenticación requerida:** Sí — solo `ADMIN`

---

### GET /api/v1/reports/dashboard

Devuelve métricas resumidas para el dashboard (StatCards).

**Response `200 OK`:**

```json
{
  "totalCompletedSales": 120,
  "totalRevenue": 3500000.00,
  "todaySalesCount": 5,
  "todayRevenue": 125000.00,
  "topProducts": [
    {
      "productName": "Camiseta Básica",
      "sku": "CAM-BAS-M-BLA",
      "unitsSold": 45,
      "revenue": 1012500.00
    }
  ]
}
```

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `totalCompletedSales` | integer | Total de ventas completadas históricas |
| `totalRevenue` | number | Ingresos totales históricos |
| `todaySalesCount` | integer | Ventas completadas el día de hoy (UTC) |
| `todayRevenue` | number | Ingresos del día de hoy (UTC) |
| `topProducts` | array | Top 5 productos por unidades vendidas |

---

### GET /api/v1/reports/sales

Genera y descarga el reporte de ventas en formato Excel (`.xlsx`).

**Response `200 OK`:**
- `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `Content-Disposition: attachment; filename="sales-report.xlsx"`
- Body: bytes del archivo Excel

---

### GET /api/v1/reports/top-products

Genera y descarga el reporte de productos más vendidos.

**Response `200 OK`:**
- `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `Content-Disposition: attachment; filename="top-products.xlsx"`
- Body: bytes del archivo Excel

---

## Módulo: Image Service

Base path: `/api/v1/images`

Gestiona la subida de archivos de imagen a AWS S3 y el registro de sus metadatos. Las imágenes se asocian a una entidad del sistema (`entityType` + `entityId`) sin FK física — la integridad es responsabilidad del llamador.

---

### POST /api/v1/images/upload

Sube una imagen al bucket S3 y registra sus metadatos en base de datos.  
**Autenticación requerida:** Sí — `ADMIN` o `CAJERO`  
**Content-Type:** `multipart/form-data`

**Form fields:**

| Campo | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `file` | binary | Sí | Imagen a subir. Formatos: `image/jpeg`, `image/png`, `image/webp`, `image/x-icon`, `image/vnd.microsoft.icon`. Máx 5 MB |
| `entityType` | string | Sí | Tipo de entidad propietaria. Ver enum `EntityType` |
| `entityId` | string (UUID) | Sí | UUID de la entidad propietaria |

**Response `201 Created`:**

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "url": "https://totalmoda-images.s3.us-east-1.amazonaws.com/PRODUCT/abc-uuid/xyz-uuid.jpg",
  "originalFilename": "camiseta-frontal.jpg",
  "storedKey": "PRODUCT/abc-uuid/xyz-uuid.jpg",
  "contentType": "image/jpeg",
  "sizeBytes": 204800,
  "entityType": "PRODUCT",
  "entityId": "abc-uuid",
  "uploadedBy": "user-uuid",
  "uploadedAt": "2026-04-29T10:30:00Z",
  "active": true
}
```

**Errores:**
- `415` — Tipo de archivo no permitido (solo jpeg, png, webp, ico)
- `413` — Archivo supera el límite de 5 MB

---

### GET /api/v1/images

Lista todas las imágenes activas de una entidad.  
**Autenticación requerida:** No

**Query params:**

| Param | Tipo | Requerido | Descripción |
|-------|------|-----------|-------------|
| `entityType` | string | Sí | `PRODUCT`, `VARIANT`, `BRAND`, `USER_AVATAR` |
| `entityId` | string (UUID) | Sí | UUID de la entidad |

**Response `200 OK`:**

```json
[
  {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "url": "https://totalmoda-images.s3.us-east-1.amazonaws.com/PRODUCT/abc-uuid/xyz-uuid.jpg",
    "originalFilename": "camiseta-frontal.jpg",
    "storedKey": "PRODUCT/abc-uuid/xyz-uuid.jpg",
    "contentType": "image/jpeg",
    "sizeBytes": 204800,
    "entityType": "PRODUCT",
    "entityId": "abc-uuid",
    "uploadedBy": "user-uuid",
    "uploadedAt": "2026-04-29T10:30:00Z",
    "active": true
  }
]
```

---

### GET /api/v1/images/{id}

Obtiene el detalle de una imagen activa por su UUID.  
**Autenticación requerida:** No

**Path params:** `id` (UUID)

**Response `200 OK`:** `ImageResponse` (misma estructura que el array anterior)

**Errores:**
- `404` — Imagen no encontrada o inactiva

---

### DELETE /api/v1/images/{id}

Soft-delete de una imagen: marca `active = false` en base de datos. El objeto en S3 no se elimina para preservar caché y evitar enlaces rotos en servicios que ya lo referenciaron.  
**Autenticación requerida:** Sí — solo `ADMIN`

**Path params:** `id` (UUID)

**Response `204 No Content`**

**Errores:**
- `404` — Imagen no encontrada

---

## Tipos y Enums

### EntityType
| Valor | Descripción |
|-------|-------------|
| `PRODUCT` | Imagen de producto |
| `VARIANT` | Imagen de variante (color/talla específica) |
| `BRAND` | Logo de marca |
| `USER_AVATAR` | Avatar de usuario |

### PaymentMethod
| Valor | Descripción |
|-------|-------------|
| `CASH` | Efectivo |
| `CARD` | Tarjeta |
| `TRANSFER` | Transferencia bancaria |
| `MIXED` | Pago mixto (combinación de métodos) |

### SaleStatus
| Valor | Descripción |
|-------|-------------|
| `DRAFT` | Borrador — se pueden agregar/quitar ítems |
| `COMPLETED` | Completada — stock descontado, precio fijo |
| `CANCELLED` | Cancelada |
| `RETURNED` | Devuelta — stock restituido |

### DiscountType
| Valor | Descripción |
|-------|-------------|
| `PERCENTAGE` | Descuento porcentual (p.ej. 15%) |
| `FIXED` | Descuento de monto fijo (p.ej. $5.000) |

### MovementType (Inventario)
| Valor | Descripción |
|-------|-------------|
| `SALE_DECREMENT` | Decremento por venta completada |
| `RETURN_INCREMENT` | Incremento por devolución |
| `ADJUSTMENT` | Ajuste manual por admin |

### CreditMovementType (Clientes)
| Valor | Descripción |
|-------|-------------|
| `CHARGE` | Cargo por una venta a crédito ("fiado") |
| `PAYMENT` | Abono del cliente, reduce el saldo |
| `ADJUSTMENT` | Corrección manual del saldo (solo `ADMIN`); puede ser positiva o negativa |
| `REVERSAL` | Anulación (total o parcial) de un `CHARGE` al devolver una venta a crédito |

### Role
| Valor | Descripción |
|-------|-------------|
| `ADMIN` | Administrador — acceso completo |
| `CAJERO` | Cajero — acceso a ventas y consultas |

---

## Paginación

Los endpoints paginados devuelven el formato estándar de Spring Page:

```json
{
  "content": [ /* array de items */ ],
  "totalElements": 150,
  "totalPages": 8,
  "size": 20,
  "number": 0,
  "first": true,
  "last": false,
  "empty": false
}
```

Los query params para controlar la paginación son:

| Param | Default | Descripción |
|-------|---------|-------------|
| `page` | `0` | Número de página (base 0) |
| `size` | `20` | Items por página |
| `sort` | varía | Campo de ordenamiento, p.ej. `sort=createdAt,desc` |

---

## Ejemplo de flujo completo: Subir y asociar una imagen a un producto

```bash
# 1. Login
POST /api/v1/auth/login
{ "email": "admin@totalmoda.com", "password": "<contraseña-admin>" }
# → token: "eyJ..."

# 2. Subir archivo al bucket S3 (multipart/form-data)
POST /api/v1/images/upload
Authorization: Bearer eyJ...
Content-Type: multipart/form-data
  file=<archivo.jpg>
  entityType=PRODUCT
  entityId=<product-uuid>
# → { "id": "img-uuid", "url": "https://totalmoda-images.s3.us-east-1.amazonaws.com/PRODUCT/.../xxx.jpg", ... }

# 3. Registrar la URL en el catálogo de productos
POST /api/v1/products/<product-uuid>/images
Authorization: Bearer eyJ...
{ "imageUrl": "https://totalmoda-images.s3.us-east-1.amazonaws.com/PRODUCT/.../xxx.jpg", "displayOrder": 0, "primary": true }
# → { "id": "product-img-uuid", "imageUrl": "...", "displayOrder": 0, "primary": true }
```

---

## Ejemplo de flujo completo: Crear y completar una venta

```bash
# 1. Login
POST /api/v1/auth/login
{ "email": "cajero@totalmoda.com", "password": "<contraseña-cajero>" }
# → token: "eyJ..."

# 2. Crear venta borrador
POST /api/v1/sales
Authorization: Bearer eyJ...
{ "paymentMethod": "CASH" }
# → { "id": "sale-uuid", "status": "DRAFT", "items": [] }

# 3. Agregar ítems
POST /api/v1/sales/sale-uuid/items
Authorization: Bearer eyJ...
{ "variantId": "variant-uuid", "quantity": 2 }
# → SaleResponse con items y totalAmount actualizado

# 4. Completar venta
POST /api/v1/sales/sale-uuid/complete
Authorization: Bearer eyJ...
# → SaleResponse con status: "COMPLETED", precios fijos en snapshot
```
