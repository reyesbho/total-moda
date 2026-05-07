CREATE TABLE products.variants (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id     UUID NOT NULL REFERENCES products.products(id) ON DELETE CASCADE,
    size           VARCHAR(20) NOT NULL,
    color          VARCHAR(50) NOT NULL,
    sku            VARCHAR(100) NOT NULL UNIQUE,
    price_override NUMERIC(12, 2) CHECK (price_override > 0),
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_variants_product ON products.variants(product_id);
CREATE INDEX idx_variants_sku ON products.variants(sku);

CREATE TABLE products.product_images (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id    UUID NOT NULL REFERENCES products.products(id) ON DELETE CASCADE,
    image_url     VARCHAR(500) NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_primary    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product ON products.product_images(product_id);
