# Total Moda — Esquema de Base de Datos PostgreSQL

## Diagrama de Relaciones (ASCII)

```
╔══════════════════════════════════════════════════════════════════════════════════╗
║  SCHEMA: auth                                                                    ║
║                                                                                  ║
║  ┌─────────────┐        ┌──────────────┐        ┌───────────────┐               ║
║  │    roles    │        │    users     │        │   sessions    │               ║
║  │─────────────│        │──────────────│        │───────────────│               ║
║  │ id (PK)     │◄───────│ role_id (FK) │◄───────│ user_id (FK)  │               ║
║  │ name        │        │ email        │        │ jti           │               ║
║  │ description │        │ password     │        │ expires_at    │               ║
║  └─────────────┘        │ full_name    │        │ revoked       │               ║
║                         │ active       │        └───────────────┘               ║
║                         └──────────────┘                                        ║
╚══════════════════════════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════════════════════════╗
║  SCHEMA: products                                                                ║
║                                                                                  ║
║  ┌──────────────┐    ┌───────────────┐    ┌─────────────┐                       ║
║  │  categories  │◄───│ subcategories │◄───│  products   │                       ║
║  │──────────────│    │───────────────│    │─────────────│                       ║
║  │ id (PK)      │    │ id (PK)       │    │ id (PK)     │                       ║
║  │ name         │    │ category_id   │    │ subcat_id   │                       ║
║  │ description  │    │ name          │    │ brand_id    │──────┐                 ║
║  └──────────────┘    └───────────────┘    │ name        │      │                 ║
║                                           │ base_price  │      │                 ║
║  ┌──────────────┐    ┌───────────────┐    │ active      │      │ ┌────────────┐  ║
║  │   variants   │    │    images     │    └─────────────┘      └►│   brands   │  ║
║  │──────────────│    │───────────────│           ▲              │────────────│  ║
║  │ id (PK)      │    │ id (PK)       │           │              │ id (PK)    │  ║
║  │ product_id   │◄───│ product_id    │    ┌──────┴──────┐       │ name       │  ║
║  │ size         │    │ url           │    │  discounts  │       └────────────┘  ║
║  │ color        │    │ order         │    │─────────────│                       ║
║  │ sku (UNIQUE) │    └───────────────┘    │ product_id? │──►(products.id)       ║
║  │ barcode(UQ)? │                         │ category_id?│──►(categories.id)     ║
║  │ price_ovrd   │                         │ subcat_id?  │──►(subcategories.id)  ║
║  └──────────────┘                         │ type(CHECK) │                       ║
║         │                                 │ amount/pct  │                       ║
║         │ (variant_id cruzado por app)    │ valid dates │                       ║
║         ▼                                 └─────────────┘                       ║
╚══════════════════════════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════════════════════════╗
║  SCHEMA: images                                                                  ║
║                                                                                  ║
║  ┌───────────────────────────┐                                                  ║
║  │          images           │                                                  ║
║  │───────────────────────────│                                                  ║
║  │ id (PK)                   │                                                  ║
║  │ entity_type (CHECK)       │  PRODUCT | VARIANT | BRAND | USER_AVATAR         ║
║  │ entity_id (UUID)          │──► (sin FK física — resuelto por el llamador)    ║
║  │ url                       │                                                  ║
║  │ stored_key                │  ruta del objeto en S3                          ║
║  │ content_type, size_bytes  │                                                  ║
║  │ uploaded_by (user_id)     │                                                  ║
║  │ active (soft delete)      │  false = ocultado, objeto S3 se conserva        ║
║  └───────────────────────────┘                                                  ║
╚══════════════════════════════════════════════════════════════════════════════════╝
         │
         │ (UUID, sin FK física — resuelto por inventory service)
         ▼
╔══════════════════════════════════════════════════════════════════════════════════╗
║  SCHEMA: inventory                                                               ║
║                                                                                  ║
║  ┌─────────────────┐         ┌──────────────────────┐                           ║
║  │     stocks      │         │  inventory_entries   │                           ║
║  │─────────────────│         │──────────────────────│                           ║
║  │ id (PK)         │         │ id (PK)              │                           ║
║  │ variant_id(UQ)  │         │ variant_id           │                           ║
║  │ quantity        │         │ quantity             │                           ║
║  │ updated_at      │         │ type (IN/ADJ/RET)    │                           ║
║  └─────────────────┘         │ notes                │                           ║
║                               │ created_by (user_id) │                           ║
║                               └──────────────────────┘                          ║
╚══════════════════════════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════════════════════════╗
║  SCHEMA: sales                                                                   ║
║                                                                                  ║
║  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐                       ║
║  │    sales     │◄───│  sale_items  │◄───│   returns    │                       ║
║  │──────────────│    │──────────────│    │──────────────│                       ║
║  │ id (PK)      │    │ id (PK)      │    │ id (PK)      │                       ║
║  │ ticket_num   │    │ sale_id      │    │ sale_item_id │                       ║
║  │ cashier_id   │    │ variant_id   │    │ quantity     │                       ║
║  │ payment_meth │    │ quantity     │    │ reason       │                       ║
║  │ total_amount │    │ unit_price   │    │ refund_amt   │                       ║
║  │ discount_amt │    │ discount_amt │    │ created_by   │                       ║
║  │ final_amount │    │ subtotal     │    └──────────────┘                       ║
║  │ status       │    └──────────────┘                                           ║
║  └──────────────┘                                                               ║
╚══════════════════════════════════════════════════════════════════════════════════╝
         │
         │ (customer_id, sale_id — UUID, sin FK física — resuelto por customer-service)
         ▼
╔══════════════════════════════════════════════════════════════════════════════════╗
║  SCHEMA: customers                                                               ║
║                                                                                  ║
║  ┌────────────────────┐        ┌────────────────────────────┐                   ║
║  │      customers      │◄──────│  customer_credit_movements  │                   ║
║  │──────────────────────│       │──────────────────────────────│                 ║
║  │ id (PK)               │      │ id (PK)                      │                 ║
║  │ full_name             │      │ customer_id                  │                 ║
║  │ document_id (UQ)?     │      │ movement_type (CHECK)         │  CHARGE|PAYMENT|ADJUSTMENT
║  │ credit_limit?         │      │ amount                        │                 ║
║  │ current_balance       │      │ sale_id?                      │──►(sales.sales.id, sin FK)
║  │ active (soft delete)  │      │ created_by (user_id)          │                 ║
║  └───────────────────────┘      └───────────────────────────────┘                ║
║  current_balance = cache derivado del ledger, nunca la fuente de verdad          ║
╚══════════════════════════════════════════════════════════════════════════════════╝
```

