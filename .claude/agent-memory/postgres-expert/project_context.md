---
name: Total Moda Project Context
description: Architecture, stack, and business rules for the Total Moda clothing store management system
type: project
---

Stack: Spring Boot 3 + Java 21 microservices, Spring Cloud Gateway, Spring Security + JWT, PostgreSQL (single instance), React + Vite frontend, Apache POI for Excel reports, OpenFeign for internal REST communication.

Single PostgreSQL instance with one schema per microservice:
- `auth` — users, roles, sessions
- `products` — categories, subcategories, products, variants
- `inventory` — stock, inventory entries
- `sales` — sales tickets, returns, discounts

Business rules:
- Only two roles: Admin and Cajero
- Payment methods: cash (efectivo) or bank transfer (transferencia bancaria)
- Simple sales tickets — no fiscal requirements
- Returns adjust stock
- Discounts can apply to: specific product, category, or global — with validity dates
- Product hierarchy: Category → Subcategory → Product → Variant (Size + Color), each variant has its own SKU and stock
- Catalog is read-only online (no online orders)
- No supplier module — only inventory entries
- Reports: top-selling products, sales by date range, current stock by variant — exportable to Excel

**Why:** This is a physical clothing store (tienda de ropa física) with a public online catalog, managed through an admin/cashier panel.
**How to apply:** Always design for single-instance multi-schema topology. Cross-schema FKs are intentionally avoided — services resolve references via API calls (OpenFeign).
