CREATE TABLE sales.sale_items (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id        UUID NOT NULL REFERENCES sales.sales(id) ON DELETE CASCADE,
    variant_id     UUID NOT NULL,
    product_name   VARCHAR(200) NOT NULL,
    sku            VARCHAR(100) NOT NULL,
    size           VARCHAR(20) NOT NULL,
    color          VARCHAR(50) NOT NULL,
    unit_price     NUMERIC(12, 2) NOT NULL,
    original_price NUMERIC(12, 2) NOT NULL,
    discount_name  VARCHAR(200),
    quantity       INTEGER NOT NULL CHECK (quantity > 0),
    subtotal       NUMERIC(12, 2) NOT NULL
);

CREATE INDEX idx_sale_items_sale ON sales.sale_items(sale_id);
CREATE INDEX idx_sale_items_variant ON sales.sale_items(variant_id);