---

## DDL Completo

### Schema: `auth`

```sql
-- ============================================================
-- SCHEMA: auth
-- Responsabilidad: usuarios, roles y sesiones JWT
-- ============================================================

CREATE SCHEMA IF NOT EXISTS auth;

-- ------------------------------------------------------------
-- Tabla: auth.roles
-- Valores esperados: 'ADMIN', 'CAJERO'
-- ------------------------------------------------------------
CREATE TABLE auth.roles (
    id          SMALLINT        PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name        VARCHAR(50)     NOT NULL,
    description VARCHAR(255),

    CONSTRAINT uq_roles_name UNIQUE (name),
    CONSTRAINT ck_roles_name CHECK (name IN ('ADMIN', 'CAJERO'))
);

-- ------------------------------------------------------------
-- Tabla: auth.users
-- ------------------------------------------------------------
CREATE TABLE auth.users (
    id           UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id      SMALLINT        NOT NULL,
    email        VARCHAR(150)    NOT NULL,
    password     VARCHAR(255)    NOT NULL,   -- bcrypt hash
    full_name    VARCHAR(150)    NOT NULL,
    active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT fk_users_role    FOREIGN KEY (role_id) REFERENCES auth.roles (id),
    CONSTRAINT uq_users_email   UNIQUE (email),
    CONSTRAINT ck_users_email   CHECK (email = lower(email))
);

CREATE INDEX idx_users_email  ON auth.users (email);
CREATE INDEX idx_users_role   ON auth.users (role_id);

-- ------------------------------------------------------------
-- Tabla: auth.sessions
-- Almacena el JTI (JWT ID) para soportar revocación de tokens
-- sin invalidar todos los tokens del usuario
-- ------------------------------------------------------------
CREATE TABLE auth.sessions (
    id          UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID            NOT NULL,
    jti         UUID            NOT NULL,   -- JWT ID claim
    issued_at   TIMESTAMPTZ     NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ     NOT NULL,
    revoked     BOOLEAN         NOT NULL DEFAULT FALSE,
    revoked_at  TIMESTAMPTZ,

    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES auth.users (id) ON DELETE CASCADE,
    CONSTRAINT uq_sessions_jti  UNIQUE (jti),
    CONSTRAINT ck_sessions_revoked CHECK (
        (revoked = FALSE AND revoked_at IS NULL) OR
        (revoked = TRUE  AND revoked_at IS NOT NULL)
    )
);

CREATE INDEX idx_sessions_user_id   ON auth.sessions (user_id);
CREATE INDEX idx_sessions_jti       ON auth.sessions (jti);
-- Índice parcial: solo sesiones activas (las más consultadas)
CREATE INDEX idx_sessions_active    ON auth.sessions (jti) WHERE revoked = FALSE;
```

---

### Schema: `products`

