---
name: Total Moda Schema Design Decisions
description: Non-obvious DDL decisions made during the initial schema design for Total Moda
type: project
---

Key decisions recorded from the initial schema design (2026-04-17):

- **NUMERIC(12,2) for all money fields** — avoids floating-point rounding errors (prices, totals, discount amounts). Never use FLOAT/DOUBLE for currency.
- **SKU lives on the variant, not the product** — each variant (size + color combination) has its own unique SKU. Products have a base price; variants can override it with `price_override`.
- **No cross-schema foreign keys** — microservices reference IDs across schemas but enforce referential integrity at the application layer (OpenFeign), not at the DB level. This preserves service independence.
- **`inventory.stock` is a dedicated table** — stock is not a column on the variant. A separate `inventory.stocks` table with `variant_id` (UUID, no FK) allows the inventory service to own stock data independently.
- **Discount model is a single `discounts` table** — three mutually exclusive nullable FK columns: `product_id`, `category_id`, null (global). A CHECK constraint enforces that at most one is set.
- **`sales.sale_items` stores `unit_price` and `discount_amount` as snapshot columns** — prices can change over time; the ticket must record the price at the moment of sale.
- **`sales.returns` adjusts stock via application logic** — a return row links back to `sale_item_id`; the inventory service is notified to increment stock. No DB trigger used (microservice boundary).
- **`auth.sessions` stores JWT jti (JWT ID)** — allows token revocation by blacklisting the jti without invalidating all tokens for a user.
- **`products.images` is a separate table** — a product can have multiple images with an `order` column for display priority. Avoids ARRAY type for better queryability.
- **Indexes on `variant_id` in inventory and sales** — these are the most frequent join/lookup columns across service boundaries.

**Why:** Decisions were made to support a microservices architecture where each service owns its data and communicates via REST, while keeping the DB simple for a small team.
**How to apply:** Follow these patterns consistently. If asked to add a feature, check these decisions first before proposing a design that contradicts them.
