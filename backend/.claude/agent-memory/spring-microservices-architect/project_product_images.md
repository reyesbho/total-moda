---
name: product-service image loading strategy
description: How product images are loaded in list vs detail endpoints in product-service — @BatchSize vs JOIN FETCH decision
type: project
---

Images in product-service are loaded via two distinct strategies to avoid N+1 and the HHH90003004 Hibernate warning.

**List endpoints** (`GET /products`, `GET /public/products`): `@BatchSize(size = 30)` on `Product.images` collection. When `ProductSummaryResponse.from()` accesses `p.getImages()`, Hibernate batches the `SELECT` for all products on the page in a single `IN (...)` query. No `JOIN FETCH` on paginaed queries with collections.

**Detail endpoints** (`GET /products/{id}`, `GET /public/products/{id}`): `ProductRepository.findByIdWithDetails` uses a single JPQL query with `LEFT JOIN FETCH p.variants LEFT JOIN FETCH p.images`. Safe because it fetches a single row — no pagination cardinality issue.

`ProductSummaryResponse` exposes both `primaryImageUrl` (String, nullable) and `images` (full list, ordered by `displayOrder`). Primary URL resolves to the image with `is_primary = true`, falling back to the first by `displayOrder`, or `null` if no images exist.

**Why:** `JOIN FETCH` on a `@OneToMany` with `Pageable` causes Hibernate to load all rows then paginate in memory, which breaks on large datasets and produces HHH90003004.

**How to apply:** Never add `JOIN FETCH` of a collection (`variants`, `images`) to any query that returns a `Page<>`. Use `@BatchSize` on the entity side instead.