```sql
-- ============================================================
-- SCHEMA: products
-- Responsabilidad: catálogo, variantes, imágenes, descuentos
-- ============================================================

CREATE SCHEMA IF NOT EXISTS products;

-- ------------------------------------------------------------
-- Tabla: products.brands
-- Marca es opcional en producto — se normaliza para evitar
-- valores libres inconsistentes (ej: "Nike" vs "NIKE")
-- ------------------------------------------------------------
CREATE TABLE products.brands (
    id          INT             PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name        VARCHAR(100)    NOT NULL,
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT uq_brands_name UNIQUE (name)
);

-- ------------------------------------------------------------
-- Tabla: products.categories
-- ------------------------------------------------------------
CREATE TABLE products.categories (
    id          INT             PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name        VARCHAR(100)    NOT NULL,
    description VARCHAR(500),
    active      BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT uq_categories_name UNIQUE (name)
);

-- ------------------------------------------------------------
-- Tabla: products.subcategories
-- ------------------------------------------------------------
CREATE TABLE products.subcategories (
    id          INT             PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    category_id INT             NOT NULL,
    name        VARCHAR(100)    NOT NULL,
    description VARCHAR(500),
    active      BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT fk_subcategories_category FOREIGN KEY (category_id)
        REFERENCES products.categories (id) ON DELETE RESTRICT,
    -- El nombre de subcategoría debe ser único dentro de la categoría padre
    CONSTRAINT uq_subcategories_name_category UNIQUE (category_id, name)
);

CREATE INDEX idx_subcategories_category ON products.subcategories (category_id);

-- ------------------------------------------------------------
-- Tabla: products.products
-- precio base en NUMERIC(12,2): evita errores de redondeo
-- de punto flotante al operar con dinero
-- ------------------------------------------------------------
CREATE TABLE products.products (
    id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    subcategory_id   INT          NOT NULL,
    brand_id         INT,                     -- nullable: marca es opcional
    name             VARCHAR(200) NOT NULL,
    description      TEXT,
    base_price       NUMERIC(12,2) NOT NULL,
    active           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    created_by       UUID         NOT NULL,   -- auth.users.id (sin FK física)

    CONSTRAINT fk_products_subcategory FOREIGN KEY (subcategory_id)
        REFERENCES products.subcategories (id) ON DELETE RESTRICT,
    CONSTRAINT fk_products_brand FOREIGN KEY (brand_id)
        REFERENCES products.brands (id) ON DELETE SET NULL,
    CONSTRAINT ck_products_base_price CHECK (base_price > 0)
);

CREATE INDEX idx_products_subcategory ON products.products (subcategory_id);
CREATE INDEX idx_products_brand       ON products.products (brand_id);
CREATE INDEX idx_products_active      ON products.products (active) WHERE active = TRUE;

-- ------------------------------------------------------------
-- Tabla: products.variants
-- Cada combinación Talla+Color es una variante independiente.
-- price_override: NULL significa que usa el base_price del producto.
-- SKU es único globalmente — identifica inequívocamente la variante.
-- ------------------------------------------------------------
CREATE TABLE products.variants (
    id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id     UUID          NOT NULL,
    size           VARCHAR(20)   NOT NULL,    -- ej: 'XS','S','M','L','XL','XXL','28','30'
    color          VARCHAR(50)   NOT NULL,    -- ej: 'Negro', 'Azul Rey'
    sku            VARCHAR(100)  NOT NULL,
    price_override NUMERIC(12,2),            -- NULL = usa base_price del producto
    active         BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT fk_variants_product FOREIGN KEY (product_id)
        REFERENCES products.products (id) ON DELETE CASCADE,
    CONSTRAINT uq_variants_sku     UNIQUE (sku),
    -- Una combinación talla+color no puede repetirse en el mismo producto
    CONSTRAINT uq_variants_product_size_color UNIQUE (product_id, size, color),
    CONSTRAINT ck_variants_price_override CHECK (price_override IS NULL OR price_override > 0)
);

CREATE INDEX idx_variants_product ON products.variants (product_id);
CREATE INDEX idx_variants_sku     ON products.variants (sku);

-- ------------------------------------------------------------
-- V8: código de barras físico para escaneo en el POS.
-- Nullable (variantes existentes no tienen código asignado) y único.
-- Índice parcial (solo filas no nulas) para no penalizar el caso común.
-- ------------------------------------------------------------
ALTER TABLE products.variants
    ADD COLUMN barcode VARCHAR(50) NULL,
    ADD CONSTRAINT uq_variants_barcode UNIQUE (barcode);

CREATE INDEX idx_variants_barcode ON products.variants (barcode)
    WHERE barcode IS NOT NULL;

-- ------------------------------------------------------------
-- Tabla: products.images
-- Se normaliza en tabla separada para soportar múltiples
-- imágenes por producto con orden de visualización definido.
-- ------------------------------------------------------------
CREATE TABLE products.images (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id  UUID         NOT NULL,
    url         VARCHAR(500) NOT NULL,
    alt_text    VARCHAR(200),
    sort_order  SMALLINT     NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),

    CONSTRAINT fk_images_product FOREIGN KEY (product_id)
        REFERENCES products.products (id) ON DELETE CASCADE
);

CREATE INDEX idx_images_product ON products.images (product_id, sort_order);

-- ------------------------------------------------------------
-- Tabla: products.discounts
-- Tres tipos mutuamente excluyentes:
--   - product_id  NOT NULL → descuento por producto específico
--   - category_id NOT NULL → descuento por categoría
--   - ambos NULL           → descuento global
-- El CHECK garantiza que solo uno esté activo a la vez.
-- discount_type: PERCENTAGE (ej: 10.00 = 10%) | FIXED (monto fijo)
-- ------------------------------------------------------------
CREATE TABLE products.discounts (
    id             UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    name           VARCHAR(150)    NOT NULL,
    description    VARCHAR(500),
    discount_type  VARCHAR(10)     NOT NULL,
    discount_value NUMERIC(10,2)   NOT NULL,
    product_id     UUID,           -- NULL si aplica a categoría o global
    category_id    INT,            -- NULL si aplica a producto o global
    valid_from     TIMESTAMPTZ     NOT NULL,
    valid_until    TIMESTAMPTZ     NOT NULL,
    active         BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ     NOT NULL DEFAULT now(),
    created_by     UUID            NOT NULL,   -- auth.users.id

    CONSTRAINT fk_discounts_product  FOREIGN KEY (product_id)
        REFERENCES products.products (id) ON DELETE CASCADE,
    CONSTRAINT fk_discounts_category FOREIGN KEY (category_id)
        REFERENCES products.categories (id) ON DELETE CASCADE,
    CONSTRAINT ck_discounts_type CHECK (
        discount_type IN ('PERCENTAGE', 'FIXED')
    ),
    CONSTRAINT ck_discounts_value CHECK (
        discount_value > 0
    ),
    CONSTRAINT ck_discounts_percentage_max CHECK (
        discount_type != 'PERCENTAGE' OR discount_value <= 100
    ),
    -- Solo un scope activo a la vez
    CONSTRAINT ck_discounts_scope CHECK (
        (product_id IS NOT NULL AND category_id IS NULL) OR  -- producto
        (product_id IS NULL AND category_id IS NOT NULL) OR  -- categoría
        (product_id IS NULL AND category_id IS NULL)          -- global
    ),
    CONSTRAINT ck_discounts_dates CHECK (valid_until > valid_from)
);

CREATE INDEX idx_discounts_product   ON products.discounts (product_id)
    WHERE product_id IS NOT NULL;
CREATE INDEX idx_discounts_category  ON products.discounts (category_id)
    WHERE category_id IS NOT NULL;
CREATE INDEX idx_discounts_validity  ON products.discounts (valid_from, valid_until)
    WHERE active = TRUE;
```

