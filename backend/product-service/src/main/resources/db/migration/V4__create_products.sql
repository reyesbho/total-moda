CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE products.products (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subcategory_id INTEGER NOT NULL REFERENCES products.subcategories(id),
    brand_id       INTEGER REFERENCES products.brands(id),
    name           VARCHAR(200) NOT NULL,
    description    TEXT,
    base_price     NUMERIC(12, 2) NOT NULL CHECK (base_price > 0),
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_by     UUID NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_subcategory ON products.products(subcategory_id);
CREATE INDEX idx_products_brand ON products.products(brand_id);
CREATE INDEX idx_products_active ON products.products(active);
CREATE INDEX idx_products_name_trgm ON products.products USING gin(name public.gin_trgm_ops);
