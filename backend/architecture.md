# Total Moda — Arquitectura de Microservicios

## Tabla de Contenidos

1. [Visión General](#vision-general)
2. [Mapa de Servicios](#mapa-de-servicios)
3. [eureka-server](#eureka-server)
4. [gateway-service](#gateway-service)
5. [auth-service](#auth-service)
6. [product-service](#product-service)
7. [inventory-service](#inventory-service)
8. [sales-service](#sales-service)
9. [report-service](#report-service)
10. [image-service](#image-service)
11. [customer-service](#customer-service)
12. [Docker Compose — Definición de Servicios](#docker-compose)
13. [Variables de Entorno — Referencia Completa](#variables-de-entorno)

---

## 1. Visión General

**Total Moda** es un sistema de gestión para tiendas de ropa con catálogo público en línea. La arquitectura sigue el patrón de microservicios con un API Gateway centralizado, autenticación basada en JWT y base de datos PostgreSQL con un schema dedicado por servicio.

### Principios arquitectónicos

| Principio | Decisión |
|-----------|----------|
| Límite de dominio | Un schema PostgreSQL por servicio; sin FK físicas entre schemas |
| Comunicación síncrona | REST via OpenFeign entre servicios internos |
| Autenticación | JWT validado en el Gateway; identidad propagada via headers X-User-Id / X-User-Role |
| Integridad cross-schema | Responsabilidad de la capa de aplicación, no de la base de datos |
| Inmutabilidad de datos históricos | `sale_items` con snapshot; `inventory_entries` como log de auditoría |
| Exportación | Apache POI en report-service; nunca en sales-service |

---

## 2. Mapa de Servicios

```
                        ┌─────────────────────────────────┐
                        │          React Frontend          │
                        │  (Vite — rutas auth + públicas)  │
                        └──────────────┬──────────────────┘
                                       │ HTTP/REST
                        ┌──────────────▼──────────────────┐
                        │        gateway-service           │
                        │  Spring Cloud Gateway :8080      │
                        │  • Enruta por prefijo /api/v1/   │
                        │  • Valida JWT (excepto /public/)  │
                        │  • Inyecta X-User-Id, X-User-Role │
                        └──┬──────┬──────┬──────┬──────────┬┘
                           │      │      │      │           │
              ┌────────────▼─┐ ┌──▼───┐ ┌▼────┐ ┌▼──────────┐ ┌────────────┐
              │ auth-service  │ │prod- │ │inv- │ │sales-     │ │image-      │
              │    :8081      │ │svc   │ │svc  │ │service    │ │service     │
              │               │ │:8082 │ │:8083│ │:8084      │ │:8086 ──► S3│
              └───────────────┘ └──┬───┘ └──┬──┘ └─────┬─────┘ └─────┬──────┘
                                   │        │           │             │
                                   └────────┤           │             │
                                            │    ┌──────▼──────┐      │
                                            │    │report-svc   │      │
                                            └────│   :8085     │      │
                                                 └─────────────┘      │
                                   ┌───────────────────────────────┐  │
                                   │  PostgreSQL :5432              │◄─┘
                                   │  schemas: auth, products,      │
                                   │  inventory, sales, images      │
                                   └─────────────────────────────────┘
```

> Nota: el diagrama anterior no incluye `customer-service` (:8087) para no romper el alineado ASCII — ver la tabla siguiente, que es la referencia autoritativa.

### Tabla de puertos y prefijos de ruta

| Servicio | Puerto | Prefijo Gateway | Schema DB |
|----------|--------|-----------------|-----------|
| eureka-server | 8761 | — (directo) | — |
| gateway-service | 8080 | — | — |
| auth-service | 8081 | `/api/v1/auth` | `auth` |
| product-service | 8082 | `/api/v1/products`, `/api/v1/public/products` | `products` |
| inventory-service | 8083 | `/api/v1/inventory` | `inventory` |
| sales-service | 8084 | `/api/v1/sales` | `sales` |
| report-service | 8085 | `/api/v1/reports` | — (lee otros servicios) |
| image-service | 8086 | `/api/v1/images` | `images` |
| customer-service | 8087 | `/api/v1/customers` | `customers` |

---

## 3. eureka-server

### Responsabilidad y límites

- Registro y descubrimiento de todos los microservicios del ecosistema.
- Dashboard web de visualización en `http://localhost:8761` — muestra instancias registradas, estado de salud y metadatos.
- Modo standalone (sin peers de replicación) — adecuado para el entorno de desarrollo actual.
- No contiene lógica de negocio ni acceso a base de datos.
- Self-preservation desactivado en dev para que los registros caducados se eliminen rápidamente.

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.cloud</groupId>
        <artifactId>spring-cloud-starter-netflix-eureka-server</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.eureka
└── EurekaServerApplication.java    # @SpringBootApplication + @EnableEurekaServer
```

### Endpoints expuestos

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/` | Dashboard de Eureka (UI web) |
| GET | `/eureka/apps` | Registro completo en XML/JSON |
| GET | `/actuator/health` | Health check del servidor |

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: eureka-server

server:
  port: 8761

eureka:
  instance:
    hostname: ${EUREKA_HOSTNAME:localhost}
  client:
    register-with-eureka: false   # No se registra a sí mismo
    fetch-registry: false          # No necesita clonar el registro
    service-url:
      defaultZone: http://${eureka.instance.hostname}:${server.port}/eureka
  server:
    wait-time-in-ms-when-sync-empty: 0
    enable-self-preservation: false
```

### Configuración cliente en cada microservicio

Todos los servicios incluyen esta configuración en su `application.yml`:

```yaml
eureka:
  client:
    service-url:
      defaultZone: http://${EUREKA_HOST:eureka-server}:8761/eureka
  instance:
    prefer-ip-address: true
```

---

## 4. gateway-service

### Responsabilidad y límites

El gateway es el único punto de entrada externo. Sus responsabilidades son:

- Enrutamiento de peticiones hacia los microservicios por prefijo de ruta.
- Validación del token JWT en cada petición (excepto rutas públicas y `/api/v1/auth/login`).
- Extracción de claims del JWT (`userId`, `role`) e inyección de headers `X-User-Id` y `X-User-Role` hacia los servicios downstream.
- Filtro de rate limiting básico (configurable via Redis si se añade en el futuro).
- No contiene lógica de negocio ni acceso a base de datos.

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.cloud</groupId>
        <artifactId>spring-cloud-starter-gateway</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    <!-- JWT -->
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-api</artifactId>
        <version>0.12.6</version>
    </dependency>
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-impl</artifactId>
        <version>0.12.6</version>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-jackson</artifactId>
        <version>0.12.6</version>
        <scope>runtime</scope>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.gateway
├── config/
│   ├── GatewayConfig.java          # Definición de rutas programática
│   └── SecurityConfig.java         # Bean ReactiveSecurityConfig (sin sesión)
├── filter/
│   ├── JwtAuthenticationFilter.java  # GatewayFilter — valida JWT, inyecta headers
│   └── RequestLoggingFilter.java     # GlobalFilter — MDC trace-id
├── exception/
│   └── GatewayExceptionHandler.java  # ErrorWebExceptionHandler personalizado
└── GatewayApplication.java
```

### Endpoints expuestos (no propios — solo rutas)

El gateway no expone endpoints de negocio propios. Sí expone:

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/actuator/health` | No | Health check del gateway |

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: gateway-service
  cloud:
    gateway:
      routes:
        - id: auth-service
          uri: http://auth-service:8081
          predicates:
            - Path=/api/v1/auth/**
          filters:
            - RewritePath=/api/v1/auth/(?<segment>.*), /api/v1/auth/${segment}

        - id: product-service-public
          uri: http://product-service:8082
          predicates:
            - Path=/api/v1/public/products/**
          # Sin filtro JWT — ruta pública

        - id: product-service
          uri: http://product-service:8082
          predicates:
            - Path=/api/v1/products/**
          filters:
            - JwtAuthentication

        - id: inventory-service
          uri: http://inventory-service:8083
          predicates:
            - Path=/api/v1/inventory/**
          filters:
            - JwtAuthentication

        - id: sales-service
          uri: http://sales-service:8084
          predicates:
            - Path=/api/v1/sales/**
          filters:
            - JwtAuthentication

        - id: report-service
          uri: http://report-service:8085
          predicates:
            - Path=/api/v1/reports/**
          filters:
            - JwtAuthentication

app:
  jwt:
    secret: ${JWT_SECRET}
    # Solo se usa para verificar firma — no emite tokens
```

---

## 5. auth-service

### Responsabilidad y límites

- Registro implícito (solo Admin puede crear usuarios).
- Login con email + contraseña; emite JWT firmado con claims `userId`, `role`, `jti`.
- Revocación de tokens via tabla `auth.sessions` (JTI único por sesión activa).
- Logout: marca la sesión como revocada en `auth.sessions`.
- Gestión de usuarios (CRUD) — solo rol ADMIN.
- Endpoint interno `/api/v1/auth/validate` consumido por el gateway para verificar JTI.

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-api</artifactId>
        <version>0.12.6</version>
    </dependency>
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-impl</artifactId>
        <version>0.12.6</version>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>io.jsonwebtoken</groupId>
        <artifactId>jjwt-jackson</artifactId>
        <version>0.12.6</version>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-core</artifactId>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.auth
├── config/
│   ├── SecurityConfig.java         # Desactiva CSRF, stateless, rutas permitidas
│   ├── JpaConfig.java              # @EnableJpaRepositories, search_path=auth
│   └── JwtConfig.java              # Bean JwtService con secreto y expiración
├── controller/
│   ├── AuthController.java         # POST /login, POST /logout, POST /validate
│   └── UserController.java         # CRUD usuarios (solo ADMIN)
├── service/
│   ├── AuthService.java
│   ├── UserService.java
│   └── JwtService.java             # Generación, validación, extracción de claims
├── repository/
│   ├── UserRepository.java
│   ├── RoleRepository.java
│   └── SessionRepository.java
├── entity/
│   ├── User.java                   # @Table(schema="auth", name="users")
│   ├── Role.java
│   └── Session.java
├── dto/
│   ├── request/
│   │   ├── LoginRequest.java
│   │   ├── CreateUserRequest.java
│   │   └── UpdateUserRequest.java
│   └── response/
│       ├── LoginResponse.java      # { token, expiresAt, userId, role }
│       ├── UserResponse.java
│       └── TokenValidationResponse.java
└── exception/
    ├── GlobalExceptionHandler.java
    ├── InvalidCredentialsException.java
    └── TokenRevokedException.java
```

### Endpoints REST

| Método | Ruta | Auth | Rol | Descripción |
|--------|------|------|-----|-------------|
| POST | `/api/v1/auth/login` | No | — | Login; retorna JWT + datos de sesión |
| POST | `/api/v1/auth/logout` | Sí | Cualquiera | Revoca JTI en `auth.sessions` |
| GET | `/api/v1/auth/validate` | Interna | — | Valida JTI activo (consumido por gateway) |
| GET | `/api/v1/auth/users` | Sí | ADMIN | Lista usuarios paginada |
| POST | `/api/v1/auth/users` | Sí | ADMIN | Crea usuario |
| GET | `/api/v1/auth/users/{id}` | Sí | ADMIN | Detalle de usuario |
| PUT | `/api/v1/auth/users/{id}` | Sí | ADMIN | Actualiza usuario |
| PATCH | `/api/v1/auth/users/{id}/deactivate` | Sí | ADMIN | Desactiva usuario (soft delete) |
| GET | `/api/v1/auth/me` | Sí | Cualquiera | Perfil del usuario autenticado |

### OpenFeign clients consumidos

Ninguno. auth-service es autónomo.

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: auth-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:5432/${DB_NAME:totalmoda}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate
    properties:
      hibernate:
        default_schema: auth
  flyway:
    schemas: auth
    locations: classpath:db/migration/auth

app:
  jwt:
    secret: ${JWT_SECRET}
    expiration-ms: ${JWT_EXPIRATION_MS:86400000}   # 24 horas por defecto
```

---

## 6. product-service

### Responsabilidad y límites

- CRUD de marcas, categorías, subcategorías, productos y variantes (tamaño + color + SKU).
- Gestión de imágenes de productos (URLs externas o paths).
- Gestión de descuentos (porcentaje o monto fijo, alcance: producto, categoría o global).
- Catálogo público de solo lectura (sin autenticación) en rutas `/api/v1/public/products/**`.
- Resolución de descuentos aplicables a un producto/variante en un momento dado (consumido por sales-service).
- Verificación de existencia de variante y consulta de precio efectivo (consumido por sales-service).
- Resolución de variante por código de barras físico (`barcode`, nullable/único) para escaneo en el POS, y generación de códigos EAN-13 aleatorios bajo demanda.

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-cache</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-core</artifactId>
    </dependency>
    <!-- Caché local (Caffeine) — opcional Redis en producción -->
    <dependency>
        <groupId>com.github.ben-manes.caffeine</groupId>
        <artifactId>caffeine</artifactId>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.product
├── config/
│   ├── JpaConfig.java              # search_path=products
│   ├── CacheConfig.java            # CaffeineCacheManager o RedisCacheManager
│   └── SecurityConfig.java         # Permite /api/v1/public/** sin auth
├── controller/
│   ├── CategoryController.java
│   ├── SubcategoryController.java
│   ├── BrandController.java
│   ├── ProductController.java
│   ├── VariantController.java
│   ├── DiscountController.java
│   └── PublicCatalogController.java  # Rutas /api/v1/public/products/**
├── service/
│   ├── CategoryService.java
│   ├── SubcategoryService.java
│   ├── BrandService.java
│   ├── ProductService.java
│   ├── VariantService.java
│   ├── DiscountService.java
│   └── DiscountResolutionService.java  # Lógica de prioridad de descuentos
├── repository/
│   ├── CategoryRepository.java
│   ├── SubcategoryRepository.java
│   ├── BrandRepository.java
│   ├── ProductRepository.java
│   ├── VariantRepository.java
│   ├── ImageRepository.java
│   └── DiscountRepository.java
├── entity/
│   ├── Category.java
│   ├── Subcategory.java
│   ├── Brand.java
│   ├── Product.java
│   ├── Variant.java
│   ├── ProductImage.java
│   └── Discount.java
├── dto/
│   ├── request/   # CreateProductRequest, UpdateProductRequest, CreateVariantRequest, etc.
│   └── response/  # ProductResponse, VariantResponse, DiscountResponse, VariantPriceResponse
├── exception/
│   ├── GlobalExceptionHandler.java
│   ├── ProductNotFoundException.java
│   └── DuplicateSkuException.java
└── mapper/
    └── ProductMapper.java          # MapStruct o conversión manual
```

### Endpoints REST

#### Administración (requieren JWT)

| Método | Ruta | Rol | Descripción |
|--------|------|-----|-------------|
| GET | `/api/v1/products/categories` | Cualquiera | Lista categorías activas |
| POST | `/api/v1/products/categories` | ADMIN | Crea categoría |
| PUT | `/api/v1/products/categories/{id}` | ADMIN | Actualiza categoría |
| GET | `/api/v1/products/subcategories` | Cualquiera | Lista subcategorías |
| POST | `/api/v1/products/subcategories` | ADMIN | Crea subcategoría |
| GET | `/api/v1/products/brands` | Cualquiera | Lista marcas |
| POST | `/api/v1/products/brands` | ADMIN | Crea marca |
| GET | `/api/v1/products` | Cualquiera | Lista productos (paginado, filtros) |
| POST | `/api/v1/products` | ADMIN | Crea producto |
| GET | `/api/v1/products/{id}` | Cualquiera | Detalle producto |
| PUT | `/api/v1/products/{id}` | ADMIN | Actualiza producto |
| PATCH | `/api/v1/products/{id}/deactivate` | ADMIN | Desactiva producto |
| POST | `/api/v1/products/{id}/variants` | ADMIN | Crea variante |
| GET | `/api/v1/products/{id}/variants` | Cualquiera | Lista variantes del producto |
| PUT | `/api/v1/products/variants/{variantId}` | ADMIN | Actualiza variante |
| GET | `/api/v1/products/variants/{variantId}` | Cualquiera | Detalle variante (precio efectivo, activo) |
| GET | `/api/v1/variants/barcode/{code}` | Cualquiera | Resuelve variante por código de barras físico (escaneo POS) |
| GET | `/api/v1/barcodes/generate` | Cualquiera | Genera un EAN-13 aleatorio sin persistir (utilidad previa a crear/editar variante) |
| GET | `/api/v1/products/variants/{variantId}/applicable-discount` | Interna | Descuento aplicable a variante (para sales-service) |
| GET | `/api/v1/products/discounts` | ADMIN | Lista descuentos |
| POST | `/api/v1/products/discounts` | ADMIN | Crea descuento |
| PATCH | `/api/v1/products/discounts/{id}/deactivate` | ADMIN | Desactiva descuento |

#### Catálogo público (sin JWT)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/v1/public/products` | Catálogo paginado con filtros (categoría, subcategoría, talla, color) |
| GET | `/api/v1/public/products/{id}` | Detalle público de producto con variantes activas |
| GET | `/api/v1/public/products/categories` | Categorías activas para filtros |

### OpenFeign clients consumidos

Ninguno. product-service es un productor de datos para otros servicios.

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: product-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:5432/${DB_NAME:totalmoda}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
  jpa:
    properties:
      hibernate:
        default_schema: products
  cache:
    type: caffeine
    caffeine:
      spec: maximumSize=500,expireAfterWrite=300s

app:
  public-catalog:
    cache-ttl-seconds: 300
```

---

## 7. inventory-service

### Responsabilidad y límites

- Mantenimiento del stock actual por variante (tabla `inventory.stocks`).
- Registro inmutable de movimientos de inventario (`inventory.inventory_entries`): entradas manuales, ajustes y devoluciones.
- Decremento atómico de stock al confirmar una venta (llamado desde sales-service).
- Incremento de stock al registrar una devolución (llamado desde sales-service).
- Consulta de stock disponible por variante o lista de variantes.
- No conoce precios ni datos del producto — solo trabaja con `variant_id` (UUID).

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-core</artifactId>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.inventory
├── config/
│   └── JpaConfig.java              # search_path=inventory
├── controller/
│   ├── StockController.java        # Consulta y ajuste de stock
│   └── InventoryEntryController.java  # Historial de movimientos
├── service/
│   ├── StockService.java           # decrementStock, incrementStock, getStock
│   └── InventoryEntryService.java  # createEntry (inmutable), queryHistory
├── repository/
│   ├── StockRepository.java        # findByVariantIdWithLock (SELECT FOR UPDATE)
│   └── InventoryEntryRepository.java
├── entity/
│   ├── Stock.java                  # @Table(schema="inventory", name="stocks")
│   └── InventoryEntry.java         # @Table(schema="inventory", name="inventory_entries")
├── dto/
│   ├── request/
│   │   ├── StockAdjustRequest.java   # { variantId, quantityDelta, notes, entryType }
│   │   ├── StockDecrementRequest.java  # { variantId, quantity, saleId }
│   │   └── StockIncrementRequest.java  # { variantId, quantity, saleId, reason }
│   └── response/
│       ├── StockResponse.java
│       └── InventoryEntryResponse.java
└── exception/
    ├── GlobalExceptionHandler.java
    └── InsufficientStockException.java
```

### Endpoints REST

| Método | Ruta | Auth | Rol | Descripción |
|--------|------|------|-----|-------------|
| GET | `/api/v1/inventory/stocks/{variantId}` | Sí | Cualquiera | Stock actual de una variante |
| POST | `/api/v1/inventory/stocks/batch` | Sí | Cualquiera | Stock de múltiples variantes (body: lista de UUIDs) |
| POST | `/api/v1/inventory/stocks/adjust` | Sí | ADMIN | Ajuste manual de stock (genera entrada tipo ADJUST) |
| POST | `/api/v1/inventory/stocks/entry` | Sí | ADMIN | Entrada de mercancía (tipo IN) |
| POST | `/api/v1/inventory/stocks/decrement` | Interna | — | Decremento por venta (llamado por sales-service) |
| POST | `/api/v1/inventory/stocks/increment` | Interna | — | Incremento por devolución (llamado por sales-service) |
| GET | `/api/v1/inventory/entries` | Sí | ADMIN | Historial de movimientos (paginado, filtros por variante/tipo/fecha) |
| GET | `/api/v1/inventory/entries/{variantId}` | Sí | ADMIN | Movimientos de una variante específica |

### OpenFeign clients consumidos

Ninguno directamente. inventory-service es invocado por sales-service.

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: inventory-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:5432/${DB_NAME:totalmoda}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
  jpa:
    properties:
      hibernate:
        default_schema: inventory
```

---

## 8. sales-service

### Responsabilidad y límites

- Creación y gestión del ciclo de vida de ventas (OPEN → COMPLETED → CANCELLED).
- Generación del `ticket_number` con formato `TM-YYYY-XXXXXX` (secuencia atómica).
- Registro de `sale_items` con snapshot inmutable (product_name, sku, size, color, unit_price copiados en el momento de la venta).
- Resolución del precio efectivo y descuento aplicable para cada variante al momento de vender (llama a product-service).
- Decremento atómico del stock al completar la venta (llama a inventory-service).
- Gestión de devoluciones (`sales.returns`) e incremento de stock correspondiente.
- Aplica lógica de descuentos (porcentaje o monto fijo) recibida desde product-service.
- Ventas (parcial o totalmente) a crédito ("fiado"): `Sale.customerId` + `Sale.creditAmount` (nullable). El monto a crédito se decide en `/complete` (una vez conocido el total), no al crear el DRAFT. Carga la deuda en customer-service dentro de la misma transacción local, con compensación de stock si el cargo falla.

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.cloud</groupId>
        <artifactId>spring-cloud-starter-openfeign</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-core</artifactId>
    </dependency>
    <dependency>
        <groupId>io.github.resilience4j</groupId>
        <artifactId>resilience4j-spring-boot3</artifactId>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.sales
├── config/
│   ├── JpaConfig.java              # search_path=sales
│   ├── FeignConfig.java            # Interceptor para propagar X-User-Id / X-Internal-Call
│   └── Resilience4jConfig.java
├── controller/
│   ├── SaleController.java
│   └── ReturnController.java
├── service/
│   ├── SaleService.java            # createSale, completeSale, cancelSale
│   ├── SaleItemService.java        # buildSnapshot, applyDiscount
│   ├── ReturnService.java          # createReturn, calcRefund
│   └── TicketNumberService.java    # generateTicketNumber (secuencia atómica)
├── client/
│   ├── ProductServiceClient.java   # OpenFeign → product-service
│   ├── InventoryServiceClient.java # OpenFeign → inventory-service
│   └── CustomerServiceClient.java  # OpenFeign → customer-service (cargo de crédito)
├── repository/
│   ├── SaleRepository.java
│   ├── SaleItemRepository.java
│   └── ReturnRepository.java
├── entity/
│   ├── Sale.java
│   ├── SaleItem.java
│   └── Return.java
├── dto/
│   ├── request/
│   │   ├── CreateSaleRequest.java
│   │   ├── AddSaleItemRequest.java
│   │   └── CreateReturnRequest.java
│   └── response/
│       ├── SaleResponse.java
│       ├── SaleItemResponse.java
│       └── ReturnResponse.java
└── exception/
    ├── GlobalExceptionHandler.java
    ├── SaleNotFoundException.java
    ├── SaleAlreadyCompletedException.java
    └── InsufficientStockException.java
```

### Endpoints REST

| Método | Ruta | Auth | Rol | Descripción |
|--------|------|------|-----|-------------|
| POST | `/api/v1/sales` | Sí | CAJERO, ADMIN | Inicia nueva venta (estado OPEN) |
| GET | `/api/v1/sales` | Sí | ADMIN | Lista ventas paginada con filtros |
| GET | `/api/v1/sales/{id}` | Sí | Cualquiera | Detalle de venta |
| GET | `/api/v1/sales/ticket/{ticketNumber}` | Sí | Cualquiera | Venta por número de ticket |
| POST | `/api/v1/sales/{id}/items` | Sí | CAJERO, ADMIN | Agrega ítem a venta OPEN |
| DELETE | `/api/v1/sales/{id}/items/{itemId}` | Sí | CAJERO, ADMIN | Elimina ítem de venta OPEN |
| PATCH | `/api/v1/sales/{id}/complete` | Sí | CAJERO, ADMIN | Completa venta: snapshot + descuento + decrementa stock |
| PATCH | `/api/v1/sales/{id}/cancel` | Sí | CAJERO, ADMIN | Cancela venta OPEN |
| POST | `/api/v1/sales/{id}/returns` | Sí | CAJERO, ADMIN | Registra devolución de ítem |
| GET | `/api/v1/sales/{id}/returns` | Sí | Cualquiera | Lista devoluciones de una venta |

### OpenFeign clients consumidos

#### ProductServiceClient

```java
@FeignClient(name = "product-service", url = "${services.product-service.url}")
public interface ProductServiceClient {

    @GetMapping("/api/v1/products/variants/{variantId}")
    VariantDetailResponse getVariantDetail(@PathVariable UUID variantId);

    @GetMapping("/api/v1/products/variants/{variantId}/applicable-discount")
    Optional<DiscountResponse> getApplicableDiscount(@PathVariable UUID variantId);
}
```

#### InventoryServiceClient

```java
@FeignClient(name = "inventory-service", url = "${services.inventory-service.url}")
public interface InventoryServiceClient {

    @PostMapping("/api/v1/inventory/stocks/decrement")
    void decrementStock(@RequestBody StockDecrementRequest request);

    @PostMapping("/api/v1/inventory/stocks/increment")
    void incrementStock(@RequestBody StockIncrementRequest request);

    @GetMapping("/api/v1/inventory/stocks/{variantId}")
    StockResponse getStock(@PathVariable UUID variantId);
}
```

#### CustomerServiceClient

```java
@FeignClient(name = "customer-service", url = "${services.customer-service.url}")
public interface CustomerServiceClient {

    @PostMapping("/api/v1/customers/{id}/credit-charges")
    void charge(@PathVariable("id") UUID customerId, @RequestBody CreditChargeRequest request);
}
```

### Flujos de comunicación inter-servicio

#### Flujo: Completar venta

```
sales-service (PATCH /sales/{id}/complete)
  │
  ├─► product-service (GET /variants/{variantId}) × N ítems
  │       → obtiene product_name, sku, size, color, precio efectivo
  │
  ├─► product-service (GET /variants/{variantId}/applicable-discount) × N ítems
  │       → obtiene descuento vigente
  │
  ├─► [Transacción local] persiste sale_items con snapshot + calcula totales
  │
  ├─► inventory-service (POST /stocks/decrement) × N ítems
  │       → decrementa stock; si falla → rollback local + respuesta 409
  │
  └─► [si creditAmount > 0] customer-service (POST /customers/{id}/credit-charges)
          → carga la deuda; si falla → compensa (increment de stock ya decrementado) + rollback local
```

#### Flujo: Registrar devolución

```
sales-service (POST /sales/{id}/returns)
  │
  ├─► [Transacción local] crea registro en sales.returns
  │
  └─► inventory-service (POST /stocks/increment)
          → incrementa stock; si falla → rollback del return
```

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: sales-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:5432/${DB_NAME:totalmoda}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
  jpa:
    properties:
      hibernate:
        default_schema: sales

services:
  product-service:
    url: http://product-service:8082
  inventory-service:
    url: http://inventory-service:8083
  customer-service:
    url: http://customer-service:8087

feign:
  client:
    config:
      default:
        connect-timeout: 2000
        read-timeout: 5000

resilience4j:
  circuitbreaker:
    instances:
      product-service:
        sliding-window-size: 10
        failure-rate-threshold: 50
      inventory-service:
        sliding-window-size: 10
        failure-rate-threshold: 50
      customer-service:
        sliding-window-size: 10
        failure-rate-threshold: 50
```

---

## 9. report-service

### Responsabilidad y límites

- Generación de reportes en formato Excel usando Apache POI.
- Reportes disponibles: ventas por período, top productos vendidos, stock actual.
- Consume datos de sales-service, inventory-service y product-service vía OpenFeign.
- No tiene base de datos propia — es un servicio de lectura y transformación.
- Responde con `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`.
- Solo accesible para rol ADMIN.

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.cloud</groupId>
        <artifactId>spring-cloud-starter-openfeign</artifactId>
    </dependency>
    <!-- Apache POI para Excel -->
    <dependency>
        <groupId>org.apache.poi</groupId>
        <artifactId>poi-ooxml</artifactId>
        <version>5.3.0</version>
    </dependency>
    <!-- SXSSFWorkbook para streaming -->
    <!-- incluido en poi-ooxml -->
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.report
├── config/
│   └── FeignConfig.java
├── controller/
│   └── ReportController.java       # Endpoints de descarga de Excel
├── service/
│   ├── SaleReportService.java      # Ventas por período
│   ├── TopProductsReportService.java  # Top productos
│   ├── StockReportService.java     # Stock actual
│   └── ExcelExportService.java     # Construcción del workbook con SXSSFWorkbook
├── client/
│   ├── SalesServiceClient.java
│   ├── InventoryServiceClient.java
│   └── ProductServiceClient.java
└── dto/
    ├── SaleReportRow.java
    ├── TopProductRow.java
    └── StockReportRow.java
```

### Endpoints REST

| Método | Ruta | Auth | Rol | Descripción |
|--------|------|------|-----|-------------|
| GET | `/api/v1/reports/sales` | Sí | ADMIN | Excel ventas por período (`?from=&to=`) |
| GET | `/api/v1/reports/top-products` | Sí | ADMIN | Excel top N productos más vendidos (`?limit=10&from=&to=`) |
| GET | `/api/v1/reports/stock` | Sí | ADMIN | Excel stock actual completo |

### OpenFeign clients consumidos

- `SalesServiceClient` → `GET /api/v1/sales` (con paginación desactivada o tamaño grande)
- `InventoryServiceClient` → `GET /api/v1/inventory/stocks` (todos los registros)
- `ProductServiceClient` → `GET /api/v1/products/variants` (datos de variantes para enriquecer el reporte)

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: report-service

services:
  sales-service:
    url: http://sales-service:8084
  inventory-service:
    url: http://inventory-service:8083
  product-service:
    url: http://product-service:8082

feign:
  client:
    config:
      default:
        read-timeout: 30000   # Los reportes pueden tardar más
```

---

## 10. image-service

### Responsabilidad y límites

- Sube archivos de imagen (jpeg, png, webp, ico) a un bucket AWS S3 y persiste sus metadatos en `images.images`.
- Asocia cada imagen a una entidad del sistema vía `entityType` (`PRODUCT`, `VARIANT`, `BRAND`, `USER_AVATAR`) + `entityId` (UUID), sin FK física — la integridad es responsabilidad del llamador.
- Es un servicio de dos pasos con product-service: primero se sube el archivo aquí para obtener la `url`, luego esa `url` se registra en `products.images` vía `POST /api/v1/products/{productId}/images`.
- `DELETE` es un soft delete (`active = false`); el objeto en S3 no se elimina para no romper enlaces ya usados por otros servicios.
- Límite de tamaño: 5 MB por archivo. Valida `Content-Type` contra una lista blanca.
- Lectura (`GET`) es pública; escritura requiere JWT (`ADMIN`/`CAJERO` para subir, solo `ADMIN` para eliminar).

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-core</artifactId>
    </dependency>
    <!-- AWS SDK v2 para S3 -->
    <dependency>
        <groupId>software.amazon.awssdk</groupId>
        <artifactId>s3</artifactId>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.image
├── config/
│   ├── JpaConfig.java              # search_path=images
│   ├── S3Config.java               # bean S3Client
│   └── SecurityConfig.java         # GatewayHeaderAuthFilter, permite GET sin auth
├── controller/
│   └── ImageController.java        # upload, list, get, delete
├── service/
│   ├── ImageService.java           # upload (valida tipo/tamaño), list, softDelete
│   └── S3StorageService.java       # putObject, buildPublicUrl
├── repository/
│   └── ImageRepository.java        # findByEntityTypeAndEntityIdAndActiveTrue
├── entity/
│   └── Image.java                  # @Table(schema="images", name="images")
├── dto/
│   └── response/
│       └── ImageResponse.java      # { id, url, originalFilename, storedKey, contentType, sizeBytes, entityType, entityId, uploadedBy, uploadedAt, active }
└── exception/
    ├── GlobalExceptionHandler.java
    ├── UnsupportedFileTypeException.java   # 415
    └── FileTooLargeException.java          # 413
```

### Endpoints REST

| Método | Ruta | Auth | Rol | Descripción |
|--------|------|------|-----|-------------|
| POST | `/api/v1/images/upload` | Sí | ADMIN, CAJERO | Sube archivo a S3 (multipart/form-data) y registra metadatos |
| GET | `/api/v1/images` | No | — | Lista imágenes activas por `entityType` + `entityId` |
| GET | `/api/v1/images/{id}` | No | — | Detalle de una imagen activa |
| DELETE | `/api/v1/images/{id}` | Sí | ADMIN | Soft delete (`active = false`); el objeto S3 se conserva |

### OpenFeign clients consumidos

Ninguno. image-service es un productor de datos consumido indirectamente por product-service (vía la `url` que el frontend registra manualmente en el paso 2 del flujo de imágenes).

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: image-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:5432/${DB_NAME:totalmoda}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
  jpa:
    properties:
      hibernate:
        default_schema: images
  flyway:
    schemas: images

server:
  port: ${SERVER_PORT:8086}

aws:
  access-key-id: ${AWS_ACCESS_KEY_ID}
  secret-access-key: ${AWS_SECRET_ACCESS_KEY}
  region: ${AWS_REGION:us-east-1}
  bucket-name: ${AWS_BUCKET_NAME:totalmoda-images}
```

---

## 11. customer-service

### Responsabilidad y límites

- Directorio de clientes (`customers.customers`) y ledger inmutable de crédito ("fiado") en `customers.customer_credit_movements`.
- El saldo (`current_balance`) es un campo cache derivado del ledger, actualizado transaccionalmente junto con cada movimiento — la fuente de verdad es el ledger, nunca el campo cache.
- Tipos de movimiento: `CHARGE` (cargo de una venta a crédito), `PAYMENT` (abono del cliente), `ADJUSTMENT` (corrección manual, solo ADMIN).
- `sales-service` invoca `POST /api/v1/customers/{id}/credit-charges` vía Feign dentro de la misma transacción local de `SaleService.complete()`, extendiendo la saga de cierre de venta con un tercer participante (ver architecture.md §8 y CLAUDE.md patrón 6).
- Locking pesimista (`CustomerRepository.findByIdForUpdate`, `PESSIMISTIC_WRITE`) sobre la fila `Customer` antes de cualquier operación de crédito, para evitar condiciones de carrera cuando dos cajeros cargan/cobran al mismo cliente simultáneamente — mismo patrón que `StockRepository` en inventory-service.
- `creditLimit` es opcional (nullable); si está definido, un `CHARGE` que lo supere lanza `InsufficientCreditException` (422).

### Dependencias Maven

```xml
<dependencies>
    <dependency>
        <groupId>org.springframework.cloud</groupId>
        <artifactId>spring-cloud-starter-netflix-eureka-client</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-actuator</artifactId>
    </dependency>
    <dependency>
        <groupId>org.flywaydb</groupId>
        <artifactId>flyway-core</artifactId>
    </dependency>
    <dependency>
        <groupId>org.postgresql</groupId>
        <artifactId>postgresql</artifactId>
        <scope>runtime</scope>
    </dependency>
</dependencies>
```

### Estructura de paquetes

```
com.totalmoda.customer
├── config/
│   ├── JpaConfig.java                      # search_path=customers
│   └── SecurityConfig.java                 # GatewayHeaderAuthFilter
├── filter/
│   ├── GatewayHeaderAuthFilter.java
│   └── MdcTraceFilter.java
├── controller/
│   ├── CustomerController.java             # CRUD de clientes
│   └── CustomerCreditController.java       # charge, payments, adjustments, balance, movements
├── service/
│   ├── CustomerService.java                # create, update, search, deactivate
│   └── CustomerCreditService.java          # charge/registerPayment/adjust con locking pesimista
├── repository/
│   ├── CustomerRepository.java             # findByIdForUpdate (PESSIMISTIC_WRITE), search
│   └── CustomerCreditMovementRepository.java
├── entity/
│   ├── Customer.java                       # @Table(schema="customers", name="customers")
│   ├── CustomerCreditMovement.java         # ledger inmutable, updatable=false
│   └── CreditMovementType.java             # CHARGE | PAYMENT | ADJUSTMENT
├── dto/
│   ├── request/
│   │   ├── CreateCustomerRequest.java
│   │   ├── UpdateCustomerRequest.java
│   │   ├── CreditChargeRequest.java
│   │   ├── CreditPaymentRequest.java
│   │   └── CreditAdjustmentRequest.java
│   └── response/
│       ├── CustomerResponse.java
│       ├── CreditMovementResponse.java
│       └── CustomerBalanceResponse.java
└── exception/
    ├── GlobalExceptionHandler.java
    ├── ResourceNotFoundException.java      # 404
    ├── InsufficientCreditException.java    # 422 — excede creditLimit
    └── InvalidCreditOperationException.java # 409 — cliente inactivo, pago > saldo, etc.
```

### Endpoints REST

| Método | Ruta | Auth | Rol | Descripción |
|--------|------|------|-----|-------------|
| POST | `/api/v1/customers` | Sí | ADMIN, CAJERO | Crea cliente |
| GET | `/api/v1/customers` | Sí | ADMIN, CAJERO | Busca/lista clientes activos (paginado, filtro por nombre o documento) |
| GET | `/api/v1/customers/{id}` | Sí | ADMIN, CAJERO | Detalle de cliente (incluye `currentBalance`) |
| PUT | `/api/v1/customers/{id}` | Sí | ADMIN | Edita datos del cliente / `creditLimit` |
| DELETE | `/api/v1/customers/{id}` | Sí | ADMIN | Soft delete (`active = false`) |
| POST | `/api/v1/customers/{id}/credit-charges` | Sí | ADMIN, CAJERO | Cargo de una venta a crédito (invocado por sales-service vía Feign dentro de la saga de `complete()`) |
| POST | `/api/v1/customers/{id}/payments` | Sí | ADMIN, CAJERO | Registra un abono, reduce `currentBalance` |
| POST | `/api/v1/customers/{id}/adjustments` | Sí | ADMIN | Ajuste manual del saldo (positivo o negativo) |
| GET | `/api/v1/customers/{id}/balance` | Sí | ADMIN, CAJERO | Saldo actual + crédito disponible |
| GET | `/api/v1/customers/{id}/movements` | Sí | ADMIN, CAJERO | Ledger paginado de movimientos (estado de cuenta) |

### OpenFeign clients consumidos

Ninguno. customer-service no llama a otros servicios — es consumido por `sales-service` (cargo de crédito) y, a futuro, por `report-service` (reporte de cartera / cuentas por cobrar).

### Configuración clave (application.yml)

```yaml
spring:
  application:
    name: customer-service
  datasource:
    url: jdbc:postgresql://${DB_HOST:localhost}:5432/${DB_NAME:totalmoda}
    username: ${DB_USER}
    password: ${DB_PASSWORD}
    hikari:
      connection-init-sql: SET search_path TO customers
  jpa:
    properties:
      hibernate:
        default_schema: customers
  flyway:
    schemas: customers

server:
  port: ${SERVER_PORT:8087}
```

---

## 12. Docker Compose — Definición de Servicios

```yaml
# Nombres de servicios y variables de entorno clave
# (no incluye volúmenes, redes ni versión completa — ver docker-compose.yml real)

services:

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: totalmoda
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    ports:
      - "5432:5432"

  gateway-service:
    build: ./gateway-service
    ports:
      - "8080:8080"
    environment:
      JWT_SECRET: ${JWT_SECRET}
      AUTH_SERVICE_URL: http://auth-service:8081
    depends_on:
      - auth-service

  auth-service:
    build: ./auth-service
    ports:
      - "8081:8081"
    environment:
      DB_HOST: postgres
      DB_NAME: totalmoda
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}
      JWT_EXPIRATION_MS: ${JWT_EXPIRATION_MS:-86400000}
    depends_on:
      - postgres

  product-service:
    build: ./product-service
    ports:
      - "8082:8082"
    environment:
      DB_HOST: postgres
      DB_NAME: totalmoda
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
    depends_on:
      - postgres

  inventory-service:
    build: ./inventory-service
    ports:
      - "8083:8083"
    environment:
      DB_HOST: postgres
      DB_NAME: totalmoda
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
    depends_on:
      - postgres

  sales-service:
    build: ./sales-service
    ports:
      - "8084:8084"
    environment:
      DB_HOST: postgres
      DB_NAME: totalmoda
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      PRODUCT_SERVICE_URL: http://product-service:8082
      INVENTORY_SERVICE_URL: http://inventory-service:8083
    depends_on:
      - postgres
      - product-service
      - inventory-service

  report-service:
    build: ./report-service
    ports:
      - "8085:8085"
    environment:
      SALES_SERVICE_URL: http://sales-service:8084
      INVENTORY_SERVICE_URL: http://inventory-service:8083
      PRODUCT_SERVICE_URL: http://product-service:8082
    depends_on:
      - sales-service
      - inventory-service
      - product-service

  image-service:
    build: ./image-service
    ports:
      - "8086:8086"
    environment:
      DB_HOST: postgres
      DB_NAME: totalmoda
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      AWS_ACCESS_KEY_ID: ${AWS_ACCESS_KEY_ID}
      AWS_SECRET_ACCESS_KEY: ${AWS_SECRET_ACCESS_KEY}
      AWS_REGION: ${AWS_REGION:-us-east-1}
      AWS_BUCKET_NAME: ${AWS_BUCKET_NAME:-totalmoda-images}
    depends_on:
      - postgres

  customer-service:
    build: ./customer-service
    ports:
      - "8087:8087"
    environment:
      DB_HOST: postgres
      DB_NAME: totalmoda
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
    depends_on:
      - postgres
```

---

## 13. Variables de Entorno — Referencia Completa

| Variable | Usado en | Descripción | Valor ejemplo |
|----------|----------|-------------|---------------|
| `EUREKA_HOST` | todos los servicios | Host del servidor Eureka | `eureka-server` |
| `EUREKA_HOSTNAME` | eureka-server | Hostname propio del servidor Eureka | `eureka-server` |
| `DB_HOST` | auth, product, inventory, sales, image, customer | Host de PostgreSQL | `postgres` |
| `DB_NAME` | auth, product, inventory, sales, image, customer | Nombre de la base de datos | `totalmoda` |
| `DB_USER` | auth, product, inventory, sales, image, customer | Usuario de PostgreSQL | `totalmoda_user` |
| `DB_PASSWORD` | auth, product, inventory, sales, image, customer | Contraseña de PostgreSQL | *(secreto)* |
| `JWT_SECRET` | gateway, auth | Clave HMAC-SHA256 para firmar/verificar JWT (min 32 chars) | *(secreto)* |
| `JWT_EXPIRATION_MS` | auth | Tiempo de expiración del token en milisegundos | `86400000` |
| `PRODUCT_SERVICE_URL` | sales | URL interna del product-service | `http://product-service:8082` |
| `INVENTORY_SERVICE_URL` | sales, report | URL interna del inventory-service | `http://inventory-service:8083` |
| `SALES_SERVICE_URL` | report | URL interna del sales-service | `http://sales-service:8084` |
| `CUSTOMER_SERVICE_URL` | sales, gateway | URL interna del customer-service | `http://customer-service:8087` |
| `AUTH_SERVICE_URL` | gateway | URL interna del auth-service (validación JTI) | `http://auth-service:8081` |
| `SPRING_PROFILES_ACTIVE` | todos | Perfil activo (`dev`, `prod`) | `prod` |
| `SERVER_PORT` | cada servicio | Puerto de escucha (override opcional) | `8081`–`8087` |
| `AWS_ACCESS_KEY_ID` | image-service | Credencial de acceso a S3 | *(secreto)* |
| `AWS_SECRET_ACCESS_KEY` | image-service | Credencial secreta de S3 | *(secreto)* |
| `AWS_REGION` | image-service | Región del bucket S3 | `us-east-1` |
| `AWS_BUCKET_NAME` | image-service | Nombre del bucket S3 | `totalmoda-images` |