---

### Schema: `images`

```sql
-- ============================================================
-- SCHEMA: images
-- Responsabilidad: metadatos de archivos subidos a AWS S3.
-- entity_id referencia products.products / variants / brands o
-- auth.users, pero sin FK física — cada llamador es responsable
-- de la integridad (misma convención que el resto del sistema).
-- ============================================================
CREATE SCHEMA IF NOT EXISTS images;

CREATE TABLE images.images (
    id                UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    url               VARCHAR(1000) NOT NULL,          -- URL pública del objeto en S3
    original_filename VARCHAR(500)  NOT NULL,
    stored_key        VARCHAR(1000) NOT NULL UNIQUE,   -- ruta del objeto dentro del bucket
    content_type      VARCHAR(100)  NOT NULL,          -- image/jpeg | image/png | image/webp | image/x-icon
    size_bytes        BIGINT        NOT NULL CHECK (size_bytes > 0),
    entity_type       VARCHAR(50)   NOT NULL,          -- PRODUCT | VARIANT | BRAND | USER_AVATAR
    entity_id         UUID          NOT NULL,
    uploaded_by       UUID          NOT NULL,          -- auth.users.id
    uploaded_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    active            BOOLEAN       NOT NULL DEFAULT TRUE,   -- soft delete
    deleted_at        TIMESTAMPTZ
);

-- Consultas típicas: "todas las imágenes activas de esta entidad"
CREATE INDEX idx_images_entity ON images.images (entity_type, entity_id)
    WHERE active = TRUE;
CREATE INDEX idx_images_uploaded_by ON images.images (uploaded_by);
```

> **Nota:** `DELETE /api/v1/images/{id}` solo marca `active = FALSE` — el objeto en S3 no se borra, para no romper enlaces ya referenciados por otros servicios.

---

### Schema: `inventory`

```sql
-- ============================================================
-- SCHEMA: inventory
-- Responsabilidad: stock actual y registro histórico de entradas
-- variant_id referencia products.variants.id pero sin FK física
-- — la integridad cruzada la garantiza el servicio de inventario
-- ============================================================

CREATE SCHEMA IF NOT EXISTS inventory;

-- ------------------------------------------------------------
-- Tabla: inventory.stocks
-- Una fila por variante — UNIQUE en variant_id.
-- Es la fuente de verdad del stock disponible en este momento.
-- ------------------------------------------------------------
CREATE TABLE inventory.stocks (
    id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id  UUID          NOT NULL,
    quantity    INT           NOT NULL DEFAULT 0,
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),

    CONSTRAINT uq_stocks_variant UNIQUE (variant_id),
    CONSTRAINT ck_stocks_quantity CHECK (quantity >= 0)
);

CREATE INDEX idx_stocks_variant ON inventory.stocks (variant_id);

-- ------------------------------------------------------------
-- Tabla: inventory.inventory_entries
-- Registro inmutable de cada movimiento de inventario.
-- entry_type:
--   IN      → entrada de mercadería nueva
--   RETURN  → devolución de cliente (incrementa stock)
--   ADJUST  → ajuste manual por discrepancia o merma
-- quantity: siempre positivo; el tipo define si suma o resta
-- quantity_delta: valor firmado real (+/-) para trazabilidad
-- ------------------------------------------------------------
CREATE TABLE inventory.inventory_entries (
    id             UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id     UUID          NOT NULL,
    entry_type     VARCHAR(10)   NOT NULL,
    quantity       INT           NOT NULL,
    quantity_delta INT           NOT NULL,   -- valor real aplicado al stock (+/-)
    sale_id        UUID,                     -- referencia a sales.sales para RETURN
    notes          TEXT,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    created_by     UUID          NOT NULL,   -- auth.users.id

    CONSTRAINT ck_entries_type     CHECK (entry_type IN ('IN', 'RETURN', 'ADJUST')),
    CONSTRAINT ck_entries_quantity CHECK (quantity > 0),
    CONSTRAINT ck_entries_sale_id  CHECK (
        (entry_type = 'RETURN' AND sale_id IS NOT NULL) OR
        (entry_type != 'RETURN' AND sale_id IS NULL)
    )
);

CREATE INDEX idx_entries_variant    ON inventory.inventory_entries (variant_id);
CREATE INDEX idx_entries_created_at ON inventory.inventory_entries (created_at DESC);
CREATE INDEX idx_entries_type       ON inventory.inventory_entries (entry_type);
```

