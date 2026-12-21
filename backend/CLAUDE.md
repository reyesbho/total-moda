# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Total Moda** is a Spring Boot 3.3.4 / Java 21 microservices e-commerce platform for clothing retail with both a public catalog and an admin POS (Point-of-Sale). The system comprises 9 independent services coordinating through a central API Gateway, with a single PostgreSQL 16 database using schema isolation per service.

## Quick Start

### Build & Run
- **Docker Compose** (local dev): `docker-compose up -d` — spins up all services + PostgreSQL + Eureka
- **Individual service** (development): `cd <service-name> && mvn spring-boot:run`
- **Environment setup**: Copy `.env.example` to `.env` and set `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`

### Tests
```bash
cd <service-name> && mvn test                       # All tests
mvn test -Dtest=SaleItemServiceTest                 # Single test class
mvn test -Dtest=SaleItemServiceTest#buildSnapshot*  # Specific method
mvn clean verify                                    # Full build + checks
```

### API Access
- **Gateway**: `http://localhost:8080`
- **Login**: `POST /api/v1/auth/login` → returns JWT
- **Auth header**: `Authorization: Bearer <token>`
- **Public catalog** (no auth): `GET /api/v1/public/products`

---

## Architecture Overview

### Service Map

| Service | Port | Responsibility | DB Schema |
|---------|------|-----------------|-----------|
| **eureka-server** | 8761 | Service registry & discovery dashboard | — |
| **gateway-service** | 8080 | Routes all traffic, validates JWT, injects identity headers | — |
| **auth-service** | 8081 | User login, token issuance, JWT revocation via JTI | `auth` |
| **product-service** | 8082 | Catalog CRUD, variants, discounts, pricing resolution | `products` |
| **inventory-service** | 8083 | Stock tracking, audit log of movements, atomic decrements | `inventory` |
| **sales-service** | 8084 | Sales lifecycle, snapshots, payment processing, returns | `sales` |
| **report-service** | 8085 | Excel export (sales, top products, stock) via Apache POI | — (reads other services) |
| **image-service** | 8086 | Uploads image files to AWS S3, stores metadata keyed by `entityType` + `entityId` | `images` |
| **customer-service** | 8087 | Customer directory + credit ("fiado") ledger and balance | `customers` |

All services register with Eureka. Service-to-service calls use direct URLs (configured via env vars), not Eureka-resolved names.

---

## Key Architectural Patterns

### 1. Schema Isolation Without Physical Foreign Keys
Each service owns its schema. Cross-service references use UUIDs without FK constraints. Referential integrity is enforced in application code. Rationale: services must be independently deployable without DB-layer coupling.

### 2. JWT Validation in Two Levels
- **Gateway** (`JwtAuthenticationFilter`): Validates JWT signature + queries auth-service (`/api/v1/auth/validate`) to verify the JTI is not revoked. Injects `X-User-Id` and `X-User-Role` headers downstream.
- **All other services** (`GatewayHeaderAuthFilter`): A `OncePerRequestFilter` that reads `X-User-Id` and `X-User-Role` headers and populates `SecurityContextHolder` via `UsernamePasswordAuthenticationToken`. This is how `@PreAuthorize` works inside services — they never re-validate the JWT.

