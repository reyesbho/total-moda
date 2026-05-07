---
name: Total Moda architecture overview
description: Service map, stack, and cross-cutting patterns for the Total Moda microservices project
type: project
---

Total Moda is a Spring Boot 3.3.4 / Java 21 e-commerce platform with 8 microservices (as of 2026-04-29).

| Service | Port | Schema |
|---------|------|--------|
| eureka-server | 8761 | — |
| gateway-service | 8080 | — |
| auth-service | 8081 | auth |
| product-service | 8082 | products |
| inventory-service | 8083 | inventory |
| sales-service | 8084 | sales |
| report-service | 8085 | — |
| image-service | 8086 | images |

**Why:** Single PostgreSQL 16 with schema isolation; no physical FKs across schemas.

**How to apply:**
- Package roots follow `com.totalmoda.<service-short-name>` (e.g., `com.totalmoda.image`, `com.totalmoda.product`, `com.totalmoda.sales`).
- All services: virtual threads enabled, Eureka client, GatewayHeaderAuthFilter, MdcTraceFilter, ProblemDetail errors.
- Cross-service calls use direct env-var URLs, not Eureka resolution.
- JWT validation only in gateway; downstream services read X-User-Id / X-User-Role headers.
- Records for response DTOs; regular classes with Bean Validation for request DTOs.
- @Transactional only on service layer; readOnly = true on read methods.