---

### Schema: `sales`

```sql
-- ============================================================
-- SCHEMA: sales
-- Responsabilidad: tickets de venta, ítems, devoluciones
-- Los precios en sale_items son SNAPSHOTS del momento de venta
-- — nunca se deben actualizar aunque el producto cambie precio
-- ============================================================

CREATE SCHEMA IF NOT EXISTS sales;

-- Secuencia para ticket_number legible (ej: TM-2026-000142)
CREATE SEQUENCE IF NOT EXISTS sales.ticket_number_seq START 1;

-- ------------------------------------------------------------
-- Tabla: sales.sales
-- ticket_number: número secuencial legible para el cajero
-- cashier_id: auth.users.id (sin FK física por schema boundary)
-- status: OPEN → en proceso | COMPLETED → finalizada | CANCELLED
-- ------------------------------------------------------------
CREATE TABLE sales.sales (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number   VARCHAR(20)     NOT NULL,
    cashier_id      UUID            NOT NULL,   -- auth.users.id
    payment_method  VARCHAR(20)     NOT NULL,
    total_amount    NUMERIC(12,2)   NOT NULL,   -- suma de subtotales sin descuento
    discount_amount NUMERIC(12,2)   NOT NULL DEFAULT 0,
    final_amount    NUMERIC(12,2)   NOT NULL,   -- total_amount - discount_amount
    status          VARCHAR(15)     NOT NULL DEFAULT 'COMPLETED',
    notes           TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT uq_sales_ticket_number UNIQUE (ticket_number),
    CONSTRAINT ck_sales_payment_method CHECK (
        payment_method IN ('CASH', 'BANK_TRANSFER')
    ),
    CONSTRAINT ck_sales_status CHECK (
        status IN ('OPEN', 'COMPLETED', 'CANCELLED')
    ),
    CONSTRAINT ck_sales_amounts CHECK (
        total_amount    >= 0 AND
        discount_amount >= 0 AND
        final_amount    >= 0 AND
        final_amount    = total_amount - discount_amount
    )
);

CREATE INDEX idx_sales_cashier     ON sales.sales (cashier_id);
CREATE INDEX idx_sales_created_at  ON sales.sales (created_at DESC);
CREATE INDEX idx_sales_status      ON sales.sales (status);
-- Índice para reportes de ventas por rango de fechas
CREATE INDEX idx_sales_date_range  ON sales.sales (created_at, final_amount)
    WHERE status = 'COMPLETED';

-- ------------------------------------------------------------
-- Tabla: sales.sale_items
-- unit_price y discount_amount son SNAPSHOTS: reflejan el valor
-- exacto en el momento de la venta, inmutables después.
-- variant_id sin FK física (cross-schema boundary)
-- ------------------------------------------------------------
CREATE TABLE sales.sale_items (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id         UUID            NOT NULL,
    variant_id      UUID            NOT NULL,   -- products.variants.id
    product_name    VARCHAR(200)    NOT NULL,   -- snapshot del nombre
    sku             VARCHAR(100)    NOT NULL,   -- snapshot del SKU
    size            VARCHAR(20)     NOT NULL,   -- snapshot de la talla
    color           VARCHAR(50)     NOT NULL,   -- snapshot del color
    quantity        INT             NOT NULL,
    unit_price      NUMERIC(12,2)   NOT NULL,   -- precio unitario al momento de venta
    discount_amount NUMERIC(12,2)   NOT NULL DEFAULT 0,
    subtotal        NUMERIC(12,2)   NOT NULL,   -- (unit_price * quantity) - discount_amount

    CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id)
        REFERENCES sales.sales (id) ON DELETE CASCADE,
    CONSTRAINT ck_sale_items_quantity CHECK (quantity > 0),
    CONSTRAINT ck_sale_items_unit_price CHECK (unit_price > 0),
    CONSTRAINT ck_sale_items_discount CHECK (discount_amount >= 0),
    CONSTRAINT ck_sale_items_subtotal CHECK (
        subtotal = (unit_price * quantity) - discount_amount AND
        subtotal >= 0
    )
);

CREATE INDEX idx_sale_items_sale    ON sales.sale_items (sale_id);
CREATE INDEX idx_sale_items_variant ON sales.sale_items (variant_id);
-- Índice para reporte de productos más vendidos
CREATE INDEX idx_sale_items_variant_qty ON sales.sale_items (variant_id, quantity);

-- ------------------------------------------------------------
-- Tabla: sales.returns
-- Registra cada devolución a nivel de ítem de venta.
-- Un sale_item puede tener múltiples devoluciones parciales,
-- pero la suma de returned quantities no debe superar la
-- original — validación en capa de aplicación.
-- refund_amount: puede ser 0 si es cambio sin reembolso.
-- ------------------------------------------------------------
CREATE TABLE sales.returns (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_item_id    UUID            NOT NULL,
    quantity        INT             NOT NULL,
    reason          VARCHAR(500),
    refund_amount   NUMERIC(12,2)   NOT NULL DEFAULT 0,
    refund_method   VARCHAR(20),               -- NULL si no hay reembolso monetario
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),
    created_by      UUID            NOT NULL,  -- auth.users.id

    CONSTRAINT fk_returns_sale_item FOREIGN KEY (sale_item_id)
        REFERENCES sales.sale_items (id) ON DELETE RESTRICT,
    CONSTRAINT ck_returns_quantity     CHECK (quantity > 0),
    CONSTRAINT ck_returns_refund       CHECK (refund_amount >= 0),
    CONSTRAINT ck_returns_refund_method CHECK (
        refund_method IS NULL OR
        refund_method IN ('CASH', 'BANK_TRANSFER')
    )
);

CREATE INDEX idx_returns_sale_item  ON sales.returns (sale_item_id);
CREATE INDEX idx_returns_created_at ON sales.returns (created_at DESC);
```