### 3. Synchronous Inter-Service Communication (OpenFeign)
- `sales-service` → `product-service`: variant pricing, discount resolution
- `sales-service` → `inventory-service`: stock decrement, returns increment
- `sales-service` → `customer-service`: credit charge on credit ("fiado") sales
- `report-service` → `sales-service`, `inventory-service`, `product-service`: read-only aggregation
- All calls propagate `X-User-Id`, `X-User-Role`, `X-Trace-Id` headers via a Feign `RequestInterceptor`.
- sales-service also sends `X-Internal-Call: true`. Internal-only endpoints (`inventory/stocks/increment|decrement`, `customers/{id}/credit-charges|credit-reversals`) require it (`InternalCallAuthorization` in each service's `SecurityConfig`) and the gateway answers 404 for them (`GatewayConfig.INTERNAL_ONLY_PATHS`), so no user can move stock or create debt without a sale. The gateway strips `X-Internal-Call` from external requests.

### 4. Saga Pattern for Sale Completion (sales-service)
1. Fetch variant details + discounts from product-service
2. Build immutable snapshots (product_name, sku, size, color, unit_price copied at sale time)
3. Persist sale + sale_items in a `@Transactional` local transaction
4. Decrement stock via inventory-service (outside the DB transaction, but inside the `@Transactional` method — if it throws, Spring rolls back step 3)
5. If inventory decrement fails mid-way (multiple items), compensate already-decremented items via increment calls
6. If the sale is (partially) on credit — `customerId` + `creditAmount` set on the `Sale` — charge the debt via customer-service, still inside the same `@Transactional` method, after the stock decrement succeeds. If the charge fails, compensate by re-incrementing the already-decremented stock, then rethrow so Spring rolls back the local sale update. See `SaleService.complete(UUID, BigDecimal)`.

### 5. Immutable Snapshots in sale_items
`product_name`, `sku`, `size`, `color`, `unit_price` are copied at sale time and marked `updatable = false` in JPA. Ensures historical accuracy regardless of future product changes.

### 6. Discount Resolution Priority (product-service)
`DiscountResolutionService` resolves: product-specific > category > global. Resolved at sale time via Feign call; the result is stored in the snapshot.

### 7. Pessimistic Locking for Stock
`StockRepository.findByVariantIdWithLock` uses `@Lock(LockModeType.PESSIMISTIC_WRITE)` (`SELECT FOR UPDATE`) to avoid race conditions on concurrent sales of the same variant.

### 8. Ticket Number Generation
Format: `TM-YYYY-XXXXXX`. Generated via `nextval('sales.ticket_seq_<year>')` — a PostgreSQL sequence that is atomic and safe under concurrency. `TicketNumberService` runs this as a native query inside a `@Transactional` method.

### 9. Customer Credit Ledger (customer-service)
`customer_credit_movements` is an immutable ledger (`CHARGE` / `PAYMENT` / `ADJUSTMENT`) — same audit pattern as `inventory.inventory_entries`, never UPDATE/DELETE. `Customer.currentBalance` is a derived cache column updated transactionally alongside each movement insert, not the source of truth. `CustomerRepository.findByIdForUpdate` uses `@Lock(LockModeType.PESSIMISTIC_WRITE)` — same pattern as `StockRepository` — to prevent race conditions when two cashiers charge/collect from the same customer concurrently. Only `ADMIN` can register manual `ADJUSTMENT` movements or edit `creditLimit`; both `ADMIN` and `CAJERO` can charge credit sales and register payments.

---

## Technology Stack

- **Java 21** with Virtual Threads (`spring.threads.virtual.enabled: true` in all services)
- **Spring Boot 3.3.4** + Spring Cloud Gateway (reactive, for gateway-service)
- **Spring Cloud Netflix Eureka** (server + client on all services)
- **JPA/Hibernate** + **Flyway** + **PostgreSQL 16**
- **JJWT 0.12.6** (JWT library in gateway and auth-service)
- **OpenFeign** + **Resilience4j** (circuit breaker in sales-service)
- **Caffeine** cache (public catalog in product-service; swap for Redis in prod)
- **Apache POI** `SXSSFWorkbook` (streaming Excel in report-service)
- **JUnit 5** + **Mockito** + **Testcontainers** (PostgreSQL for integration tests)

---

## Critical Design Constraints

### Do
- **Records for response DTOs** — immutable, clean serialization
- **`@RequiredArgsConstructor` + `final` fields** — constructor injection, never `@Autowired` on fields
- **`@Transactional` only on service layer**; mark read-only methods as `readOnly = true`
- **`NUMERIC(12,2)` / `BigDecimal`** for all money fields — never float
- **`ProblemDetail` (RFC 9457)** for all error responses; enable with `spring.mvc.problemdetails.enabled: true`
- **`@Valid` on all request DTOs** — it's a security boundary
- **Propagate `X-User-Id`, `X-User-Role`, `X-Trace-Id`** in all Feign interceptors

### Avoid
- Physical FKs across schemas
- Serializing JPA entities directly — always convert to DTO first
- Updating snapshot fields in `sale_items` (`updatable = false` enforces this at the ORM level)
- Calling repositories directly from controllers

---

## Database

### Flyway Migration Structure
Each service has migrations in `src/main/resources/db/migration/` (flat directory). The first migration creates the schema:
```
V1__create_schema_<name>.sql    ← CREATE SCHEMA IF NOT EXISTS <name>;
V2__create_<table>.sql
...
```

Each service sets `spring.jpa.properties.hibernate.default_schema: <schema>` and `spring.flyway.schemas: <schema>` so JPA entities only need `@Table(name = "...")` without qualifying the schema (though being explicit with `@Table(schema = "...", name = "...")` is also acceptable).

### Schema Ownership
| Schema | Tables |
|--------|--------|
| `auth` | `roles`, `users`, `sessions` |
| `products` | `brands`, `categories`, `subcategories`, `products`, `variants`, `images`, `discounts` |
| `inventory` | `stocks`, `inventory_entries` |
| `sales` | `sales`, `sale_items`, `returns` |
| `images` | `images` (metadata only — binary files live in S3) |
| `customers` | `customers`, `customer_credit_movements` |

### Notable Design Decisions
- `price_override` on variants is nullable — `NULL` means use the product's `base_price`
- `inventory.inventory_entries` is an immutable audit log; never UPDATE or DELETE rows
- `auth.sessions` stores `jti` (JWT ID) to enable per-token revocation without invalidating all user sessions
- `ticket_number` in sales is a human-readable sequence separate from the UUID primary key
- `variants.barcode` is nullable and unique — supports POS barcode scanning (cashier scans a physical product, `GET /api/v1/variants/barcode/{code}` resolves the variant without needing the SKU/UUID). `GET /api/v1/barcodes/generate` generates a random EAN-13 on demand without persisting it
- `images` schema holds only metadata (URL, `storedKey`, content type, size); actual files live in an S3 bucket. Rows are soft-deleted (`active = false`) on `DELETE` — the S3 object is not removed, to avoid breaking already-referenced links
- `sales.sales.customer_id` / `credit_amount` are nullable — only set when a sale is (partially) paid on credit. `customer_id` is a cross-service reference into `customers.customers` with no physical FK
- `customers.customer_credit_movements` is an immutable audit log (same pattern as `inventory_entries`); `customers.current_balance` is a derived cache column, not the source of truth

---

## Auth Initialization

Roles `ADMIN` and `CAJERO` are seeded by Flyway (`V4__seed_roles.sql`). On startup, `auth-service` runs `DataInitializer`:
- **Empty database:** creates the initial admin with `ADMIN_EMAIL` / `ADMIN_INITIAL_PASSWORD` (min 12 chars). Without a safe password the service refuses to start. There is **no hardcoded password**.
- **Existing users:** checks active accounts against passwords that were published in this public repo (`CompromisedPasswords`). The initial admin is rotated to `ADMIN_INITIAL_PASSWORD` and its sessions revoked (refuses to start if the variable is missing); other affected accounts are logged as `SEGURIDAD` errors.
- Passwords are never logged. `@NotCompromisedPassword` rejects published passwords on user create/update, and changing a password revokes all of that user's sessions.

Never put real credentials in docs, tests or the Postman collection (it uses `{{admin_password}}`-style variables).

---

## Testing Strategy

- **Unit tests** (JUnit 5 + Mockito): Service layer logic, discount calculation, snapshot building
- **Integration tests** (Testcontainers + PostgreSQL): Repository behavior, transactions, pessimistic locking
- **Controller tests** (`@WebMvcTest` + `MockMvc`): HTTP contract, error responses, role checks

```bash
mvn test -Dgroups=integration    # Integration tests only
```

---

## Troubleshooting

### JWT Invalid / Token Expired
- Verify `JWT_SECRET` is identical in gateway-service and auth-service
- Decode token at `jwt.io` to inspect claims and expiration
- Query `auth.sessions WHERE jti = '...' AND revoked = TRUE` to check revocation

### Stock Decrement Fails Mid-Sale
- Check inventory-service connectivity and Resilience4j circuit breaker status
- Look for "Revirtiendo decrementos" log lines (compensation fired)
- If compensation also failed, look for `COMPENSACIÓN FALLIDA` ERROR log — requires manual stock correction via the inventory adjust endpoint

### Credit Charge Fails on a Credit Sale
- Check customer-service connectivity and Resilience4j circuit breaker status (`customer-service` instance)
- `SaleService.complete()` compensates by re-incrementing the stock it just decremented, then rethrows — look for "Revirtiendo decrementos de stock" in sales-service logs
- If the compensation increment also failed, look for `COMPENSACIÓN FALLIDA` — requires manual stock correction via the inventory adjust endpoint
- A 422 from this call means the customer's `creditLimit` would be exceeded (`InsufficientCreditException`) or the customer is inactive

### Stale Catalog Cache
- Caffeine TTL is 5 minutes; wait or restart product-service
- Every catalog write (products, variants, images, discounts, categories, subcategories, brands) is annotated with `@EvictPublicCatalog`, which clears all public catalog caches **after commit** (`TransactionAwareCacheManagerProxy` in `CacheConfig`). `EvictPublicCatalogTest` fails if a new `@Transactional` write method in those services forgets the annotation

### DB Lock Timeouts
- `inventory.stocks` uses pessimistic locking; check for long-running transactions
- Increase `lock_timeout` in PostgreSQL or reduce concurrent sales load

---

## Environment Variables

| Variable | Used By | Notes |
|----------|---------|-------|
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | auth, product, inventory, sales, customer, image | `DB_PASSWORD` is **required** (no default) |
| `JWT_SECRET` | gateway, auth | **Required**, min 32 bytes, HMAC-SHA256; public placeholders are rejected |
| `JWT_EXPIRATION_MS` | auth | Default `86400000` (24h) |
| `ADMIN_EMAIL` | auth | Initial admin email. Default `admin@totalmoda.com` |
| `ADMIN_INITIAL_PASSWORD` | auth | Only for first boot (empty DB) or rotating a published admin password. Remove after use |
| `EUREKA_HOST` | all services | Default `eureka-server` |
| `PRODUCT_SERVICE_URL` | sales | `http://product-service:8082` |
| `INVENTORY_SERVICE_URL` | sales, report | `http://inventory-service:8083` |
| `SALES_SERVICE_URL` | report | `http://sales-service:8084` |
| `CUSTOMER_SERVICE_URL` | sales, gateway | `http://customer-service:8087` |
| `AUTH_SERVICE_URL` | gateway | `http://auth-service:8081` |
| `SPRING_PROFILES_ACTIVE` | all | `dev` (default) or `prod` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | image-service | S3 credentials |
| `AWS_REGION` | image-service | Default `us-east-1` |
| `AWS_BUCKET_NAME` | image-service | Default `totalmoda-images` |

---

## See Also

- **architecture.md** — Full service descriptions, package structures, all REST endpoints, and Feign client signatures
- **database.md** — Complete DDL, schema diagrams, reporting queries, and design decisions
- **best-practices.md** — Detailed implementation patterns: Feign error decoders, saga compensation, discount calculation, Apache POI streaming, MDC tracing, Testcontainers setup
- **api-spec.md** — API specification reference
- **Total_Moda_API.postman_collection.json** — Postman collection for manual testing
