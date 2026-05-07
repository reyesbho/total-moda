CREATE TABLE inventory.inventory_entries (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id    UUID NOT NULL,
    movement_type VARCHAR(10) NOT NULL CHECK (movement_type IN ('IN', 'OUT', 'RETURN', 'ADJUST')),
    quantity      INTEGER NOT NULL CHECK (quantity > 0),
    sale_id       UUID,
    notes         VARCHAR(500),
    created_by    UUID NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_inventory_entries_variant ON inventory.inventory_entries(variant_id);
CREATE INDEX idx_inventory_entries_sale ON inventory.inventory_entries(sale_id) WHERE sale_id IS NOT NULL;
CREATE INDEX idx_inventory_entries_created_at ON inventory.inventory_entries(created_at DESC);