### Schema: `customers`

```sql
-- ============================================================
-- SCHEMA: customers
-- Responsabilidad: directorio de clientes + ledger de crédito ("fiado")
-- customer_credit_movements es un log de auditoría INMUTABLE
-- (mismo patrón que inventory.inventory_entries): nunca se
-- actualiza ni borra una fila, solo se insertan movimientos.
-- customers.current_balance es un cache derivado del ledger,
-- no la fuente de verdad.
-- ============================================================

CREATE SCHEMA IF NOT EXISTS customers;

-- ------------------------------------------------------------
-- Tabla: customers.customers
-- credit_limit: nullable — NULL significa sin tope de crédito
-- current_balance: cache derivado, actualizado transaccionalmente
--   junto con cada INSERT en customer_credit_movements
-- ------------------------------------------------------------
CREATE TABLE customers.customers (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name       VARCHAR(200)    NOT NULL,
    document_id     VARCHAR(30)     UNIQUE,
    phone           VARCHAR(30),
    email           VARCHAR(150),
    active          BOOLEAN         NOT NULL DEFAULT true,
    credit_limit    NUMERIC(12,2),
    current_balance NUMERIC(12,2)   NOT NULL DEFAULT 0,
    version         BIGINT          NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT ck_customers_credit_limit CHECK (credit_limit IS NULL OR credit_limit >= 0),
    CONSTRAINT ck_customers_balance      CHECK (current_balance >= 0)
);

CREATE INDEX idx_customers_full_name ON customers.customers (full_name);
CREATE INDEX idx_customers_active    ON customers.customers (active);

-- ------------------------------------------------------------
-- Tabla: customers.customer_credit_movements
-- movement_type: CHARGE (cargo de venta a crédito) | PAYMENT (abono)
--   | ADJUSTMENT (corrección manual, solo ADMIN) | REVERSAL (anulación
--   total/parcial de un CHARGE al devolver una venta a crédito, V4)
-- amount: siempre positivo para CHARGE/PAYMENT/REVERSAL (el signo lo
--   aplica movement_type); ADJUSTMENT puede ser positivo o negativo
-- sale_id: referencia cross-schema a sales.sales.id, sin FK física
-- ------------------------------------------------------------
CREATE TABLE customers.customer_credit_movements (
    id             UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id    UUID            NOT NULL,   -- customers.customers.id
    movement_type  VARCHAR(10)     NOT NULL,
    amount         NUMERIC(12,2)   NOT NULL,
    sale_id        UUID,                       -- sales.sales.id (nullable — solo CHARGE/REVERSAL)
    reference_note VARCHAR(500),
    created_by     UUID            NOT NULL,   -- auth.users.id
    created_at     TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT ck_credit_movements_type CHECK (
        movement_type IN ('CHARGE', 'PAYMENT', 'ADJUSTMENT', 'REVERSAL')
    ),
    CONSTRAINT ck_credit_movements_amount CHECK (
        (movement_type IN ('CHARGE', 'PAYMENT', 'REVERSAL') AND amount > 0)
        OR (movement_type = 'ADJUSTMENT' AND amount <> 0)
    )
);

CREATE INDEX idx_credit_movements_customer    ON customers.customer_credit_movements (customer_id);
CREATE INDEX idx_credit_movements_sale        ON customers.customer_credit_movements (sale_id)
    WHERE sale_id IS NOT NULL;
CREATE INDEX idx_credit_movements_created_at  ON customers.customer_credit_movements (created_at DESC);
```

