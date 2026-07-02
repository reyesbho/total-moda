ALTER TABLE products.variants
    ADD COLUMN barcode VARCHAR(50) NULL,
    ADD CONSTRAINT uq_variants_barcode UNIQUE (barcode);

CREATE INDEX idx_variants_barcode ON products.variants(barcode)
    WHERE barcode IS NOT NULL;
