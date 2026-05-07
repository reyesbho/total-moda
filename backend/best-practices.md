# Total Moda — Buenas Prácticas de Implementación

## Tabla de Contenidos

1. [Buenas Prácticas Generales — Spring Boot 3 / Java 21](#generales)
2. [Seguridad: JWT en Gateway vs Servicios](#seguridad)
3. [OpenFeign: Manejo de Errores, Fallbacks y Timeouts](#openfeign)
4. [Base de Datos: JPA, search_path y Transacciones](#base-de-datos)
5. [Atomicidad de Inventario: Decremento de Stock al Vender](#atomicidad-inventario)
6. [Descuentos: Resolución y Prioridad desde sales-service](#descuentos)
7. [Snapshots en sale_items: Patrón de Implementación](#snapshots)
8. [Reportes: Apache POI Streaming para Excel](#reportes)
9. [Catálogo Público: Caché y Rutas sin Auth](#catalogo-publico)
10. [Manejo de Errores: GlobalExceptionHandler y RFC 9457](#manejo-de-errores)
11. [Validación: Bean Validation y Validadores Personalizados](#validacion)
12. [Pruebas: Estrategia por Capa](#pruebas)
13. [Logging y Observabilidad: JSON Estructurado y MDC](#logging)

---

## 1. Buenas Prácticas Generales — Spring Boot 3 / Java 21

### Usa Records para DTOs

Java 21 soporta `record` de forma estable. Úsalos para todos los DTOs de respuesta (inmutables por naturaleza). Para DTOs de entrada (request), usa clases regulares con Bean Validation.

```java
// DTO de respuesta — record inmutable
public record VariantResponse(
    UUID id,
    String sku,
    String size,
    String color,
    BigDecimal effectivePrice,
    boolean active
) {}

// DTO de entrada — clase con validaciones
public class CreateVariantRequest {
    @NotBlank
    private String size;
    @NotBlank
    private String color;
    @NotNull @Positive
    private BigDecimal priceOverride; // nullable en la entidad, pero validar si se envía
}
```

### Usa Virtual Threads (Java 21)

Habilita Virtual Threads para mejorar el throughput en llamadas bloqueantes (JDBC, OpenFeign):

```yaml
# application.yml — todos los servicios
spring:
  threads:
    virtual:
      enabled: true
```

### Nunca uses `@Autowired` en campos

Usa inyección por constructor siempre. Con `@RequiredArgsConstructor` de Lombok es automático para campos `final`.

```java
@Service
@RequiredArgsConstructor
public class SaleService {
    private final SaleRepository saleRepository;
    private final ProductServiceClient productServiceClient;
    private final InventoryServiceClient inventoryServiceClient;
}
```

### Separa la capa de persistencia de la de presentación

Nunca expongas entidades JPA directamente en los controllers. Siempre convierte a DTO antes de retornar. Esto evita serialización accidental de relaciones lazy y exponer campos internos.

### Configura Flyway por schema

Cada servicio tiene su propio directorio de migraciones:

```
src/main/resources/db/migration/
  └── V1__create_auth_schema.sql
  └── V2__create_users_table.sql
```

```yaml
spring:
  flyway:
    schemas: auth          # Solo gestiona el schema del servicio
    locations: classpath:db/migration
    baseline-on-migrate: false
```

### Usa `@ConfigurationProperties` en lugar de `@Value` dispersos

```java
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, long expirationMs) {}
```

Registra con `@EnableConfigurationProperties(JwtProperties.class)` en la clase de configuración.

---

## 2. Seguridad: JWT en Gateway vs Servicios

### Estrategia de validación en dos niveles

**Nivel 1 — Gateway (validación de firma + JTI):**
El gateway verifica la firma HMAC-SHA256 del JWT y opcionalmente consulta `/api/v1/auth/validate` en el auth-service para verificar que el JTI no esté revocado. Si el token es válido, inyecta los headers `X-User-Id` y `X-User-Role` en la petición downstream.

```java
// gateway-service: JwtAuthenticationFilter.java
@Component
public class JwtAuthenticationFilter implements GatewayFilter {

    private final JwtService jwtService;
    private final AuthServiceClient authServiceClient;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String token = extractBearerToken(exchange.getRequest());
        if (token == null) return unauthorized(exchange);

        try {
            Claims claims = jwtService.validateAndExtract(token);
            // Verifica revocación consultando auth-service
            authServiceClient.validateJti(claims.getId());

            ServerHttpRequest mutatedRequest = exchange.getRequest().mutate()
                .header("X-User-Id", claims.getSubject())
                .header("X-User-Role", claims.get("role", String.class))
                .build();

            return chain.filter(exchange.mutate().request(mutatedRequest).build());
        } catch (JwtException | RevokedTokenException e) {
            return unauthorized(exchange);
        }
    }
}
```

**Nivel 2 — Microservicios (lectura de headers, sin revalidar JWT):**
Los servicios internos confían en los headers inyectados por el gateway. No vuelven a verificar la firma del JWT. Solo leen `X-User-Id` y `X-User-Role` para control de acceso y auditoría.

```java
// Clase utilitaria compartida en cada servicio
public class RequestContext {
    public static UUID getUserId(HttpServletRequest request) {
        return UUID.fromString(request.getHeader("X-User-Id"));
    }
    public static String getUserRole(HttpServletRequest request) {
        return request.getHeader("X-User-Role");
    }
}
```

### Revocación de tokens con JTI

El campo `jti` (JWT ID) en `auth.sessions` permite revocar un token específico sin expirar todos los tokens del usuario. El flujo es:

1. Al hacer login, se genera un UUID como `jti` y se almacena en `auth.sessions` con `revoked = false`.
2. Al hacer logout, se actualiza `revoked = true` y `revoked_at = now()`.
3. El gateway consulta `/auth/validate?jti=<jti>` en cada petición (se puede cachear en memoria por 30 segundos para reducir latencia).

```java
// auth-service: SessionRepository.java
@Repository
public interface SessionRepository extends JpaRepository<Session, UUID> {
    Optional<Session> findByJtiAndRevokedFalseAndExpiresAtAfter(UUID jti, Instant now);
}
```

### Autorización por rol en los servicios

Usa un `@PreAuthorize` por método o por endpoint. Define las constantes de rol en un lugar centralizado:

```java
public final class Roles {
    public static final String ADMIN = "ADMIN";
    public static final String CAJERO = "CAJERO";
    private Roles() {}
}

// En el controller
@PreAuthorize("hasRole('ADMIN')")
@PostMapping("/categories")
public ResponseEntity<CategoryResponse> createCategory(...) { ... }
```

Para leer el rol del header en lugar de un `SecurityContext` completo:

```java
@RestController
@RequestMapping("/api/v1/products/categories")
public class CategoryController {

    @PostMapping
    public ResponseEntity<CategoryResponse> create(
            @RequestHeader("X-User-Role") String role,
            @Valid @RequestBody CreateCategoryRequest request) {

        if (!Roles.ADMIN.equals(role)) {
            throw new AccessDeniedException("Solo administradores pueden crear categorías");
        }
        // ...
    }
}
```

---

## 3. OpenFeign: Manejo de Errores, Fallbacks y Timeouts

### Propagación de headers de identidad

Todos los clientes Feign deben propagar los headers `X-User-Id` y `X-User-Role` para que los servicios downstream puedan auditar quién originó la petición.

```java
// sales-service: FeignConfig.java
@Configuration
public class FeignConfig {

    @Bean
    public RequestInterceptor internalHeaderInterceptor(HttpServletRequest request) {
        return template -> {
            // Propaga identidad del usuario original
            String userId = request.getHeader("X-User-Id");
            String userRole = request.getHeader("X-User-Role");
            if (userId != null) template.header("X-User-Id", userId);
            if (userRole != null) template.header("X-User-Role", userRole);
            // Marca como llamada interna para evitar re-validación
            template.header("X-Internal-Call", "true");
        };
    }
}
```

Para acceder al `HttpServletRequest` en un `RequestInterceptor` de Feign, usa `RequestContextHolder`:

```java
@Bean
public RequestInterceptor internalHeaderInterceptor() {
    return template -> {
        ServletRequestAttributes attrs =
            (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        if (attrs != null) {
            HttpServletRequest request = attrs.getRequest();
            Optional.ofNullable(request.getHeader("X-User-Id"))
                .ifPresent(v -> template.header("X-User-Id", v));
            Optional.ofNullable(request.getHeader("X-User-Role"))
                .ifPresent(v -> template.header("X-User-Role", v));
        }
    };
}
```

### Manejo de errores con ErrorDecoder personalizado

```java
// sales-service: FeignErrorDecoder.java
public class FeignErrorDecoder implements ErrorDecoder {

    @Override
    public Exception decode(String methodKey, Response response) {
        return switch (response.status()) {
            case 404 -> new ResourceNotFoundException("Recurso no encontrado: " + methodKey);
            case 409 -> new InsufficientStockException("Stock insuficiente al decrementar");
            case 503 -> new ServiceUnavailableException("Servicio no disponible: " + methodKey);
            default -> new Default().decode(methodKey, response);
        };
    }
}
```

Registra el decoder en la configuración del cliente:

```java
@FeignClient(
    name = "inventory-service",
    url = "${services.inventory-service.url}",
    configuration = FeignErrorDecoderConfig.class
)
public interface InventoryServiceClient { ... }
```

### Timeouts por cliente

Define timeouts específicos por cliente en `application.yml`. inventory-service requiere más cuidado porque maneja stock:

```yaml
feign:
  client:
    config:
      product-service:
        connect-timeout: 2000
        read-timeout: 5000
      inventory-service:
        connect-timeout: 1000
        read-timeout: 3000   # Debe ser rápido; si falla, la venta no se completa
      default:
        connect-timeout: 2000
        read-timeout: 5000
```

### Circuit Breaker con Resilience4j

En sales-service, envuelve las llamadas a inventory-service con un circuit breaker. Si inventory-service está caído, la venta no puede completarse:

```java
@CircuitBreaker(name = "inventory-service", fallbackMethod = "decrementStockFallback")
public void decrementStock(UUID variantId, int quantity, UUID saleId) {
    inventoryServiceClient.decrementStock(new StockDecrementRequest(variantId, quantity, saleId));
}

private void decrementStockFallback(UUID variantId, int quantity, UUID saleId, Exception ex) {
    log.error("inventory-service no disponible al decrementar stock para variante {}", variantId);
    throw new ServiceUnavailableException(
        "No se puede completar la venta: el servicio de inventario no está disponible");
}
```

---

## 4. Base de Datos: JPA, search_path y Transacciones

### Configuración de search_path por schema

Cada servicio trabaja con su propio schema PostgreSQL. Configura el `search_path` a nivel de conexión para evitar tener que cualificar todas las tablas:

```yaml
# application.yml de cada servicio
spring:
  jpa:
    properties:
      hibernate:
        default_schema: auth   # cambiar por: products, inventory, sales
  datasource:
    url: jdbc:postgresql://postgres:5432/totalmoda?currentSchema=auth
```

También funciona configurando `hibernate.default_schema`. Con esto, las entidades solo necesitan `@Table(name = "users")` sin especificar schema.

Sin embargo, para mayor claridad y evitar errores cuando Hibernate genera SQL, sé explícito en la entidad:

```java
@Entity
@Table(schema = "auth", name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;

    @Column(nullable = false)
    private boolean active = true;

    @Column(nullable = false, updatable = false)
    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;
}
```

### Diseño de entidades JPA — convenciones del proyecto

**Variantes y productos** — relación bidireccional controlada:

```java
@Entity
@Table(schema = "products", name = "variants")
public class Variant {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, unique = true)
    private String sku;

    private String size;
    private String color;

    // price_override nullable — NULL significa usar base_price del producto
    @Column(precision = 12, scale = 2)
    private BigDecimal priceOverride;

    // Precio efectivo calculado (no persistido)
    @Transient
    public BigDecimal getEffectivePrice() {
        return priceOverride != null ? priceOverride : product.getBasePrice();
    }
}
```

**Stock** — locking optimista para evitar condiciones de carrera:

```java
@Entity
@Table(schema = "inventory", name = "stocks")
public class Stock {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private UUID variantId;   // No FK física — solo UUID

    @Column(nullable = false)
    private int quantity;

    @Version
    private int version;      // Optimistic locking

    @UpdateTimestamp
    private Instant updatedAt;
}
```

### Límites de transacción

- `@Transactional` solo en la capa de servicio, nunca en controllers ni repositorios.
- Marca como `@Transactional(readOnly = true)` todos los métodos de solo lectura; mejora performance en PostgreSQL.
- Operaciones que involucran múltiples repositorios del mismo servicio deben estar en un único método `@Transactional`.

```java
@Service
@RequiredArgsConstructor
public class SaleService {

    @Transactional
    public SaleResponse completeSale(UUID saleId, String cashierId) {
        // 1. Valida estado de la venta
        // 2. Llama product-service (fuera de transacción local)
        // 3. Construye snapshots
        // 4. Persiste sale_items (dentro de transacción local)
        // 5. Llama inventory-service (fuera de transacción local)
        // Si 5 falla → lanza excepción → Spring hace rollback de 4
    }

    @Transactional(readOnly = true)
    public SaleResponse getSale(UUID saleId) { ... }
}
```

### Locking pesimista para decremento de stock

Para el decremento de stock, usa `SELECT FOR UPDATE` en lugar de locking optimista para evitar reintentos en alta concurrencia:

```java
// inventory-service: StockRepository.java
@Repository
public interface StockRepository extends JpaRepository<Stock, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Stock s WHERE s.variantId = :variantId")
    Optional<Stock> findByVariantIdWithLock(@Param("variantId") UUID variantId);
}
```

```java
// inventory-service: StockService.java
@Transactional
public void decrementStock(UUID variantId, int quantity, UUID saleId) {
    Stock stock = stockRepository.findByVariantIdWithLock(variantId)
        .orElseThrow(() -> new StockNotFoundException(variantId));

    if (stock.getQuantity() < quantity) {
        throw new InsufficientStockException(
            String.format("Stock insuficiente para variante %s: disponible=%d, solicitado=%d",
                variantId, stock.getQuantity(), quantity));
    }

    stock.setQuantity(stock.getQuantity() - quantity);
    stockRepository.save(stock);

    // Registro inmutable en inventory_entries
    inventoryEntryRepository.save(InventoryEntry.builder()
        .variantId(variantId)
        .entryType(EntryType.SALE_OUT)  // o usar RETURN para devoluciones
        .quantity(quantity)
        .quantityDelta(-quantity)
        .saleId(saleId)
        .build());
}
```

---

## 5. Atomicidad de Inventario: Decremento de Stock al Vender

### El problema

Al completar una venta, sales-service debe:
1. Persistir los `sale_items` con snapshot (transacción local en schema `sales`).
2. Decrementar el stock de cada variante (llamada HTTP a inventory-service).

Estos dos pasos no pueden estar en una única transacción ACID distribuida. Se usa el patrón **Saga síncrona** con compensación manual.

### Implementación del patrón Saga síncrona

```java
@Transactional
public SaleResponse completeSale(UUID saleId, UUID cashierId) {
    Sale sale = saleRepository.findByIdWithItems(saleId)
        .orElseThrow(() -> new SaleNotFoundException(saleId));

    if (sale.getStatus() != SaleStatus.OPEN) {
        throw new SaleAlreadyCompletedException(saleId);
    }

    // Paso 1: Enriquecer cada ítem con datos de product-service
    List<SaleItemSnapshot> snapshots = buildSnapshots(sale.getItems());

    // Paso 2: Calcular totales y descuentos
    SaleTotals totals = calculateTotals(snapshots);

    // Paso 3: Persistir sale_items + actualizar estado de venta (transacción local)
    persistCompletedSale(sale, snapshots, totals, cashierId);

    // Paso 4: Decrementar stock (llamada HTTP — fuera de transacción local)
    // Si esta llamada falla, el @Transactional hace rollback del Paso 3
    try {
        decrementStockForAllItems(snapshots, saleId);
    } catch (InsufficientStockException | ServiceUnavailableException ex) {
        // El rollback de la transacción local ocurrirá automáticamente
        // al lanzar la excepción hacia arriba
        throw ex;
    }

    return toResponse(sale);
}
```

**Importante**: `decrementStockForAllItems` debe estar fuera del `@Transactional` del método padre, o bien el método debe lanzar la excepción hacia arriba para que Spring realice el rollback. La llamada Feign a inventory-service ocurre *dentro* del método `@Transactional`, lo que garantiza que si la llamada falla con una excepción no chequeada, Spring revierte la transacción local.

### Decremento ítem a ítem con compensación parcial

Si hay múltiples ítems y el tercer ítem falla por stock insuficiente:

```java
private void decrementStockForAllItems(List<SaleItemSnapshot> snapshots, UUID saleId) {
    List<SaleItemSnapshot> decremented = new ArrayList<>();
    try {
        for (SaleItemSnapshot item : snapshots) {
            inventoryServiceClient.decrementStock(
                new StockDecrementRequest(item.variantId(), item.quantity(), saleId));
            decremented.add(item);
        }
    } catch (InsufficientStockException ex) {
        // Compensación: revertir los decrementos ya realizados
        log.warn("Revirtiendo {} decrementos de stock por fallo en variante",
            decremented.size());
        for (SaleItemSnapshot item : decremented) {
            try {
                inventoryServiceClient.incrementStock(
                    new StockIncrementRequest(item.variantId(), item.quantity(), saleId,
                        "Compensación por venta fallida " + saleId));
            } catch (Exception compensationEx) {
                // Loguear como ERROR crítico — requiere intervención manual
                log.error("COMPENSACIÓN FALLIDA para variante {} en venta {}",
                    item.variantId(), saleId, compensationEx);
            }
        }
        throw ex; // Propaga para que Spring haga rollback de la transacción local
    }
}
```

### Generación atómica de ticket_number

El formato `TM-YYYY-XXXXXX` requiere un contador por año. Usa una secuencia PostgreSQL por año:

```sql
-- Migración: crear secuencia por año (ejecutar al inicio de cada año o dinámicamente)
CREATE SEQUENCE IF NOT EXISTS sales.ticket_seq_2025 START 1;
CREATE SEQUENCE IF NOT EXISTS sales.ticket_seq_2026 START 1;
```

```java
@Service
@RequiredArgsConstructor
public class TicketNumberService {

    @PersistenceContext
    private EntityManager em;

    @Transactional
    public String generateTicketNumber() {
        int year = LocalDate.now().getYear();
        // nextval es atómico en PostgreSQL — seguro en concurrencia
        Long seq = (Long) em.createNativeQuery(
            "SELECT nextval('sales.ticket_seq_" + year + "')")
            .getSingleResult();
        return String.format("TM-%d-%06d", year, seq);
    }
}
```

Alternativa más portable: columna `SERIAL` + trigger PostgreSQL que formatea el ticket_number al insertar.

---

## 6. Descuentos: Resolución y Prioridad desde sales-service

### Reglas de prioridad

Los descuentos en `products.discounts` tienen alcance exclusivo (CHECK constraint en DB):
- Descuento de **producto específico** (product_id NOT NULL, category_id NULL)
- Descuento de **categoría** (category_id NOT NULL, product_id NULL)
- Descuento **global** (ambos NULL)

Prioridad al resolver: producto > categoría > global.

### Implementación en product-service

```java
// product-service: DiscountResolutionService.java
@Service
@RequiredArgsConstructor
public class DiscountResolutionService {

    private final DiscountRepository discountRepository;

    @Transactional(readOnly = true)
    public Optional<Discount> resolveApplicableDiscount(UUID variantId) {
        Variant variant = variantRepository.findById(variantId)
            .orElseThrow(() -> new VariantNotFoundException(variantId));

        UUID productId = variant.getProduct().getId();
        UUID categoryId = variant.getProduct().getSubcategory().getCategory().getId();

        Instant now = Instant.now();

        // 1. Descuento de producto (mayor prioridad)
        return discountRepository.findActiveByProductId(productId, now)
            .or(() -> discountRepository.findActiveByCategoryId(categoryId, now))  // 2. Por categoría
            .or(() -> discountRepository.findActiveGlobal(now));                   // 3. Global
    }
}
```

```java
// product-service: DiscountRepository.java
@Repository
public interface DiscountRepository extends JpaRepository<Discount, Long> {

    @Query("SELECT d FROM Discount d WHERE d.productId = :productId " +
           "AND d.active = true AND d.validFrom <= :now AND d.validUntil >= :now")
    Optional<Discount> findActiveByProductId(@Param("productId") UUID productId,
                                              @Param("now") Instant now);

    @Query("SELECT d FROM Discount d WHERE d.categoryId = :categoryId " +
           "AND d.active = true AND d.validFrom <= :now AND d.validUntil >= :now")
    Optional<Discount> findActiveByCategoryId(@Param("categoryId") UUID categoryId,
                                               @Param("now") Instant now);

    @Query("SELECT d FROM Discount d WHERE d.productId IS NULL AND d.categoryId IS NULL " +
           "AND d.active = true AND d.validFrom <= :now AND d.validUntil >= :now")
    Optional<Discount> findActiveGlobal(@Param("now") Instant now);
}
```

### Aplicación del descuento en sales-service

```java
// sales-service: SaleItemService.java
public BigDecimal applyDiscount(BigDecimal unitPrice, DiscountResponse discount, int quantity) {
    BigDecimal totalBeforeDiscount = unitPrice.multiply(BigDecimal.valueOf(quantity));
    BigDecimal discountAmount;

    discountAmount = switch (discount.discountType()) {
        case PERCENTAGE -> totalBeforeDiscount
            .multiply(discount.discountValue())
            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        case FIXED -> discount.discountValue()
            .min(totalBeforeDiscount); // El descuento fijo no puede superar el total
    };

    return discountAmount;
}
```

El campo `discount_amount` del `sale_item` se persiste como parte del snapshot. Si no hay descuento, se guarda `BigDecimal.ZERO`.

---

## 7. Snapshots en sale_items: Patrón de Implementación

### Por qué y qué copiar

Los `sale_items` son inmutables por diseño. Una vez guardados, representan la realidad de la venta en ese momento. Si el producto cambia de nombre, precio o SKU después, la venta histórica no debe verse afectada.

Campos que son snapshot (copiados del estado actual en el momento de vender):
- `product_name` — de `products.products.name`
- `sku` — de `products.variants.sku`
- `size` — de `products.variants.size`
- `color` — de `products.variants.color`
- `unit_price` — precio efectivo (`price_override` o `base_price`) en el momento de vender

### Implementación

```java
// sales-service: SaleItemService.java
@Service
@RequiredArgsConstructor
public class SaleItemService {

    private final ProductServiceClient productServiceClient;

    /**
     * Construye el snapshot para un sale_item a partir de los datos actuales de product-service.
     * Este método debe llamarse JUSTO ANTES de persistir el sale_item.
     * Nunca actualices estos campos después de la creación.
     */
    public SaleItem buildSnapshot(Sale sale, AddSaleItemRequest request) {
        VariantDetailResponse variant = productServiceClient.getVariantDetail(request.variantId());
        Optional<DiscountResponse> discount =
            productServiceClient.getApplicableDiscount(request.variantId());

        BigDecimal unitPrice = variant.effectivePrice();
        int quantity = request.quantity();
        BigDecimal discountAmount = discount
            .map(d -> applyDiscount(unitPrice, d, quantity))
            .orElse(BigDecimal.ZERO);

        return SaleItem.builder()
            .sale(sale)
            .variantId(variant.id())          // FK lógica
            // --- SNAPSHOT (inmutable después de aquí) ---
            .productName(variant.productName()) // Copiado en tiempo de venta
            .sku(variant.sku())
            .size(variant.size())
            .color(variant.color())
            .unitPrice(unitPrice)              // Precio efectivo al momento
            // --- Fin snapshot ---
            .quantity(quantity)
            .discountAmount(discountAmount)
            .subtotal(unitPrice.multiply(BigDecimal.valueOf(quantity)).subtract(discountAmount))
            .build();
    }
}
```

### Entidad SaleItem — campos snapshot como `updatable = false`

```java
@Entity
@Table(schema = "sales", name = "sale_items")
public class SaleItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sale_id", nullable = false)
    private Sale sale;

    @Column(nullable = false)
    private UUID variantId;

    // Campos snapshot — insertable=true, updatable=false garantiza inmutabilidad a nivel JPA
    @Column(name = "product_name", nullable = false, updatable = false)
    private String productName;

    @Column(nullable = false, updatable = false)
    private String sku;

    @Column(nullable = false, updatable = false)
    private String size;

    @Column(nullable = false, updatable = false)
    private String color;

    @Column(name = "unit_price", nullable = false, precision = 12, scale = 2, updatable = false)
    private BigDecimal unitPrice;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "discount_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal discountAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotal;
}
```

`updatable = false` en los campos de snapshot previene actualizaciones accidentales a través de JPA, reforzando la inmutabilidad a nivel de ORM.

---

## 8. Reportes: Apache POI Streaming para Excel

### Por qué usar SXSSFWorkbook

`XSSFWorkbook` carga todo el workbook en memoria. Para reportes de ventas con miles de filas, esto genera `OutOfMemoryError`. `SXSSFWorkbook` usa una ventana deslizante que solo mantiene N filas en memoria y escribe el resto a disco temporalmente.

### Implementación del servicio de exportación

```java
// report-service: ExcelExportService.java
@Service
public class ExcelExportService {

    private static final int STREAMING_WINDOW = 100; // filas en memoria simultáneamente

    /**
     * Genera un Excel de ventas por período usando streaming para evitar OOM.
     * El StreamingResponseBody permite enviar el archivo al cliente mientras se genera.
     */
    public StreamingResponseBody exportSalesReport(List<SaleReportRow> rows) {
        return outputStream -> {
            try (SXSSFWorkbook workbook = new SXSSFWorkbook(STREAMING_WINDOW)) {
                SXSSFSheet sheet = workbook.createSheet("Ventas");
                sheet.trackAllColumnsForAutoSizing();

                // Estilo de encabezado
                CellStyle headerStyle = createHeaderStyle(workbook);

                // Fila de encabezados
                Row header = sheet.createRow(0);
                String[] columns = {"Ticket", "Fecha", "Cajero", "Método Pago",
                                    "Total", "Descuento", "Final"};
                for (int i = 0; i < columns.length; i++) {
                    Cell cell = header.createCell(i);
                    cell.setCellValue(columns[i]);
                    cell.setCellStyle(headerStyle);
                }

                // Filas de datos
                int rowNum = 1;
                for (SaleReportRow row : rows) {
                    Row dataRow = sheet.createRow(rowNum++);
                    dataRow.createCell(0).setCellValue(row.ticketNumber());
                    dataRow.createCell(1).setCellValue(row.createdAt().toString());
                    dataRow.createCell(2).setCellValue(row.cashierName());
                    dataRow.createCell(3).setCellValue(row.paymentMethod());
                    dataRow.createCell(4).setCellValue(row.totalAmount().doubleValue());
                    dataRow.createCell(5).setCellValue(row.discountAmount().doubleValue());
                    dataRow.createCell(6).setCellValue(row.finalAmount().doubleValue());
                }

                workbook.write(outputStream);
                // SXSSFWorkbook.close() también elimina archivos temporales de disco
            }
        };
    }

    private CellStyle createHeaderStyle(SXSSFWorkbook workbook) {
        CellStyle style = workbook.createCellStyle();
        Font font = workbook.createFont();
        font.setBold(true);
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return style;
    }
}
```

### Controller de reportes con headers correctos

```java
// report-service: ReportController.java
@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {

    private final SaleReportService saleReportService;
    private final ExcelExportService excelExportService;

    @GetMapping(value = "/sales", produces = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    public ResponseEntity<StreamingResponseBody> exportSales(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestHeader("X-User-Role") String role) {

        List<SaleReportRow> rows = saleReportService.getSalesForPeriod(from, to);
        StreamingResponseBody body = excelExportService.exportSalesReport(rows);

        String filename = String.format("ventas_%s_%s.xlsx", from, to);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
            .body(body);
    }
}
```

### Configuración del TaskExecutor para StreamingResponseBody

```java
@Configuration
public class AsyncConfig implements WebMvcConfigurer {
    @Override
    public void configureAsyncSupport(AsyncSupportConfigurer configurer) {
        configurer.setDefaultTimeout(120_000); // 2 minutos para reportes grandes
    }
}
```

---

## 9. Catálogo Público: Caché y Rutas sin Auth

### Estrategia de caché

El catálogo público es de solo lectura y los datos cambian con baja frecuencia. Usa caché local con Caffeine en product-service. Para producción con múltiples instancias, usa Redis.

```java
// product-service: CacheConfig.java
@Configuration
@EnableCaching
public class CacheConfig {

    public static final String CATALOG_PRODUCTS = "catalog-products";
    public static final String CATALOG_CATEGORIES = "catalog-categories";

    @Bean
    @ConditionalOnProperty(name = "spring.cache.type", havingValue = "caffeine")
    public CacheManager caffeineCacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager(
            CATALOG_PRODUCTS, CATALOG_CATEGORIES);
        manager.setCaffeine(Caffeine.newBuilder()
            .expireAfterWrite(5, TimeUnit.MINUTES)
            .maximumSize(500));
        return manager;
    }
}
```

```java
// product-service: PublicCatalogService.java
@Service
@RequiredArgsConstructor
public class PublicCatalogService {

    @Cacheable(value = CacheConfig.CATALOG_PRODUCTS, key = "#pageable.pageNumber + '-' + #filter.hashCode()")
    @Transactional(readOnly = true)
    public Page<PublicProductResponse> getPublicCatalog(CatalogFilter filter, Pageable pageable) {
        // Consulta solo productos y variantes activos
        return productRepository.findAllActiveWithVariants(filter, pageable)
            .map(this::toPublicResponse);
    }

    // Invalida caché cuando Admin actualiza un producto
    @CacheEvict(value = CacheConfig.CATALOG_PRODUCTS, allEntries = true)
    public void evictProductCache() {}
}
```

Llama a `evictProductCache()` desde `ProductService.updateProduct()` y `ProductService.deactivateProduct()`.

### Rutas públicas sin JWT en el Gateway

```yaml
# gateway-service: application.yml
spring:
  cloud:
    gateway:
      routes:
        - id: product-service-public
          uri: http://product-service:8082
          predicates:
            - Path=/api/v1/public/**
          # Sin filtro JwtAuthentication
          filters:
            - RewritePath=/api/v1/public/(?<segment>.*), /api/v1/public/${segment}
```

En product-service, configura Spring Security para permitir estas rutas sin token:

```java
// product-service: SecurityConfig.java
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/public/**").permitAll()
                .requestMatchers("/actuator/health").permitAll()
                .anyRequest().authenticated()
            )
            .build();
    }
}
```

---

## 10. Manejo de Errores: GlobalExceptionHandler y RFC 9457

### Implementación de ProblemDetail (RFC 9457)

Spring Boot 3 incluye soporte nativo para `ProblemDetail`. Úsalo en todos los servicios para respuestas de error consistentes.

```java
// Clase base compartida (puede copiarse en cada servicio o extraerse a un módulo común)
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidationErrors(MethodArgumentNotValidException ex,
                                                 HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
            HttpStatus.UNPROCESSABLE_ENTITY, "Error de validación en la petición");
        problem.setTitle("Datos inválidos");
        problem.setInstance(URI.create(request.getRequestURI()));

        List<String> errors = ex.getBindingResult().getFieldErrors().stream()
            .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
            .toList();
        problem.setProperty("errors", errors);
        return problem;
    }

    @ExceptionHandler(InsufficientStockException.class)
    public ProblemDetail handleInsufficientStock(InsufficientStockException ex,
                                                  HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
            HttpStatus.CONFLICT, ex.getMessage());
        problem.setTitle("Stock insuficiente");
        problem.setInstance(URI.create(request.getRequestURI()));
        problem.setProperty("variantId", ex.getVariantId());
        problem.setProperty("requested", ex.getRequested());
        problem.setProperty("available", ex.getAvailable());
        return problem;
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(ResourceNotFoundException ex,
                                         HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
            HttpStatus.NOT_FOUND, ex.getMessage());
        problem.setTitle("Recurso no encontrado");
        problem.setInstance(URI.create(request.getRequestURI()));
        return problem;
    }

    @ExceptionHandler(SaleAlreadyCompletedException.class)
    public ProblemDetail handleSaleCompleted(SaleAlreadyCompletedException ex,
                                              HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
            HttpStatus.CONFLICT, "La venta ya fue completada o cancelada");
        problem.setTitle("Estado de venta inválido");
        problem.setInstance(URI.create(request.getRequestURI()));
        problem.setProperty("saleId", ex.getSaleId());
        problem.setProperty("currentStatus", ex.getCurrentStatus());
        return problem;
    }

    @ExceptionHandler(Exception.class)
    public ProblemDetail handleGenericError(Exception ex, HttpServletRequest request) {
        log.error("Error no manejado en {}: {}", request.getRequestURI(), ex.getMessage(), ex);
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(
            HttpStatus.INTERNAL_SERVER_ERROR, "Error interno del servidor");
        problem.setTitle("Error inesperado");
        problem.setInstance(URI.create(request.getRequestURI()));
        return problem;
    }
}
```

Habilita el soporte RFC 9457 en `application.yml`:

```yaml
spring:
  mvc:
    problemdetails:
      enabled: true
```

---

## 11. Validación: Bean Validation y Validadores Personalizados

### Validación estándar en DTOs

```java
public class CreateSaleRequest {

    @NotNull(message = "El método de pago es obligatorio")
    private PaymentMethod paymentMethod;

    @Size(max = 500, message = "Las notas no pueden superar 500 caracteres")
    private String notes;

    @NotEmpty(message = "La venta debe tener al menos un ítem")
    @Valid
    private List<AddSaleItemRequest> items;
}

public class AddSaleItemRequest {

    @NotNull(message = "El ID de variante es obligatorio")
    private UUID variantId;

    @Min(value = 1, message = "La cantidad mínima es 1")
    @Max(value = 999, message = "La cantidad máxima por ítem es 999")
    private int quantity;
}
```

### Validador personalizado para SKU único

```java
// product-service: validación de SKU único al crear variante
@Target(ElementType.FIELD)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = UniqueSKUValidator.class)
public @interface UniqueSKU {
    String message() default "El SKU ya existe en el sistema";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}

@Component
public class UniqueSKUValidator implements ConstraintValidator<UniqueSKU, String> {

    private final VariantRepository variantRepository;

    public UniqueSKUValidator(VariantRepository variantRepository) {
        this.variantRepository = variantRepository;
    }

    @Override
    public boolean isValid(String sku, ConstraintValidatorContext context) {
        if (sku == null || sku.isBlank()) return true; // Delegado a @NotBlank
        return !variantRepository.existsBySku(sku);
    }
}
```

### Validación de rango de fechas para descuentos

```java
public class CreateDiscountRequest {

    @NotNull
    private DiscountType discountType;

    @NotNull @Positive
    private BigDecimal discountValue;

    @NotNull
    private LocalDate validFrom;

    @NotNull
    private LocalDate validUntil;

    // Exactamente uno de los siguientes puede ser no-null (o ninguno para global)
    private UUID productId;
    private UUID categoryId;

    @AssertTrue(message = "validUntil debe ser posterior a validFrom")
    public boolean isValidDateRange() {
        if (validFrom == null || validUntil == null) return true;
        return validUntil.isAfter(validFrom);
    }

    @AssertTrue(message = "Un descuento solo puede aplicar a producto, categoría o ser global (no ambos)")
    public boolean isExclusiveScope() {
        return productId == null || categoryId == null; // No pueden ser ambos no-null
    }
}
```

---

## 12. Pruebas: Estrategia por Capa

### Pirámide de pruebas para Total Moda

```
        ▲  E2E (Pocos — solo flujos críticos: login, crear venta, Excel)
       ▲▲▲ Integración (@SpringBootTest + Testcontainers PostgreSQL)
     ▲▲▲▲▲ Unitarias (JUnit 5 + Mockito — servicios, validadores, reglas de negocio)
```

### Pruebas unitarias de servicios críticos

```java
// sales-service: SaleItemServiceTest.java
@ExtendWith(MockitoExtension.class)
class SaleItemServiceTest {

    @Mock
    private ProductServiceClient productServiceClient;

    @InjectMocks
    private SaleItemService saleItemService;

    @Test
    void buildSnapshot_withPercentageDiscount_calculatesCorrectly() {
        // Arrange
        UUID variantId = UUID.randomUUID();
        VariantDetailResponse variant = new VariantDetailResponse(
            variantId, "Polo Azul", "TM-001", "M", "Azul", new BigDecimal("100.00"), true);
        DiscountResponse discount = new DiscountResponse(
            1L, "Descuento verano", DiscountType.PERCENTAGE, new BigDecimal("10"));

        given(productServiceClient.getVariantDetail(variantId)).willReturn(variant);
        given(productServiceClient.getApplicableDiscount(variantId))
            .willReturn(Optional.of(discount));

        AddSaleItemRequest request = new AddSaleItemRequest(variantId, 2);

        // Act
        SaleItem item = saleItemService.buildSnapshot(new Sale(), request);

        // Assert
        assertThat(item.getProductName()).isEqualTo("Polo Azul");
        assertThat(item.getSku()).isEqualTo("TM-001");
        assertThat(item.getUnitPrice()).isEqualByComparingTo("100.00");
        assertThat(item.getDiscountAmount()).isEqualByComparingTo("20.00"); // 10% de 200
        assertThat(item.getSubtotal()).isEqualByComparingTo("180.00");
    }
}
```

### Pruebas de integración con Testcontainers

```java
// inventory-service: StockServiceIntegrationTest.java
@SpringBootTest
@Testcontainers
@Transactional
class StockServiceIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
        .withDatabaseName("totalmoda_test")
        .withUsername("test")
        .withPassword("test");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private StockService stockService;

    @Autowired
    private StockRepository stockRepository;

    @Test
    void decrementStock_withSufficientStock_updatesQuantityAndCreatesEntry() {
        // Arrange
        UUID variantId = UUID.randomUUID();
        Stock stock = stockRepository.save(Stock.builder()
            .variantId(variantId)
            .quantity(10)
            .build());

        // Act
        stockService.decrementStock(variantId, 3, UUID.randomUUID());

        // Assert
        Stock updated = stockRepository.findByVariantId(variantId).orElseThrow();
        assertThat(updated.getQuantity()).isEqualTo(7);
    }

    @Test
    void decrementStock_withInsufficientStock_throwsException() {
        UUID variantId = UUID.randomUUID();
        stockRepository.save(Stock.builder().variantId(variantId).quantity(2).build());

        assertThatThrownBy(() -> stockService.decrementStock(variantId, 5, UUID.randomUUID()))
            .isInstanceOf(InsufficientStockException.class)
            .hasMessageContaining(variantId.toString());
    }
}
```

### Pruebas de controllers con MockMvc

```java
@WebMvcTest(SaleController.class)
class SaleControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SaleService saleService;

    @Test
    void completeSale_withValidId_returns200() throws Exception {
        UUID saleId = UUID.randomUUID();
        SaleResponse response = buildMockSaleResponse(saleId);
        given(saleService.completeSale(eq(saleId), any())).willReturn(response);

        mockMvc.perform(patch("/api/v1/sales/{id}/complete", saleId)
                .header("X-User-Id", UUID.randomUUID().toString())
                .header("X-User-Role", "CAJERO"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.ticketNumber").value(response.ticketNumber()));
    }
}
```

---

## 13. Logging y Observabilidad: JSON Estructurado y MDC

### Logging JSON con Logback

Configura `logback-spring.xml` en cada servicio para emitir JSON en producción:

```xml
<!-- src/main/resources/logback-spring.xml -->
<configuration>
    <springProfile name="prod">
        <appender name="JSON_CONSOLE" class="ch.qos.logback.core.ConsoleAppender">
            <encoder class="net.logstash.logback.encoder.LogstashEncoder">
                <customFields>{"service":"${spring.application.name}"}</customFields>
            </encoder>
        </appender>
        <root level="INFO">
            <appender-ref ref="JSON_CONSOLE"/>
        </root>
    </springProfile>

    <springProfile name="dev">
        <appender name="CONSOLE" class="ch.qos.logback.core.ConsoleAppender">
            <encoder>
                <pattern>%d{HH:mm:ss} [%thread] %-5level %logger{36} - %msg%n</pattern>
            </encoder>
        </appender>
        <root level="DEBUG">
            <appender-ref ref="CONSOLE"/>
        </root>
    </springProfile>
</configuration>
```

Dependencia para Logstash encoder:

```xml
<dependency>
    <groupId>net.logstash.logback</groupId>
    <artifactId>logstash-logback-encoder</artifactId>
    <version>7.4</version>
</dependency>
```

### Correlación de trazas con MDC

Usa un `Filter` o `HandlerInterceptor` en cada servicio para propagar un `traceId` desde el header al MDC de Logback:

```java
// Compartido en todos los servicios
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class MdcTraceFilter implements Filter {

    public static final String TRACE_ID_HEADER = "X-Trace-Id";
    public static final String MDC_TRACE_KEY = "traceId";
    public static final String MDC_USER_KEY = "userId";

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) req;

        String traceId = Optional.ofNullable(request.getHeader(TRACE_ID_HEADER))
            .orElse(UUID.randomUUID().toString().substring(0, 8));

        String userId = request.getHeader("X-User-Id");

        MDC.put(MDC_TRACE_KEY, traceId);
        if (userId != null) MDC.put(MDC_USER_KEY, userId);

        try {
            // Propaga el traceId en la respuesta para que el cliente lo vea
            ((HttpServletResponse) res).setHeader(TRACE_ID_HEADER, traceId);
            chain.doFilter(req, res);
        } finally {
            MDC.clear();
        }
    }
}
```

El `traceId` se genera en el gateway y se propaga via header `X-Trace-Id` a todos los servicios downstream. Esto permite correlacionar los logs de una petición a través de múltiples servicios filtrando por el mismo `traceId`.

### Propagación del traceId en OpenFeign

```java
// Agrega X-Trace-Id al interceptor de Feign en sales-service y report-service
@Bean
public RequestInterceptor traceIdFeignInterceptor() {
    return template -> {
        String traceId = MDC.get(MdcTraceFilter.MDC_TRACE_KEY);
        if (traceId != null) {
            template.header(MdcTraceFilter.TRACE_ID_HEADER, traceId);
        }
    };
}
```

### Log de auditoría para operaciones críticas

Registra eventos de negocio críticos con nivel `INFO` e información estructurada:

```java
// En SaleService al completar una venta
log.info("Venta completada: ticket={}, cashier={}, items={}, total={}",
    sale.getTicketNumber(),
    cashierId,
    sale.getItems().size(),
    sale.getFinalAmount());

// En StockService al decrementar stock
log.info("Stock decrementado: variantId={}, cantidad={}, saleId={}, stockRestante={}",
    variantId, quantity, saleId, stock.getQuantity());

// En AuthService al hacer login
log.info("Login exitoso: userId={}, role={}, jti={}",
    user.getId(), user.getRole().getName(), jti);

// En AuthService al revocar token
log.info("Token revocado: userId={}, jti={}",
    session.getUserId(), session.getJti());
```

Nunca loguees contraseñas, tokens JWT completos ni datos sensibles de pago.