### Migración V4 en customer-service — valor `REVERSAL`

```sql
-- Los CHECK originales de V3 fueron declarados inline sin nombre explícito;
-- Postgres los autonombró "customer_credit_movements_movement_type_check"
-- (CHECK de una sola columna) y "customer_credit_movements_check" (CHECK
-- compuesto sobre movement_type + amount, sin sufijo de columna porque
-- referencia más de una) — nombres verificados contra una instancia real
-- antes de escribir esta migración.
ALTER TABLE customers.customer_credit_movements
    DROP CONSTRAINT customer_credit_movements_movement_type_check;

ALTER TABLE customers.customer_credit_movements
    ADD CONSTRAINT customer_credit_movements_movement_type_check
        CHECK (movement_type IN ('CHARGE', 'PAYMENT', 'ADJUSTMENT', 'REVERSAL'));

ALTER TABLE customers.customer_credit_movements
    DROP CONSTRAINT customer_credit_movements_check;

ALTER TABLE customers.customer_credit_movements
    ADD CONSTRAINT customer_credit_movements_amount_check
        CHECK (
            (movement_type IN ('CHARGE', 'PAYMENT', 'REVERSAL') AND amount > 0)
            OR (movement_type = 'ADJUSTMENT' AND amount <> 0)
        );
```

### Cambio en `sales.sales` para soportar ventas a crédito

```sql
-- Migración V4 en sales-service. customer_id es una referencia
-- cross-schema a customers.customers.id, sin FK física.
ALTER TABLE sales.sales
    ADD COLUMN customer_id   UUID,
    ADD COLUMN credit_amount NUMERIC(12,2) CHECK (credit_amount IS NULL OR credit_amount >= 0);

CREATE INDEX idx_sales_customer ON sales.sales (customer_id) WHERE customer_id IS NOT NULL;
```

### Migración V5 en sales-service — `refund_amount`

```sql
-- Monto en efectivo a reembolsar al cliente al devolver una venta a crédito
-- con abonos previos (ver SaleService.returnSale() y
-- CustomerCreditService.reverse() en customer-service). NULL si la venta no
-- es a crédito; ZERO (no NULL) si es a crédito pero no había abonos previos.
ALTER TABLE sales.sales
    ADD COLUMN refund_amount NUMERIC(12,2) CHECK (refund_amount IS NULL OR refund_amount >= 0);
```

---

## Queries de Reportes

```sql
-- ============================================================
-- REPORTE 1: Productos más vendidos
-- ============================================================
SELECT
    si.variant_id,
    si.product_name,
    si.sku,
    si.size,
    si.color,
    SUM(si.quantity)                        AS total_units_sold,
    SUM(si.subtotal)                        AS total_revenue,
    COUNT(DISTINCT s.id)                    AS total_tickets
FROM sales.sale_items si
JOIN sales.sales       s  ON s.id = si.sale_id
WHERE s.status = 'COMPLETED'
  AND s.created_at BETWEEN :date_from AND :date_to
GROUP BY si.variant_id, si.product_name, si.sku, si.size, si.color
ORDER BY total_units_sold DESC
LIMIT :limit;

-- ============================================================
-- REPORTE 2: Ventas por rango de fechas
-- ============================================================
SELECT
    DATE_TRUNC('day', s.created_at AT TIME ZONE 'America/Mexico_City') AS sale_date,
    COUNT(s.id)                 AS total_tickets,
    SUM(s.total_amount)         AS gross_amount,
    SUM(s.discount_amount)      AS total_discounts,
    SUM(s.final_amount)         AS net_amount,
    SUM(s.final_amount) FILTER (WHERE s.payment_method = 'CASH')          AS cash_total,
    SUM(s.final_amount) FILTER (WHERE s.payment_method = 'BANK_TRANSFER')  AS transfer_total
FROM sales.sales s
WHERE s.status    = 'COMPLETED'
  AND s.created_at BETWEEN :date_from AND :date_to
GROUP BY DATE_TRUNC('day', s.created_at AT TIME ZONE 'America/Mexico_City')
ORDER BY sale_date;

-- ============================================================
-- REPORTE 3: Stock actual por variante
-- ============================================================
SELECT
    st.variant_id,
    st.quantity                 AS current_stock,
    st.updated_at               AS last_updated
FROM inventory.stocks st
ORDER BY st.quantity ASC;   -- primero los de menor stock (útil para alertas)
```

---

## Decisiones de Diseño

### 1. Sin foreign keys entre schemas
Los microservicios se comunican vía OpenFeign (REST). Imponer FKs físicas entre schemas crearía acoplamiento a nivel de base de datos. La integridad referencial cruzada se valida en el servicio antes de escribir. Los IDs cruzados se almacenan como `UUID NOT NULL` sin `REFERENCES`.

### 2. `NUMERIC(12,2)` para todo valor monetario
`FLOAT` y `DOUBLE PRECISION` acumulan errores de redondeo en operaciones encadenadas. Con `NUMERIC(12,2)` la aritmética es exacta. Soporta hasta $9,999,999,999.99 por campo.

### 3. Snapshot de datos en `sale_items`
`product_name`, `sku`, `size`, `color`, `unit_price` son copias en el momento de la venta. Si cambia el precio del producto o se renombra la variante, los tickets históricos se mantienen correctos.

