CREATE TABLE products.discounts (
    id             SERIAL PRIMARY KEY,
    name           VARCHAR(200) NOT NULL,
    discount_type  VARCHAR(20) NOT NULL CHECK (discount_type IN ('PERCENTAGE', 'FIXED')),
    value          NUMERIC(12, 2) NOT NULL CHECK (value > 0),
    product_id     UUID REFERENCES products.products(id) ON DELETE CASCADE,
    subcategory_id INTEGER REFERENCES products.subcategories(id) ON DELETE CASCADE,
    category_id    INTEGER REFERENCES products.categories(id) ON DELETE CASCADE,
    starts_at      TIMESTAMPTZ,
    ends_at        TIMESTAMPTZ,
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_single_scope CHECK (
        (CASE WHEN product_id IS NOT NULL THEN 1 ELSE 0 END +
         CASE WHEN subcategory_id IS NOT NULL THEN 1 ELSE 0 END +
         CASE WHEN category_id IS NOT NULL THEN 1 ELSE 0 END) <= 1
    )
);

CREATE INDEX idx_discounts_product ON products.discounts(product_id) WHERE product_id IS NOT NULL;
CREATE INDEX idx_discounts_subcategory ON products.discounts(subcategory_id) WHERE subcategory_id IS NOT NULL;
CREATE INDEX idx_discounts_category ON products.discounts(category_id) WHERE category_id IS NOT NULL;
CREATE INDEX idx_discounts_active ON products.discounts(active, starts_at, ends_at);
