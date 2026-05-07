---
name: product-service variant search endpoint
description: GET /api/v1/products/variants/search — design decisions and gotchas for the variant search feature
type: project
---

`GET /api/v1/products/variants/search?productName=<texto>` implementado en product-service (port 8082).

**Why:** Permite a clientes y admin buscar variantes disponibles por nombre de producto parcial, accesible para cualquier usuario autenticado.

**How to apply:** Al trabajar en endpoints similares de búsqueda paginada, aplicar los mismos patrones de este endpoint.

Decisiones de diseño:

- Se creó `VariantSearchResponse` (record separado) en lugar de reusar `VariantDetailResponse` porque el response de búsqueda incluye `basePrice` que el response interno no expone.
- La query usa `JOIN FETCH` explícito con JPQL en lugar de `@EntityGraph` porque `@EntityGraph` no es compatible con paginación cuando hay colecciones en el grafo de la entidad raíz — Hibernate lanza `HibernateException: firstResult/maxResults specified with collection fetch`.
- `LOWER(p.name) LIKE LOWER(CONCAT('%', :productName, '%'))` en lugar de `ILIKE` para mantener compatibilidad JPQL estándar (aunque PostgreSQL soporta ILIKE natively, JPQL no lo hace).
- `@Validated` en `VariantController` (nivel clase) es requisito para que `@NotBlank` sobre `@RequestParam` dispare `ConstraintViolationException`; sin él, la anotación es ignorada.
- `GlobalExceptionHandler` extendido con handler de `ConstraintViolationException` que extrae el nombre corto del parámetro desde `cv.getPropertyPath()` (path viene como `methodName.paramName`).
- `productName.trim()` en el service para que espacios en blanco al inicio/fin no afecten la búsqueda — `@NotBlank` ya garantiza que no sea solo espacios, pero trim mejora la UX.
- `@PageableDefault(size = 20, sort = "sku")` como default razonable para el dominio.