### 4. `price_override` en variantes (nullable)
`NULL` significa "usa el `base_price` del producto". Un valor explícito override ese precio para esa variante específica (ej: talla XL con recargo).

### 5. Modelo de descuentos con scope exclusivo
Una sola tabla con tres escenarios mutuamente excluyentes, garantizados por `CHECK`. Alternativa descartada: tres tablas separadas — añade complejidad sin beneficio real a esta escala.

### 6. `inventory.inventory_entries` es inmutable
Nunca se hace `UPDATE` ni `DELETE`. Es un log de auditoría. El stock actual vive en `inventory.stocks` y se actualiza atómicamente junto con la inserción de la entrada. Permite reconstruir el estado del stock en cualquier punto del tiempo.

### 7. `auth.sessions` con JTI para revocación
JWT es stateless por diseño, pero en un POS se necesita revocar el token de un cajero al instante (ej: turno terminado, contraseña comprometida). Almacenar el `jti` (JWT ID claim) y marcarlo como `revoked = TRUE` resuelve esto sin invalidar todas las sesiones del usuario.

### 8. `ticket_number` separado del UUID de `sales`
El UUID es el identificador técnico interno. El `ticket_number` es el identificador legible que se imprime en el comprobante (ej: `TM-2026-000142`). Se genera con `LPAD(nextval('sales.ticket_number_seq')::text, 6, '0')`.

### 9. `variants.barcode` nullable y único (V8)
Agregado para soportar escaneo físico en el POS sin romper compatibilidad: las variantes existentes quedan con `barcode = NULL` tras la migración. El índice es parcial (`WHERE barcode IS NOT NULL`) para no penalizar el caso común de variantes sin código asignado. Distinto del `sku`: el `sku` es interno/generado por el negocio, el `barcode` es el código físico impreso en la etiqueta (EAN-13, UPC-A, etc.) y puede quedar sin asignar indefinidamente.

### 10. `images.images` como servicio de metadatos, no de archivos
El binario vive en S3; la tabla solo guarda `url`, `stored_key` y metadatos. `DELETE` es un soft delete (`active = FALSE`) — el objeto en S3 se conserva para no romper URLs ya usadas en `products.images.url` u otras referencias externas.

### 11. `customer_credit_movements` como ledger inmutable, no un `balance` mutable puro
Mismo razonamiento que `inventory.inventory_entries` (decisión 6): un cargo o abono a la cuenta de un cliente es dinero, y necesita ser auditable movimiento por movimiento, no solo como un número final. `customers.current_balance` existe como columna cache para no tener que sumar el ledger completo en cada lectura de saldo, pero se actualiza siempre dentro de la misma transacción que inserta el movimiento — nunca es la fuente de verdad, y nunca se actualiza de forma independiente al ledger.

### 12. `sales.sales.customer_id` / `credit_amount` en vez de extender `payment_method`
Una venta a crédito ("fiado") no es un método de pago más (`payment_method` sigue describiendo cómo se pagó la porción no fiada) — es un atributo ortogonal de la venta. `credit_amount` en vez de un booleano `is_credit` permite el caso real de POS de pago mixto: parte en efectivo, resto a crédito. `customer_id` es nullable y solo se usa cuando `credit_amount > 0`; es una referencia cross-schema a `customers.customers.id` sin FK física (decisión 1).

### 13. Devolución de venta a crédito: `REVERSAL` en el ledger + `refund_amount` en `sales.sales`
Al devolver una venta a crédito, lo que el cliente aún debía y lo que ya pagó se tratan distinto: `reversedAmount = min(credit_amount, current_balance)` se anula del saldo vía un movimiento `REVERSAL` en el ledger (mismo patrón de auditoría que `CHARGE`/`PAYMENT`, nunca se toca `current_balance` fuera del ledger). `refundAmount = credit_amount - reversedAmount` es dinero que la tienda ya cobró y debe devolver en efectivo — es una acción de caja, no un movimiento de crédito, así que se persiste en `sales.sales.refund_amount` en vez de en el ledger de customer-service. `refund_amount` es `NULL` para ventas sin crédito y `0` (no `NULL`) para ventas a crédito sin abonos previos, para poder distinguir "no aplica" de "aplica pero no hay nada que reembolsar".

---

## Notas de implementación

1. **Zona horaria** — todos los `TIMESTAMPTZ` almacenan en UTC. Ajustar en reportes con `AT TIME ZONE 'America/Mexico_City'` para cortes de día correctos.

2. **`search_path` por servicio** — en el datasource de cada Spring Boot configurar `spring.datasource.hikari.connection-init-sql=SET search_path TO <schema>` para evitar prefijos en queries JPA.

3. **Validación de stock en ventas** — al registrar un `sale_item`, el Sales Service debe llamar al Inventory Service para verificar y decrementar el stock de forma atómica.

4. **Búsqueda de productos (catálogo online)** — cuando se implemente búsqueda por texto, agregar:
   ```sql
   CREATE INDEX idx_products_search ON products.products
       USING GIN (to_tsvector('spanish', name || ' ' || COALESCE(description, '')));
   ```
